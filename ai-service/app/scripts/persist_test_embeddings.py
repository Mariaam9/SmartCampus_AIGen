import json
from pathlib import Path

from app.config.embedding_config import EMBEDDING_DIMENSION
from app.database.connection import get_db_connection
from app.database.vector_store import save_document_chunks

DATA_DIR = Path("tests/data")
DOCUMENT_ID = 1
VERSION_ID = 1
EXPECTED_FILENAME = "Plan_Etude_GI_2026.pdf"

# Load the original test results without modifying them.
chunk_data = json.loads(
    (DATA_DIR / "chunking_result.json").read_text(encoding="utf-8")
)
embedding_data = json.loads(
    (DATA_DIR / "embedding_result.json").read_text(encoding="utf-8")
)

chunks = chunk_data["chunks"]
embedding_entries = embedding_data["embeddings"]

# Verify the expected model and counts.
assert embedding_data["model"] == "intfloat/multilingual-e5-small"
assert len(chunks) == 55
assert len(embedding_entries) == 55
assert len(chunks) == len(embedding_entries)

chunk_map = {item["chunk_index"]: item for item in chunks}
embedding_map = {
    item["chunk_index"]: item for item in embedding_entries
}

assert len(chunk_map) == len(chunks), "Duplicate chunk indices."
assert len(embedding_map) == len(embedding_entries), "Duplicate embedding indices."
assert set(chunk_map) == set(embedding_map), "Chunk indices do not match."

prepared_chunks = []
prepared_embeddings = []

for index in sorted(chunk_map):
    chunk = chunk_map[index]
    entry = embedding_map[index]

    assert chunk["metadata"] == entry["metadata"], (
        f"Metadata mismatch for chunk {index}."
    )

    vector = entry["embedding"]
    assert len(vector) == EMBEDDING_DIMENSION, (
        f"Invalid vector dimension for chunk {index}."
    )

    metadata = dict(chunk["metadata"])
    metadata["document_id"] = DOCUMENT_ID
    metadata["version_id"] = VERSION_ID

    prepared_chunks.append({
        "chunk_index": index,
        "content": chunk["content"],
        "metadata": metadata,
    })
    prepared_embeddings.append(vector)

# Verify the actual database record before inserting anything.
with get_db_connection() as conn:
    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT
                d.id,
                d.statut::text,
                d."statutPublication"::text,
                dv."nomFichier"
            FROM documents d
            JOIN document_versions dv ON dv."documentId" = d.id
            WHERE dv.id = %s;
            """,
            (VERSION_ID,),
        )
        record = cursor.fetchone()

assert record is not None, "Document version not found in PostgreSQL."
assert record[0] == DOCUMENT_ID, "Document ID does not match."
assert record[3] == EXPECTED_FILENAME, "Stored filename does not match."

print("Database record verified:")
print("Document ID:", record[0])
print("Document status:", record[1])
print("Publication status:", record[2])
print("Filename:", record[3])

# Save chunks and embeddings transactionally.
result = save_document_chunks(
    {
        "document_id": DOCUMENT_ID,
        "version_id": VERSION_ID,
        "filename": EXPECTED_FILENAME,
        "total_chunks": len(prepared_chunks),
        "chunks": prepared_chunks,
    },
    prepared_embeddings,
)

print("\nPersistence result:", result)

# Verify the persisted rows.
with get_db_connection() as conn:
    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT
                COUNT(*),
                COUNT(embedding),
                COUNT(DISTINCT "chunkIndex")
            FROM document_chunks
            WHERE "documentVersionId" = %s;
            """,
            (VERSION_ID,),
        )
        counts = cursor.fetchone()

print("\nPostgreSQL verification:")
print("Total chunks:", counts[0])
print("Chunks with embeddings:", counts[1])
print("Distinct chunk indices:", counts[2])

assert counts == (55, 55, 55), "Persistence verification failed."

print("\nSUCCESS: All 55 chunks and embeddings were persisted.")
