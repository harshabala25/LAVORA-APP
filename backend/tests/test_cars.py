from uuid import uuid4

import pytest

CIVIC = {"year": 2018, "make": "Honda", "model": "Civic", "trim_level": "EX", "asking_price": 10000}


def browser(user_id=None):
    return {"X-Browser-Id": str(user_id or uuid4())}


def test_create_and_update(client):
    me = browser()
    created = client.post("/api/cars", json=CIVIC | {"make": " Honda "}, headers=me)
    assert created.status_code == 201
    car = created.json()
    assert car == CIVIC | {"id": car["id"]}

    updated = client.put(f"/api/cars/{car['id']}", json=CIVIC | {"asking_price": None, "trim_level": "Sport"}, headers=me)
    assert updated.status_code == 200
    assert updated.json()["asking_price"] is None
    assert updated.json()["trim_level"] == "Sport"


def test_another_browser_cannot_change_my_car(client):
    car = client.post("/api/cars", json=CIVIC, headers=browser()).json()
    assert client.put(f"/api/cars/{car['id']}", json=CIVIC, headers=browser()).status_code == 404


@pytest.mark.parametrize(
    "headers", [{}, browser("me"), browser("00000000-0000-0000-0000-000000000000")]
)
def test_requires_a_random_browser_id(client, headers):
    assert client.post("/api/cars", json=CIVIC, headers=headers).status_code == 422


@pytest.mark.parametrize(
    "change", [{"year": 1800}, {"make": "  "}, {"model": "x" * 51}, {"trim_level": "x" * 51}, {"asking_price": 0}]
)
def test_rejects_invalid_details(client, change):
    assert client.post("/api/cars", json=CIVIC | change, headers=browser()).status_code == 422
