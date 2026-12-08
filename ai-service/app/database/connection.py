
import os
from pathlib import Path
from contextlib import contextmanager
from typing import Iterator

import psycopg
from dotenv import load_dotenv
from pgvector.psycopg import register_vector


# Load the AI service root .env file.
AI_SERVICE_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(AI_SERVICE_ROOT / ".env")


def get_database_url() -> str:
    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        raise RuntimeError("DATABASE_URL is not configured.")

    return database_url


@contextmanager
def get_db_connection() -> Iterator[psycopg.Connection]:
    """Provide a PostgreSQL connection with pgvector support."""

    connection = psycopg.connect(get_database_url())

    try:
        register_vector(connection)
        yield connection
    finally:
        connection.close()
