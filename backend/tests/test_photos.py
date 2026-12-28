import pytest
from fastapi.testclient import TestClient

from app.images import MAX_IMAGE_BYTES
from app.main import app

client = TestClient(app)
JPEG = b"\xff\xd8\xff\xe0"


def send(data: bytes, content_type: str = "image/jpeg"):
    return client.post("/api/photos", files={"photo": ("photo", data, content_type)})


@pytest.mark.parametrize(
    ("data", "expected"),
    [
        (JPEG + b"data", "image/jpeg"),
        (b"\x89PNG\r\n\x1a\ndata", "image/png"),
        (b"RIFF\x00\x00\x00\x00WEBPdata", "image/webp"),
    ],
)
def test_accepts_supported_images(data, expected):
    response = send(data)
    assert response.status_code == 200
    assert response.json() == {"content_type": expected, "size_bytes": len(data)}


@pytest.mark.parametrize("data", [b"", b"not an image", b"RIFF\x00\x00\x00\x00WAVE"])
def test_rejects_other_files_even_if_labelled_as_images(data):
    assert send(data).status_code == 415


def test_size_limit():
    at_limit = JPEG.ljust(MAX_IMAGE_BYTES, b"\0")
    assert send(at_limit).status_code == 200
    assert send(at_limit + b"\0").status_code == 413
