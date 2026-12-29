import os
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool, PoolTimeout

SCHEMA = (Path(__file__).parent / "schema.sql").read_text(encoding="utf-8")


@contextmanager
def open_pool(url: str | None = None) -> Iterator[ConnectionPool]:
    """Connect to PostgreSQL and make sure the tables exist."""
    url = url or os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not set. See .env.example.")
    pool = ConnectionPool(
        url,
        min_size=1,
        max_size=5,
        open=False,
        # Replace connections that died, for example when the database restarted.
        check=ConnectionPool.check_connection,
        kwargs={"row_factory": dict_row},
    )
    try:
        try:
            pool.open(wait=True, timeout=10)
        except PoolTimeout as error:
            raise RuntimeError(
                "Could not connect to PostgreSQL. Is Docker running? Try: docker compose up -d"
            ) from error
        with pool.connection() as connection:
            connection.execute(SCHEMA)
        yield pool
    finally:
        pool.close()
