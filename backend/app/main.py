import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal

from dotenv import load_dotenv
from fastapi import FastAPI, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.cars import router as cars_router
from app.db import open_pool
from app.diagnosis import Diagnosis
from app.gemini import DiagnosisUnavailable, diagnose
from app.images import read_image

load_dotenv(Path(__file__).parents[2] / ".env")

FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

logger = logging.getLogger("uvicorn.error")

Area = Literal[
    "exterior", "interior", "engine_bay", "fluids", "tires", "brakes", "underbody", "dashboard"
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    with open_pool() as pool:
        app.state.pool = pool
        yield


app = FastAPI(title="Car Inspector API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["*"],
)
app.include_router(cars_router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"message": "Backend is running"}


@app.post("/api/diagnoses")
async def create_diagnosis(
    photo: UploadFile,
    area: Annotated[Area, Form()],
    year: Annotated[int, Form(ge=1950, le=2100)],
    make: Annotated[str, Form(min_length=1, max_length=50)],
    model: Annotated[str, Form(min_length=1, max_length=50)],
    question: Annotated[str, Form(max_length=500)] = "",
) -> Diagnosis:
    image, image_type = await read_image(photo)
    try:
        return await diagnose(image, image_type, area, f"{year} {make} {model}", question.strip())
    except DiagnosisUnavailable as error:
        logger.warning("Diagnosis failed: %s", error)
        raise HTTPException(
            503, "The AI service is busy or unavailable. Try again in a moment."
        ) from error
