"""Where photos are kept: the S3 bucket named by S3_BUCKET, or a local folder without one."""

import os
from functools import cache
from pathlib import Path

import boto3
from botocore.config import Config

UPLOAD_DIR = Path(__file__).parents[1] / "uploads"
PREFIX = "photos/"
# Short limits, so a storage problem does not leave the user waiting.
S3_CONFIG = Config(connect_timeout=5, read_timeout=10, retries={"total_max_attempts": 2})


@cache
def s3_client():
    # No keys here: on the server, boto3 uses the instance's IAM role.
    return boto3.client("s3", config=S3_CONFIG)


def save_photo(name: str, data: bytes, content_type: str) -> None:
    bucket = os.getenv("S3_BUCKET")
    if bucket:
        s3_client().put_object(
            Bucket=bucket, Key=PREFIX + name, Body=data, ContentType=content_type
        )
    else:
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        (UPLOAD_DIR / name).write_bytes(data)


def delete_photo(name: str) -> None:
    bucket = os.getenv("S3_BUCKET")
    if bucket:
        s3_client().delete_object(Bucket=bucket, Key=PREFIX + name)
    else:
        (UPLOAD_DIR / name).unlink(missing_ok=True)
