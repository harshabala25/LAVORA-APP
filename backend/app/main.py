import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.images import read_image

load_dotenv(Path(__file__).parents[2] / ".env")

FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

app = FastAPI(title="Car Inspector API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"message": "Backend is running"}


@app.post("/api/photos")
async def receive_photo(photo: UploadFile) -> dict[str, str | int]:
    data, content_type = await read_image(photo)
    return {"content_type": content_type, "size_bytes": len(data)}
