from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app import main
from app.diagnosis import unknown_diagnosis
from app.gemini import DiagnosisUnavailable
from app.images import MAX_IMAGE_BYTES

client = TestClient(main.app)
JPEG = b"\xff\xd8\xff\xe0"


@pytest.fixture(autouse=True)
def diagnose(monkeypatch):
    mock = AsyncMock(return_value=unknown_diagnosis())
    monkeypatch.setattr(main, "diagnose", mock)
    return mock


def send(data: bytes, **fields):
    return client.post(
        "/api/diagnoses",
        files={"photo": ("photo", data, "image/jpeg")},
        data={"area": "tires", "year": 2018, "make": "Honda", "model": "Civic"} | fields,
    )


@pytest.mark.parametrize(
    ("data", "expected"),
    [
        (JPEG + b"data", "image/jpeg"),
        (b"\x89PNG\r\n\x1a\ndata", "image/png"),
        (b"RIFF\x00\x00\x00\x00WEBPdata", "image/webp"),
    ],
)
def test_accepts_supported_images(diagnose, data, expected):
    response = send(data, question=" Is it worn? ")
    assert response.status_code == 200
    assert response.json()["urgency"] == "unknown"
    diagnose.assert_awaited_once_with(
        data, expected, "tires", "2018 Honda Civic", "Is it worn?"
    )


@pytest.mark.parametrize("data", [b"", b"not an image", b"RIFF\x00\x00\x00\x00WAVE"])
def test_rejects_other_files_even_if_labelled_as_images(data):
    assert send(data).status_code == 415


def test_size_limit():
    at_limit = JPEG.ljust(MAX_IMAGE_BYTES, b"\0")
    assert send(at_limit).status_code == 200
    assert send(at_limit + b"\0").status_code == 413


@pytest.mark.parametrize("fields", [{"area": "roof"}, {"question": "x" * 501}, {"year": 1800}, {"make": ""}])
def test_rejects_invalid_fields(diagnose, fields):
    assert send(JPEG, **fields).status_code == 422
    diagnose.assert_not_awaited()


def test_reports_when_the_ai_is_unavailable(diagnose):
    diagnose.side_effect = DiagnosisUnavailable("quota")
    response = send(JPEG)
    assert response.status_code == 503
    assert "Try again" in response.json()["detail"]
