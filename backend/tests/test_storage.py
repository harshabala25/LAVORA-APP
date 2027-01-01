from unittest.mock import MagicMock

import pytest

from app import storage


@pytest.fixture
def s3(monkeypatch, tmp_path):
    client = MagicMock()
    monkeypatch.setenv("S3_BUCKET", "test-bucket")
    monkeypatch.setattr(storage, "s3_client", lambda: client)
    monkeypatch.setattr(storage, "UPLOAD_DIR", tmp_path)
    return client


def test_photos_go_to_the_bucket_when_one_is_set(s3, tmp_path):
    storage.save_photo("a.jpg", b"data", "image/jpeg")
    s3.put_object.assert_called_once_with(
        Bucket="test-bucket", Key="photos/a.jpg", Body=b"data", ContentType="image/jpeg"
    )
    assert list(tmp_path.iterdir()) == []


def test_deletes_from_the_bucket(s3):
    storage.delete_photo("a.jpg")
    s3.delete_object.assert_called_once_with(Bucket="test-bucket", Key="photos/a.jpg")


def test_photos_stay_local_without_a_bucket(s3, monkeypatch, tmp_path):
    monkeypatch.delenv("S3_BUCKET")
    storage.save_photo("a.jpg", b"data", "image/jpeg")
    assert (tmp_path / "a.jpg").read_bytes() == b"data"
    storage.delete_photo("a.jpg")
    assert list(tmp_path.iterdir()) == []
    s3.put_object.assert_not_called()
