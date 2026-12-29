import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.cars import router as cars_router
from app.db import open_pool
from app.nhtsa import router as nhtsa_router
from app.scans import router as scans_router

load_dotenv(Path(__file__).parents[2] / ".env")

FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")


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
app.include_router(scans_router)
app.include_router(nhtsa_router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"message": "Backend is running"}
