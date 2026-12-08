
import json
from collections import Counter
from pathlib import Path

from app.services.document_extraction import extract_document
from app.services.document_chunking import chunk_document


def main():
    pdf_path = Path("tests/data/Plan_Etude_GI_2026.pdf")

    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    print("1. Extracting document...")

    extraction_result = extract_document(
        content=pdf_path.read_bytes(),
        filename=pdf_path.name,
        document_id=40,
        version_id=1,
    )

    print(f"Extraction status: {extraction_result['status']}")

    if extraction_result["status"] not in ("SUCCESS", "WARNING"):
        raise RuntimeError("Document extraction was unsuccessful.")

    print(f"Extracted sections: {len(extraction_result['sections'])}")

    print("\n2. Generating chunks...")

    chunking_result = chunk_document(
        extraction_result,
        chunk_size=1000,
        overlap=150,
    )

    chunks = chunking_result["chunks"]

    counts = Counter(
        chunk["metadata"]["content_type"]
        for chunk in chunks
    )

    print("\n========== CHUNKING REPORT ==========")
    print(f"Document ID: {chunking_result['document_id']}")
    print(f"Version ID: {chunking_result['version_id']}")
    print(f"Total chunks: {len(chunks)}")
    print(f"Text chunks: {counts.get('text', 0)}")
    print(f"Table chunks: {counts.get('table', 0)}")

    print("\n========== FIRST FIVE CHUNKS ==========")

    for chunk in chunks[:5]:
        print("\n--------------------------------")
        print(f"Chunk index: {chunk['chunk_index']}")
        print(f"Type: {chunk['metadata']['content_type']}")
        print(f"Length: {len(chunk['content'])}")
        print(f"Metadata: {chunk['metadata']}")
        print(chunk["content"][:500])

    # Validate document/version associations.
    assert all(
        chunk["metadata"]["document_id"] == 40
        and chunk["metadata"]["version_id"] == 1
        for chunk in chunks
    )

    # Validate unique sequential indexes.
    indexes = [chunk["chunk_index"] for chunk in chunks]

    assert indexes == list(range(len(chunks)))

    # Ensure prose chunks don't contain duplicated table dumps.
    assert all(
        "[Table " not in chunk["content"]
        for chunk in chunks
        if chunk["metadata"]["content_type"] == "text"
    )

    output_path = Path("tests/data/chunking_result.json")

    output_path.write_text(
        json.dumps(chunking_result, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("\n========== VALIDATION ==========")
    print("Document/version association: OK")
    print("Sequential indexes: OK")
    print("Table duplication check: OK")
    print(f"Result saved to: {output_path}")
    print("\nChunking test completed successfully!")


if __name__ == "__main__":
    main()
