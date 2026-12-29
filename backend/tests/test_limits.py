import pytest
from fastapi import HTTPException

from app.limits import DAY, HOUR, ScanLimiter


class Clock:
    now = 1000.0

    def __call__(self):
        return self.now


@pytest.fixture
def clock():
    return Clock()


def test_each_person_has_an_hourly_limit(clock):
    limiter = ScanLimiter(per_client_hour=2, total_day=100, clock=clock)
    limiter.check("a")
    clock.now += 600
    limiter.check("a")
    with pytest.raises(HTTPException, match="Try again in 50 minutes") as error:
        limiter.check("a")
    assert error.value.status_code == 429
    limiter.check("b")

    clock.now += HOUR - 600
    limiter.check("a")
    with pytest.raises(HTTPException):
        limiter.check("a")


def test_the_whole_app_has_a_daily_limit(clock):
    limiter = ScanLimiter(per_client_hour=10, total_day=2, clock=clock)
    limiter.check("a")
    limiter.check("b")
    with pytest.raises(HTTPException, match="limit for today"):
        limiter.check("c")
    clock.now += DAY
    limiter.check("c")


def test_old_addresses_are_forgotten(clock):
    limiter = ScanLimiter(clock=clock)
    for number in range(50):
        limiter.check(str(number))
    clock.now += HOUR
    limiter.check("new")
    assert list(limiter.clients) == ["new"]
