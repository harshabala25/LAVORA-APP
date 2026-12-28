from fastapi import HTTPException, UploadFile

MAX_IMAGE_BYTES = 10 * 1024 * 1024


def detect_image_type(data: bytes) -> str | None:
    """Identify the image from its contents, since the declared type can be wrong."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


async def read_image(photo: UploadFile) -> tuple[bytes, str]:
    data = await photo.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Photo is too large. The limit is 10 MB.")
    image_type = detect_image_type(data)
    if image_type is None:
        raise HTTPException(415, "Use a JPEG, PNG or WebP photo.")
    return data, image_type
