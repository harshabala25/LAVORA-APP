import asyncio
import logging
import re
from collections import Counter
from datetime import date, datetime
from typing import Annotated, Any

import httpx
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.cars import OwnedCar

logger = logging.getLogger("uvicorn.error")
router = APIRouter(prefix="/api")

BASE_URL = "https://api.nhtsa.gov"
# Loading certificates is slow and blocks other requests, so do it once at startup.
SSL_CONTEXT = httpx.create_ssl_context()
TIMEOUT_SECONDS = 15
TOP_COMPONENTS = 5
REQUEST_ERRORS = (httpx.HTTPError, TimeoutError, ValueError, KeyError, TypeError)

# Short names that are words, not abbreviations such as CR-V or TLX.
SHORT_WORDS = {"CAB", "FIT", "ION", "RIO", "VAN", "VUE"}


class Recall(BaseModel):
    campaign: str
    reported: date | None
    component: str
    summary: str
    consequence: str
    remedy: str
    do_not_drive: bool
    park_outside: bool


class ComponentCount(BaseModel):
    component: str
    count: int


class Complaints(BaseModel):
    total: int
    top_components: list[ComponentCount]


class SafetyInfo(BaseModel):
    """Null means the request failed. It never means that nothing was found."""

    recalls: list[Recall] | None
    complaints: Complaints | None


def open_client() -> httpx.AsyncClient:
    return httpx.AsyncClient(base_url=BASE_URL, timeout=TIMEOUT_SECONDS, verify=SSL_CONTEXT)


def readable_model(name: str) -> str:
    """NHTSA uses capitals. "CIVIC TYPE R" becomes "Civic Type R", and "CR-V" stays."""
    return re.sub(
        r"(?<![\w-])[A-Z]+(?![\w-])",
        lambda m: m[0].capitalize() if len(m[0]) > 3 or m[0] in SHORT_WORDS else m[0],
        name.strip(),
    )


def parse_date(text: str | None) -> date | None:
    try:
        return datetime.strptime(text or "", "%d/%m/%Y").date()
    except ValueError:
        return None


def parse_recalls(results: list[dict[str, Any]]) -> list[Recall]:
    recalls = [
        Recall(
            campaign=item["NHTSACampaignNumber"],
            reported=parse_date(item.get("ReportReceivedDate")),
            component=item.get("Component") or "Not specified",
            summary=item.get("Summary") or "",
            consequence=item.get("Consequence") or "",
            remedy=item.get("Remedy") or "",
            do_not_drive=item.get("parkIt") is True,
            park_outside=item.get("parkOutSide") is True,
        )
        for item in results
    ]
    # Urgent recalls first, then the newest.
    return sorted(
        recalls,
        key=lambda r: (r.do_not_drive, r.park_outside, r.reported or date.min),
        reverse=True,
    )


def parse_complaints(results: list[dict[str, Any]]) -> Complaints:
    counts = Counter(
        component
        for item in results
        # Names such as "FUEL SYSTEM, GASOLINE" contain a comma and a space.
        # Separate names are joined by a comma alone.
        for component in set(re.split(r",(?! )", item.get("components") or "UNKNOWN OR OTHER"))
    )
    return Complaints(
        total=len(results),
        top_components=[
            ComponentCount(component=component, count=count)
            for component, count in sorted(counts.items(), key=lambda c: (-c[1], c[0]))[
                :TOP_COMPONENTS
            ]
        ],
    )


async def fetch(
    client: httpx.AsyncClient, path: str, params: dict[str, Any]
) -> list[dict[str, Any]]:
    response = await client.get(path, params=params)
    # NHTSA answers 400 with an empty list when it finds nothing for the car.
    if response.status_code != 400:
        response.raise_for_status()
    body = response.json()
    results = body["results"]
    if not isinstance(results, list) or (response.status_code == 400 and results):
        raise ValueError("Unexpected NHTSA response")
    return results


@router.get("/cars/{car_id}/safety")
async def get_safety_info(car: OwnedCar) -> SafetyInfo:
    params = {"make": car["make"], "model": car["model"], "modelYear": car["year"]}

    async def load(path, parse):
        try:
            async with asyncio.timeout(TIMEOUT_SECONDS):
                return parse(await fetch(client, path, params))
        except REQUEST_ERRORS as error:
            logger.warning("NHTSA request failed: %s %r", path, error)
            return None

    async with open_client() as client:
        recalls, complaints = await asyncio.gather(
            load("/recalls/recallsByVehicle", parse_recalls),
            load("/complaints/complaintsByVehicle", parse_complaints),
        )
    return SafetyInfo(recalls=recalls, complaints=complaints)


# The lists rarely change, so remember them until the server restarts.
models_cache: dict[tuple[int, str], list[str]] = {}


@router.get("/models")
async def get_models(
    year: Annotated[int, Query(ge=1950, le=2100)],
    make: Annotated[str, Query(min_length=1, max_length=50)],
) -> list[str]:
    """Model names as NHTSA spells them, so recall lookups find a match."""
    key = (year, make.lower())
    if key not in models_cache:
        # NHTSA returns only a few models unless a higher maximum is given.
        params = {"modelYear": year, "make": make, "issueType": "r", "max": 1000}
        try:
            async with asyncio.timeout(TIMEOUT_SECONDS), open_client() as client:
                results = await fetch(client, "/products/vehicle/models", params)
                names = {item["model"].strip().upper() for item in results}
        except REQUEST_ERRORS as error:
            logger.warning("NHTSA model list failed: %r", error)
            raise HTTPException(503, "Could not load the model list.") from error
        models = [readable_model(name) for name in sorted(names)]
        if not models:
            return []
        models_cache[key] = models
    return models_cache[key]
