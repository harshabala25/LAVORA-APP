import logging
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, Form, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from app.cars import OwnedCar, Pool
from app.diagnosis import Diagnosis
from app.gemini import DiagnosisUnavailable, diagnose
from app.images import read_image
from app.limits import scan_limiter
from app.storage import delete_photo, save_photo

logger = logging.getLogger("uvicorn.error")
router = APIRouter(prefix="/api/cars/{car_id}/scans")

EXTENSIONS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}

Area = Literal[
    "exterior", "interior", "engine_bay", "fluids", "tires", "brakes", "underbody", "dashboard"
]


def save_scan(
    pool: ConnectionPool,
    car_id: str,
    area: str,
    question: str,
    image: bytes,
    image_type: str,
    result: Diagnosis,
) -> None:
    name = f"{uuid4()}{EXTENSIONS[image_type]}"
    save_photo(name, image, image_type)
    try:
        with pool.connection() as connection:
            connection.execute(
                "insert into scans (car_id, image_path, question, area, result)"
                " values (%s, %s, %s, %s, %s)",
                (car_id, name, question, area, Jsonb(result.model_dump())),
            )
    except Exception:
        try:
            delete_photo(name)
        except Exception:
            # Keep the original error. The photo stays behind.
            logger.exception("Could not delete photo %s", name)
        raise


@router.post("", status_code=201)
async def create_scan(
    request: Request,
    car: OwnedCar,
    pool: Pool,
    photo: UploadFile,
    area: Annotated[Area, Form()],
    question: Annotated[str, Form(max_length=500)] = "",
) -> Diagnosis:
    image, image_type = await read_image(photo)
    # By address, because a browser ID can be replaced at will.
    scan_limiter.check(request.client.host)
    question = question.strip()
    car_name = f"{car['year']} {car['make']} {car['model']} {car['trim_level']}".strip()
    try:
        result = await diagnose(image, image_type, area, car_name, question)
    except DiagnosisUnavailable as error:
        logger.warning("Diagnosis failed: %s", error)
        raise HTTPException(
            503, "The AI service is busy or unavailable. Try again in a moment."
        ) from error
    await run_in_threadpool(
        save_scan, pool, car["id"], area, question, image, image_type, result
    )
    return result
