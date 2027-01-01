import math
import time
from collections import deque

from fastapi import HTTPException

HOUR = 60 * 60
DAY = 24 * HOUR


class ScanLimiter:
    """Caps AI checks per person and for the whole app, to protect the Gemini quota.

    Counts are kept in memory, so they work for one server process and reset on restart.
    """

    def __init__(self, per_client_hour: int = 30, total_day: int = 300, clock=time.monotonic):
        self.per_client_hour = per_client_hour
        self.total_day = total_day
        self.clock = clock
        self.clients: dict[str, deque[float]] = {}
        self.total: deque[float] = deque()

    def check(self, client: str) -> None:
        """Count one AI check, or raise a 429 error if a limit is reached."""
        now = self.clock()
        self._forget_old(now)
        recent = self.clients.get(client, deque())
        if len(recent) >= self.per_client_hour:
            minutes = math.ceil((recent[0] + HOUR - now) / 60)
            unit = "minute" if minutes == 1 else "minutes"
            raise HTTPException(
                429,
                f"You have reached the limit of {self.per_client_hour} photo checks an hour."
                f" Try again in {minutes} {unit}.",
            )
        if len(self.total) >= self.total_day:
            raise HTTPException(
                429, "The app has reached its photo check limit for today. Try again tomorrow."
            )
        recent.append(now)
        self.clients[client] = recent
        self.total.append(now)

    def _forget_old(self, now: float) -> None:
        while self.total and self.total[0] <= now - DAY:
            self.total.popleft()
        for client, times in list(self.clients.items()):
            while times and times[0] <= now - HOUR:
                times.popleft()
            if not times:
                del self.clients[client]


scan_limiter = ScanLimiter()
