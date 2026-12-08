
import json
import time
from pathlib import Path

import numpy as np

from app.services.embedding_service import (
    generate_embeddings,
    get_embedding_info,
)


def main():
    input_path = Path("tests/data/chunking_result.json")
    output_path = Path("tests/data/embedding_result.json")

    if not input_path.exists():
        raise FileNotFoundError(
            f"Chunking result not found: {input_path}"
        )

    data = json.loads(input_path.read_text(encoding="utf-8"))
    chunks = data.get("chunks", [])

    if not chunks:
        raise ValueError("No chunks found in chunking_result.json.")

    print("Loading embedding model...")
    print(json.dumps(get_embedding_info(), indent=2))

    texts = [chunk["content"] for chunk in chunks]

    print(f"\nGenerating embeddings for {len(texts)} chunks...")

    start = time.perf_counter()
    embeddings = generate_embeddings(texts)
    elapsed = time.perf_counter() - start

    vectors = np.asarray(embeddings, dtype=np.float32)

    assert vectors.shape == (len(chunks), 384)

    if vectors.shape[0] > 1:
        norms = np.linalg.norm(vectors, axis=1)
        print(f"Minimum vector norm: {norms.min():.6f}")
        print(f"Maximum vector norm: {norms.max():.6f}")

    result = {
        "document_id": data["document_id"],
        "version_id": data["version_id"],
        "model": get_embedding_info()["model"],
        "dimension": 1024,
        "total_embeddings": len(embeddings),
        "generation_time_seconds": round(elapsed, 3),
        "embeddings": [
            {
                "chunk_index": chunk["chunk_index"],
                "metadata": chunk["metadata"],
                "embedding": embedding,
            }
            for chunk, embedding in zip(chunks, embeddings)
        ],
    }

    output_path.write_text(
        json.dumps(result, ensure_ascii=False),
        encoding="utf-8",
    )

    print("\n========== EMBEDDING REPORT ==========")
    print(f"Total chunks: {len(chunks)}")
    print(f"Embedding dimension: {vectors.shape[1]}")
    print(f"Generation time: {elapsed:.2f} seconds")
    print(f"Average per chunk: {elapsed / len(chunks):.3f} seconds")
    print(f"Output: {output_path}")


if __name__ == "__main__":
    main()
