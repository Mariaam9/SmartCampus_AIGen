
import os


EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL",
    "intfloat/multilingual-e5-small",
)

EMBEDDING_DIMENSION = int(
    os.getenv("EMBEDDING_DIMENSION", "384")
)

EMBEDDING_BATCH_SIZE = int(
    os.getenv("EMBEDDING_BATCH_SIZE", "2")
)

EMBEDDING_MAX_LENGTH = int(
    os.getenv("EMBEDDING_MAX_LENGTH", "512")
)

EMBEDDING_NORMALIZE = (
    os.getenv("EMBEDDING_NORMALIZE", "true").lower() == "true"
)

EMBEDDING_DEVICE = os.getenv("EMBEDDING_DEVICE", "auto")


if EMBEDDING_DIMENSION != 384:
    raise ValueError(
        "multilingual-e5-small must use 384 dimensions."
    )

if EMBEDDING_BATCH_SIZE <= 0:
    raise ValueError("EMBEDDING_BATCH_SIZE must be positive.")

if EMBEDDING_MAX_LENGTH <= 0:
    raise ValueError("EMBEDDING_MAX_LENGTH must be positive.")
