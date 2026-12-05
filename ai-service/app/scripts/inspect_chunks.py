
import json
import sys
from collections import Counter
from pathlib import Path

from app.services.document_chunking import chunk_document


def main():
    if len(sys.argv) != 2:
        print("Usage: python -m scripts.inspect_chunks <extraction_json>")
        raise SystemExit(1)

    input_path = Path(sys.argv[1])

    with input_path.open("r", encoding="utf-8") as file:
        extraction_result = json.load(file)

    result = chunk_document(extraction_result)

    chunks = result["chunks"]

    print("\n========== CHUNKING REPORT ==========")
    print(f"Document ID: {result['document_id']}")
    print(f"Version ID:  {result['version_id']}")
    print(f"Filename:    {result['filename']}")
    print(f"Total chunks: {result['total_chunks']}")

    types = Counter(
        chunk["metadata"]["content_type"]
        for chunk in chunks
    )

    print(f"Text chunks:  {types.get('text', 0)}")
    print(f"Table chunks: {types.get('table', 0)}")

    print("\n========== CHUNK PREVIEWS ==========")

    for chunk in chunks[:5]:
        print("\n------------------------------------")
        print(f"Chunk index: {chunk['chunk_index']}")
        print(f"Content type: {chunk['metadata']['content_type']}")
        print(f"Document ID: {chunk['metadata']['document_id']}")
        print(f"Version ID: {chunk['metadata']['version_id']}")
        print(f"Content length: {len(chunk['content'])}")
        print("Content:")
        print(chunk["content"][:700])

    # Basic integrity checks.
    assert all(
        chunk["metadata"]["document_id"] == result["document_id"]
        for chunk in chunks
    )

    assert all(
        chunk["metadata"]["version_id"] == result["version_id"]
        for chunk in chunks
    )

    assert [
        chunk["chunk_index"] for chunk in chunks
    ] == list(range(len(chunks)))

    text_chunks = [
        chunk for chunk in chunks
        if chunk["metadata"]["content_type"] == "text"
    ]

    assert all(
        "[Table " not in chunk["content"]
        for chunk in text_chunks
    )

    output_path = Path("tests/data/chunking_result.json")
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", encoding="utf-8") as file:
        json.dump(result, file, ensure_ascii=False, indent=2)

    print("\n========== VALIDATION ==========")
    print("Document/version association: OK")
    print("Sequential chunk indexes: OK")
    print("Table duplication check: OK")
    print(f"Full result saved to: {output_path}")


if __name__ == "__main__":
    main()
