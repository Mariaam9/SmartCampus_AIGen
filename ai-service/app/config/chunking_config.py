
import os
from pathlib import Path

from dotenv import load_dotenv


# Load the .env file located at the ai-service root.
AI_SERVICE_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(AI_SERVICE_ROOT / ".env")


def _get_positive_int(name: str, default: int) -> int:
    raw_value = os.getenv(name, str(default))

    try:
        value = int(raw_value)
    except ValueError as exc:
        raise ValueError(
            f"{name} must be an integer. Received: {raw_value}"
        ) from exc

    if value <= 0:
        raise ValueError(f"{name} must be greater than zero.")

    return value


CHUNK_SIZE = _get_positive_int("CHUNK_SIZE", 1000)
CHUNK_OVERLAP = _get_positive_int("CHUNK_OVERLAP", 150)
TABLE_CHUNK_SIZE = _get_positive_int("TABLE_CHUNK_SIZE", 1000)

if CHUNK_OVERLAP >= CHUNK_SIZE:
    raise ValueError("CHUNK_OVERLAP must be smaller than CHUNK_SIZE.")
