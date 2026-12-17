import os

import pytest

from app.database.connection import get_db_connection


pytestmark = pytest.mark.skipif(
    os.getenv("RUN_DATABASE_INTEGRATION") != "1",
    reason=(
        "Requires the local PostgreSQL/pgvector service. Start it and set "
        "RUN_DATABASE_INTEGRATION=1 to run this integration check."
    ),
)


def test_database_connection():
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    current_database(),
                    current_user,
                    extversion
                FROM pg_extension
                WHERE extname = 'vector';
            """)

            result = cur.fetchone()

            print("Database:", result[0])
            print("User:", result[1])
            print("pgvector version:", result[2])

            assert result[0] == "smartcampus"
            assert result[1] == "smartcampus"
            assert result[2] is not None


if __name__ == "__main__":
    test_database_connection()
