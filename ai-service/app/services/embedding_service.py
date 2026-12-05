
from functools import lru_cache
from typing import Any

import numpy as np
import torch
from sentence_transformers import SentenceTransformer

from app.config.embedding_config import (
    EMBEDDING_BATCH_SIZE,
    EMBEDDING_DEVICE,
    EMBEDDING_DIMENSION,
    EMBEDDING_MAX_LENGTH,
    EMBEDDING_MODEL,
    EMBEDDING_NORMALIZE,
)


def _resolve_device() -> str:
    if EMBEDDING_DEVICE == "auto":
        return "cuda" if torch.cuda.is_available() else "cpu"

    if EMBEDDING_DEVICE == "cuda" and not torch.cuda.is_available():
        raise RuntimeError("CUDA was requested but is not available.")

    return EMBEDDING_DEVICE


@lru_cache(maxsize=1)
def get_embedding_model() -> SentenceTransformer:
    device = _resolve_device()

    model = SentenceTransformer(
        EMBEDDING_MODEL,
        device=device,
        trust_remote_code=False,
    )

    model.max_seq_length = EMBEDDING_MAX_LENGTH

    actual_dimension = model.get_sentence_embedding_dimension()

    if actual_dimension != EMBEDDING_DIMENSION:
        raise RuntimeError(
            f"Expected {EMBEDDING_DIMENSION} dimensions, "
            f"received {actual_dimension}."
        )

    return model


def _generate_embeddings(
    texts: list[str],
    prefix: str,
    batch_size: int | None = None,
) -> list[list[float]]:
    if not isinstance(texts, list):
        raise TypeError("texts must be a list of strings.")

    if not texts:
        return []

    if any(not isinstance(text, str) or not text.strip() for text in texts):
        raise ValueError("Every text must be a non-empty string.")

    model = get_embedding_model()

    prepared_texts = [
        f"{prefix}{text.strip()}"
        for text in texts
    ]

    embeddings = model.encode(
        prepared_texts,
        batch_size=(
            EMBEDDING_BATCH_SIZE if batch_size is None else batch_size
        ),
        show_progress_bar=False,
        convert_to_numpy=True,
        normalize_embeddings=EMBEDDING_NORMALIZE,
    )

    embeddings = np.asarray(embeddings, dtype=np.float32)

    expected_shape = (len(texts), EMBEDDING_DIMENSION)

    if embeddings.shape != expected_shape:
        raise RuntimeError(
            f"Unexpected embedding shape: {embeddings.shape}. "
            f"Expected: {expected_shape}."
        )

    if not np.isfinite(embeddings).all():
        raise RuntimeError("Embeddings contain NaN or infinite values.")

    return embeddings.tolist()


def generate_embeddings(
    texts: list[str],
    batch_size: int | None = None,
) -> list[list[float]]:
    """Generate passage embeddings for document chunks."""
    return _generate_embeddings(
        texts=texts,
        prefix="passage: ",
        batch_size=batch_size,
    )


def generate_query_embeddings(
    queries: list[str],
    batch_size: int | None = None,
) -> list[list[float]]:
    """Generate query embeddings for semantic search."""
    return _generate_embeddings(
        texts=queries,
        prefix="query: ",
        batch_size=batch_size,
    )


def generate_embedding(text: str) -> list[float]:
    """Generate one document passage embedding."""
    return generate_embeddings([text])[0]


def generate_query_embedding(query: str) -> list[float]:
    """Generate one query embedding."""
    return generate_query_embeddings([query])[0]


def get_embedding_info() -> dict[str, Any]:
    model = get_embedding_model()

    return {
        "model": EMBEDDING_MODEL,
        "dimension": model.get_sentence_embedding_dimension(),
        "device": str(model.device),
        "max_sequence_length": model.max_seq_length,
        "normalized": EMBEDDING_NORMALIZE,
        "document_prefix": "passage: ",
        "query_prefix": "query: ",
    }
