from app.db import SCHEMA


def test_tables_have_the_planned_columns(pool):
    with pool.connection() as connection:
        rows = connection.execute(
            "select table_name, column_name from information_schema.columns"
            " where table_schema = 'public'"
        ).fetchall()
    columns = {}
    for row in rows:
        columns.setdefault(row["table_name"], set()).add(row["column_name"])
    assert columns == {
        "cars": {"id", "user_id", "year", "make", "model", "asking_price", "created_at"},
        "scans": {"id", "car_id", "image_path", "question", "area", "result", "created_at"},
    }


def test_schema_can_run_again_without_losing_data(pool):
    with pool.connection() as connection:
        connection.execute(
            "insert into cars (user_id, year, make, model)"
            " values (gen_random_uuid(), 2018, 'Honda', 'Civic')"
        )
        connection.execute(SCHEMA)
        assert connection.execute("select count(*) as n from cars").fetchone()["n"] == 1
