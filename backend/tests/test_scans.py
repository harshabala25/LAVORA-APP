from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app import scans, storage
from app.diagnosis import unknown_diagnosis
from app.gemini import DiagnosisUnavailable
from app.images import MAX_IMAGE_BYTES
from app.limits import ScanLimiter

JPEG = b"\xff\xd8\xff\xe0"


@pytest.fixture(autouse=True)
def diagnose(monkeypatch):
    mock = AsyncMock(return_value=unknown_diagnosis())
    monkeypatch.setattr(scans, "diagnose", mock)
    return mock


@pytest.fixture(autouse=True)
def uploads(monkeypatch, tmp_path):
    # Never the real bucket, even if .env names one.
    monkeypatch.delenv("S3_BUCKET", raising=False)
    monkeypatch.setattr(storage, "UPLOAD_DIR", tmp_path)
    return tmp_path


@pytest.fixture(autouse=True)
def limiter(monkeypatch):
    limiter = ScanLimiter(per_client_hour=30)
    monkeypatch.setattr(scans, "scan_limiter", limiter)
    return limiter


@pytest.fixture
def send(client):
    owner = {"X-Browser-Id": str(uuid4())}
    car = client.post(
        "/api/cars", json={"year": 2018, "make": "Honda", "model": "Civic", "trim_level": "EX"}, headers=owner
    ).json()

    def send(data: bytes, headers=owner, **fields):
        return client.post(
            f"/api/cars/{car['id']}/scans",
            files={"photo": ("photo", data, "image/jpeg")},
            data={"area": "tires"} | fields,
            headers=headers,
        )

    send.owner = owner
    return send


def test_latest_inspection_has_the_newest_result_per_area(client, send, diagnose):
    old = unknown_diagnosis().model_copy(update={"identified": "Old"})
    new = unknown_diagnosis().model_copy(update={"identified": "New"})
    for result, area in [(old, "tires"), (old, "brakes"), (new, "tires")]:
        diagnose.return_value = result
        assert send(JPEG, area=area).status_code == 201

    latest = client.get("/api/cars/latest", headers=send.owner).json()
    assert latest["car"]["model"] == "Civic"
    assert {area: r["identified"] for area, r in latest["results"].items()} == {
        "tires": "New",
        "brakes": "Old",
    }


def test_other_browsers_have_no_inspection(client, send):
    send(JPEG)
    response = client.get("/api/cars/latest", headers={"X-Browser-Id": str(uuid4())})
    assert (response.status_code, response.json()) == (200, None)


def saved_scans(pool):
    with pool.connection() as connection:
        return connection.execute("select * from scans").fetchall()


@pytest.mark.parametrize(
    ("data", "image_type", "extension"),
    [
        (JPEG + b"data", "image/jpeg", ".jpg"),
        (b"\x89PNG\r\n\x1a\ndata", "image/png", ".png"),
        (b"RIFF\x00\x00\x00\x00WEBPdata", "image/webp", ".webp"),
    ],
)
def test_saves_the_scan_and_its_photo(
    send, diagnose, pool, uploads, data, image_type, extension
):
    response = send(data, question=" Is it worn? ")
    assert response.status_code == 201
    diagnose.assert_awaited_once_with(
        data, image_type, "tires", "2018 Honda Civic EX", "Is it worn?"
    )
    [scan] = saved_scans(pool)
    assert (scan["area"], scan["question"]) == ("tires", "Is it worn?")
    assert scan["result"] == response.json()
    assert scan["image_path"].endswith(extension)
    assert (uploads / scan["image_path"]).read_bytes() == data


@pytest.mark.parametrize("data", [b"", b"not an image", b"RIFF\x00\x00\x00\x00WAVE"])
def test_rejects_other_files_even_if_labelled_as_images(send, data):
    assert send(data).status_code == 415


def test_size_limit(send):
    at_limit = JPEG.ljust(MAX_IMAGE_BYTES, b"\0")
    assert send(at_limit).status_code == 201
    assert send(at_limit + b"\0").status_code == 413


@pytest.mark.parametrize("fields", [{"area": "roof"}, {"question": "x" * 501}])
def test_rejects_invalid_fields(send, diagnose, fields):
    assert send(JPEG, **fields).status_code == 422
    diagnose.assert_not_awaited()


def test_another_browser_cannot_scan_my_car_or_use_ai_quota(send, diagnose):
    assert send(JPEG, headers={"X-Browser-Id": str(uuid4())}).status_code == 404
    diagnose.assert_not_awaited()


def test_limited_requests_do_not_use_ai_quota(send, diagnose, limiter):
    limiter.per_client_hour = 1
    assert send(b"not an image").status_code == 415
    assert send(JPEG).status_code == 201
    response = send(JPEG)
    assert response.status_code == 429
    assert "limit of 1 photo checks" in response.json()["detail"]
    diagnose.assert_awaited_once()


def test_nothing_is_saved_when_the_ai_is_unavailable(send, diagnose, pool, uploads):
    diagnose.side_effect = DiagnosisUnavailable("quota")
    response = send(JPEG)
    assert response.status_code == 503
    assert "Try again" in response.json()["detail"]
    assert saved_scans(pool) == []
    assert list(uploads.iterdir()) == []


def test_no_photo_is_left_behind_when_saving_fails(pool, uploads):
    with pytest.raises(Exception, match="foreign key"):
        scans.save_scan(
            pool, str(uuid4()), "tires", "", JPEG, "image/jpeg", unknown_diagnosis()
        )
    assert list(uploads.iterdir()) == []
