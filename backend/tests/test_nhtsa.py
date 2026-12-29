from uuid import uuid4

import httpx
import pytest

from app import nhtsa

EMPTY = httpx.Response(400, json={"count": 0, "results": []})


def recall(campaign, reported, **changes):
    return {
        "NHTSACampaignNumber": campaign,
        "ReportReceivedDate": reported,
        "Component": "STEERING",
        "Summary": "Summary",
        "Consequence": "Consequence",
        "Remedy": "Remedy",
        "parkIt": False,
        "parkOutSide": False,
    } | changes


@pytest.fixture
def get_safety(client, monkeypatch):
    """Ask for safety info with NHTSA replaced by the given responses."""
    owner = {"X-Browser-Id": str(uuid4())}
    car = client.post(
        "/api/cars", json={"year": 2018, "make": "Ford", "model": "F-150"}, headers=owner
    ).json()
    real_client = httpx.AsyncClient

    def get_safety(recalls=EMPTY, complaints=EMPTY, headers=owner):
        def handle(request):
            assert dict(request.url.params) == {
                "make": "Ford",
                "model": "F-150",
                "modelYear": "2018",
            }
            answer = recalls if "recalls" in request.url.path else complaints
            if isinstance(answer, Exception):
                raise answer
            return answer

        monkeypatch.setattr(
            nhtsa.httpx,
            "AsyncClient",
            lambda **options: real_client(transport=httpx.MockTransport(handle), **options),
        )
        return client.get(f"/api/cars/{car['id']}/safety", headers=headers)

    return get_safety


def test_urgent_recalls_come_first_then_newest(get_safety):
    results = [
        recall("OLD", "20/06/2018"),
        recall("NEW", "19/12/2023"),
        recall("URGENT", "01/01/2015", parkIt=True),
    ]
    recalls = get_safety(recalls=httpx.Response(200, json={"results": results})).json()["recalls"]
    assert [r["campaign"] for r in recalls] == ["URGENT", "NEW", "OLD"]
    assert recalls[0]["do_not_drive"] is True
    assert recalls[1]["reported"] == "2023-12-19"


def test_complaints_are_grouped_and_limited_to_five(get_safety):
    components = [
        "STEERING,ELECTRICAL SYSTEM",
        "STEERING",
        "FUEL SYSTEM, GASOLINE,STEERING",
        "FUEL SYSTEM, GASOLINE",
        "ENGINE",
        "BRAKES",
        "WHEELS",
    ]
    results = [{"components": c} for c in components]
    complaints = get_safety(complaints=httpx.Response(200, json={"results": results})).json()[
        "complaints"
    ]
    assert complaints["total"] == 7
    assert [(c["component"], c["count"]) for c in complaints["top_components"]] == [
        ("STEERING", 3),
        ("FUEL SYSTEM, GASOLINE", 2),
        ("BRAKES", 1),
        ("ELECTRICAL SYSTEM", 1),
        ("ENGINE", 1),
    ]


def test_nothing_found_is_an_empty_list(get_safety):
    assert get_safety().json() == {
        "recalls": [],
        "complaints": {"total": 0, "top_components": []},
    }


@pytest.mark.parametrize(
    "failure",
    [
        httpx.Response(500),
        httpx.Response(400, text="Bad request"),
        httpx.Response(400, json={"message": "Invalid"}),
        httpx.Response(200, json={"results": None}),
        httpx.ConnectError("offline"),
        httpx.ReadTimeout("slow"),
    ],
)
def test_a_failure_is_null_and_does_not_hide_the_other_half(get_safety, failure):
    found = httpx.Response(200, json={"results": [recall("A", "01/02/2020")]})
    body = get_safety(recalls=found, complaints=failure).json()
    assert body["complaints"] is None
    assert len(body["recalls"]) == 1
    assert get_safety(recalls=failure).json()["recalls"] is None


def test_another_browser_cannot_look_up_my_car(get_safety):
    assert get_safety(headers={"X-Browser-Id": str(uuid4())}).status_code == 404
