import os

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.db import open_pool
from app.main import app

SERVER = os.getenv("TEST_DATABASE_SERVER", "postgresql://postgres:local-dev-only@127.0.0.1:5432")
TEST_DATABASE = "car_inspector_test"


@pytest.fixture(scope="session")
def database():
    """A separate database, so tests never touch your saved inspections."""
    with psycopg.connect(f"{SERVER}/postgres", autocommit=True, connect_timeout=5) as connection:
        connection.execute(f"drop database if exists {TEST_DATABASE} with (force)")
        connection.execute(f"create database {TEST_DATABASE}")
    with open_pool(f"{SERVER}/{TEST_DATABASE}") as pool:
        yield pool


@pytest.fixture
def pool(database):
    with database.connection() as connection:
        connection.execute("truncate cars cascade")
    return database


@pytest.fixture
def client(pool):
    app.state.pool = pool
    # Not used as a context manager, so startup never opens your real database.
    return TestClient(app)
