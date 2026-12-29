from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from psycopg_pool import ConnectionPool
from pydantic import UUID4, BaseModel, Field, StringConstraints

from app.diagnosis import Diagnosis

router = APIRouter(prefix="/api/cars")

CAR_COLUMNS = "id, year, make, model, trim_level, asking_price"

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]


class CarInput(BaseModel):
    year: int = Field(ge=1950, le=2100)
    make: Name
    model: Name
    trim_level: Annotated[str, StringConstraints(strip_whitespace=True, max_length=50)] = ""
    asking_price: int | None = Field(default=None, ge=1, le=10_000_000)


class Car(CarInput):
    id: UUID


class Inspection(BaseModel):
    car: Car
    results: dict[str, Diagnosis]


def get_pool(request: Request) -> ConnectionPool:
    return request.app.state.pool


def get_user_id(x_browser_id: Annotated[UUID4, Header()]) -> UUID:
    """The random ID each browser creates. It works like a password for its cars."""
    return x_browser_id


Pool = Annotated[ConnectionPool, Depends(get_pool)]
UserId = Annotated[UUID, Depends(get_user_id)]


def get_owned_car(car_id: UUID, user_id: UserId, pool: Pool) -> dict[str, Any]:
    with pool.connection() as connection:
        car = connection.execute(
            f"select {CAR_COLUMNS} from cars where id = %s and user_id = %s", (car_id, user_id)
        ).fetchone()
    # The same answer for "missing" and "not yours", so IDs cannot be probed.
    if car is None:
        raise HTTPException(404, "Car not found.")
    return car


OwnedCar = Annotated[dict[str, Any], Depends(get_owned_car)]


@router.post("", status_code=201)
def create_car(car: CarInput, user_id: UserId, pool: Pool) -> Car:
    with pool.connection() as connection:
        return connection.execute(
            "insert into cars (user_id, year, make, model, trim_level, asking_price)"
            f" values (%s, %s, %s, %s, %s, %s) returning {CAR_COLUMNS}",
            (user_id, car.year, car.make, car.model, car.trim_level, car.asking_price),
        ).fetchone()


@router.get("/latest")
def get_latest_inspection(user_id: UserId, pool: Pool) -> Inspection | None:
    """The newest car with the newest result for each area, or null if there is none."""
    with pool.connection() as connection:
        car = connection.execute(
            f"select {CAR_COLUMNS} from cars where user_id = %s"
            " order by created_at desc limit 1",
            (user_id,),
        ).fetchone()
        if car is None:
            return None
        scans = connection.execute(
            "select distinct on (area) area, result from scans"
            " where car_id = %s order by area, id desc",
            (car["id"],),
        ).fetchall()
    return {"car": car, "results": {scan["area"]: scan["result"] for scan in scans}}


@router.put("/{car_id}")
def update_car(car: CarInput, owned: OwnedCar, user_id: UserId, pool: Pool) -> Car:
    with pool.connection() as connection:
        return connection.execute(
            "update cars set year = %s, make = %s, model = %s, trim_level = %s, asking_price = %s"
            f" where id = %s and user_id = %s returning {CAR_COLUMNS}",
            (
                car.year,
                car.make,
                car.model,
                car.trim_level,
                car.asking_price,
                owned["id"],
                user_id,
            ),
        ).fetchone()
