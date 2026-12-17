
import math
from contextlib import nullcontext
from typing import Any

from pgvector import Vector
from psycopg.types.json import Jsonb

from app.config.embedding_config import EMBEDDING_DIMENSION
from app.database.connection import get_db_connection


# ============================================================
# DOCUMENT CHUNK PERSISTENCE
# ============================================================

def save_document_chunks(
    chunk_result: dict[str, Any],
    embeddings: list[list[float]],
    *,
    connection=None,
) -> dict[str, Any]:
    """Save document chunks and their embeddings in PostgreSQL."""

    if not isinstance(chunk_result, dict):
        raise TypeError("chunk_result must be a dictionary.")

    version_id = chunk_result.get("version_id")
    chunks = chunk_result.get("chunks")

    if not isinstance(version_id, int) or version_id <= 0:
        raise ValueError("A valid version_id is required.")

    if not isinstance(chunks, list):
        raise TypeError("chunks must be a list.")

    if not isinstance(embeddings, list):
        raise TypeError("embeddings must be a list.")

    if len(chunks) != len(embeddings):
        raise ValueError("Chunk and embedding counts do not match.")

    if not chunks:
        return {
            "version_id": version_id,
            "saved_chunks": 0,
            "status": "SUCCESS",
        }

    prepared_rows = []
    seen_indices = set()

    for chunk, embedding in zip(chunks, embeddings):
        if not isinstance(chunk, dict):
            raise TypeError("Every chunk must be a dictionary.")

        chunk_index = chunk.get("chunk_index")
        content = chunk.get("content")
        metadata = chunk.get("metadata")

        if not isinstance(chunk_index, int) or chunk_index < 0:
            raise ValueError("Invalid chunk_index.")

        if chunk_index in seen_indices:
            raise ValueError(f"Duplicate chunk_index: {chunk_index}")

        seen_indices.add(chunk_index)

        if not isinstance(content, str) or not content.strip():
            raise ValueError(f"Empty content in chunk {chunk_index}.")

        if not isinstance(metadata, dict):
            raise TypeError(f"Invalid metadata in chunk {chunk_index}.")

        if not isinstance(embedding, list):
            raise TypeError(f"Invalid embedding in chunk {chunk_index}.")

        if len(embedding) != EMBEDDING_DIMENSION:
            raise ValueError(
                f"Chunk {chunk_index}: expected {EMBEDDING_DIMENSION} "
                f"dimensions, received {len(embedding)}."
            )

        vector_values = [float(value) for value in embedding]

        if not all(math.isfinite(value) for value in vector_values):
            raise ValueError(
                f"Invalid vector values in chunk {chunk_index}."
            )

        prepared_rows.append((
            version_id,
            content,
            chunk_index,
            Jsonb(metadata),
            Vector(vector_values),
        ))

    insert_query = """
        INSERT INTO document_chunks (
            "documentVersionId",
            contenu,
            "chunkIndex",
            metadata,
            embedding
        )
        VALUES (%s, %s, %s, %s, %s);
    """

    with (get_db_connection() if connection is None else nullcontext(connection)) as conn:
        with conn.transaction():
            with conn.cursor() as cursor:
                cursor.execute(
                    """
                    DELETE FROM document_chunks
                    WHERE "documentVersionId" = %s;
                    """,
                    (version_id,),
                )

                cursor.executemany(insert_query, prepared_rows)

    return {
        "version_id": version_id,
        "saved_chunks": len(prepared_rows),
        "status": "SUCCESS",
    }


# ============================================================
# DOCUMENT PROCESSING HISTORY
# ============================================================

def start_document_processing(
    version_id: int,
    operation: str = "AJOUT",
) -> int:
    """Create a processing record and mark it as in progress."""

    if not isinstance(version_id, int) or version_id <= 0:
        raise ValueError("A valid version_id is required.")

    if operation not in ("AJOUT", "MODIFICATION", "SUPPRESSION"):
        raise ValueError("Invalid document operation.")

    with get_db_connection() as conn:
        with conn.transaction():
            with conn.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT d.type
                    FROM document_versions v
                    JOIN documents d ON d.id = v."documentId"
                    WHERE v.id = %s;
                    """,
                    (version_id,),
                )

                row = cursor.fetchone()

                if row is None or row[0] == "SMARTCAMPUS_CATALOGUE_AUTO_V1":
                    raise ValueError(
                        "Document version not available for manual processing."
                    )
                cursor.execute(
                    """
                    INSERT INTO traitements_documents (
                        "documentVersionId",
                        "typeOperation",
                        statut,
                        "dateDebut",
                        "createdAt"
                    )
                    VALUES (%s, %s, 'EN_COURS', NOW(), NOW())
                    RETURNING id;
                    """,
                    (version_id, operation),
                )

                processing_id = cursor.fetchone()[0]

    return processing_id


def complete_document_processing(processing_id: int) -> None:
    """Mark a processing record as successfully completed."""

    with get_db_connection() as conn:
        with conn.transaction():
            with conn.cursor() as cursor:
                cursor.execute(
                    """
                    UPDATE traitements_documents
                    SET statut = 'TERMINE',
                        "dateFin" = NOW(),
                        erreur = NULL
                    WHERE id = %s;
                    """,
                    (processing_id,),
                )

                if cursor.rowcount != 1:
                    raise ValueError("Processing record not found.")


def fail_document_processing(
    processing_id: int,
    error_message: str,
) -> None:
    """Mark a processing record as failed."""

    with get_db_connection() as conn:
        with conn.transaction():
            with conn.cursor() as cursor:
                cursor.execute(
                    """
                    UPDATE traitements_documents
                    SET statut = 'ECHEC',
                        "dateFin" = NOW(),
                        erreur = %s
                    WHERE id = %s;
                    """,
                    (error_message[:5000], processing_id),
                )

                if cursor.rowcount != 1:
                    raise ValueError("Processing record not found.")


# ============================================================
# SEMANTIC SEARCH
# ============================================================

def search_similar_chunks(
    query_embedding: list[float],
    top_k: int = 5,
    min_similarity: float = -1.0,
    *,
    catalogue_school: str | None = None,
    catalogue_kinds: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Search published document chunks with optional catalogue filtering."""

    if not isinstance(query_embedding, list):
        raise TypeError("query_embedding must be a list.")

    if len(query_embedding) != EMBEDDING_DIMENSION:
        raise ValueError(
            f"Expected {EMBEDDING_DIMENSION} dimensions, "
            f"received {len(query_embedding)}."
        )

    if not all(
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
        for value in query_embedding
    ):
        raise ValueError("Query embedding contains invalid values.")

    if not isinstance(top_k, int) or isinstance(top_k, bool):
        raise TypeError("top_k must be an integer.")

    if not 1 <= top_k <= 50:
        raise ValueError("top_k must be between 1 and 50.")

    if (
        not isinstance(min_similarity, (int, float))
        or isinstance(min_similarity, bool)
        or not math.isfinite(min_similarity)
        or not -1 <= min_similarity <= 1
    ):
        raise ValueError("min_similarity must be a finite number between -1 and 1.")

    if catalogue_school is not None:
        if not isinstance(catalogue_school, str) or not catalogue_school.strip():
            raise ValueError("catalogue_school must be a non-empty string.")

    if catalogue_kinds is not None:
        if (
            not isinstance(catalogue_kinds, list)
            or not all(
                isinstance(kind, str) and kind.strip()
                for kind in catalogue_kinds
            )
        ):
            raise ValueError("catalogue_kinds must be a list of non-empty strings.")

    if catalogue_school is not None and not catalogue_kinds:
        raise ValueError(
            "catalogue_kinds must not be empty when catalogue_school is provided."
        )

    query_vector = Vector(
        [float(value) for value in query_embedding]
    )

    search_query = """
        WITH eligible AS (
            SELECT
                dc.id AS chunk_id,
                dc.contenu AS content,
                dc."chunkIndex" AS chunk_index,
                dc.metadata AS metadata,

                dv.id AS version_id,
                dv.version AS document_version,
                dv."nomFichier" AS filename,

                d.id AS document_id,
                d.nom AS document_name,
                d.type AS document_type,
                d.description AS document_description,
                d."etablissementId" AS etablissement_id,
                d."formationId" AS formation_id,

                f.nom AS formation_name,
                e.code AS establishment,

                lower(
                    btrim(regexp_replace(dc.contenu, '[[:space:]]+', ' ', 'g'))
                ) AS normalized_content,

                1 - (dc.embedding <=> %s) AS similarity

            FROM document_chunks dc

            JOIN document_versions dv
                ON dv.id = dc."documentVersionId"

            JOIN documents d
                ON d.id = dv."documentId"

            LEFT JOIN formations f
                ON f.id = d."formationId"

            LEFT JOIN etablissements e
                ON e.id = d."etablissementId"

            JOIN LATERAL (
                SELECT td.statut, td."typeOperation"
                FROM traitements_documents td
                WHERE td."documentVersionId" = dv.id
                ORDER BY td."createdAt" DESC, td.id DESC
                LIMIT 1
            ) latest_processing
                ON latest_processing.statut = 'TERMINE'
                AND latest_processing."typeOperation" <> 'SUPPRESSION'

            WHERE
                dc.embedding IS NOT NULL

                AND (
                    %s::text IS NULL
                    OR (
                        d.type = 'SMARTCAMPUS_CATALOGUE_AUTO_V1'
                        AND e.code = %s
                        AND dc.metadata->>'catalogue_kind' = ANY(%s::text[])
                    )
                )

                AND NOT EXISTS (
                    SELECT 1
                    FROM document_versions newer
                    WHERE newer."documentId" = dv."documentId"
                        AND newer.version > dv.version
                )

                AND (
                    d.type <> 'SMARTCAMPUS_CATALOGUE_AUTO_V1'
                    OR (
                        d."uploadedBy" IS NULL
                        AND (
                            d.description LIKE 'school:%%'
                            OR f.id IS NOT NULL
                        )
                    )
                )

                AND (
                    d.type <> 'SMARTCAMPUS_CATALOGUE_AUTO_V1'
                    OR (
                        NOT EXISTS (
                            SELECT 1
                            FROM jsonb_array_elements_text(
                                COALESCE(
                                    dc.metadata->'catalogue_refs'->'formations',
                                    '[]'::jsonb
                                )
                            ) ref(id)
                            WHERE NOT EXISTS (
                                SELECT 1
                                FROM formations cf
                                WHERE cf.id = ref.id::int
                                    AND cf.statut = 'PUBLIE'
                            )
                        )

                        AND NOT EXISTS (
                            SELECT 1
                            FROM jsonb_array_elements_text(
                                COALESCE(
                                    dc.metadata->'catalogue_refs'->'tarifs',
                                    '[]'::jsonb
                                )
                            ) ref(id)
                            WHERE NOT EXISTS (
                                SELECT 1
                                FROM tarifs ct
                                WHERE ct.id = ref.id::int
                                    AND ct."statutPublication" = 'PUBLIE'
                                    AND (
                                        ct."dateDebutValidite" IS NULL
                                        OR ct."dateDebutValidite" <= NOW()
                                    )
                                    AND (
                                        ct."dateFinValidite" IS NULL
                                        OR ct."dateFinValidite" >= NOW()
                                    )
                            )
                        )

                        AND NOT EXISTS (
                            SELECT 1
                            FROM jsonb_array_elements_text(
                                COALESCE(
                                    dc.metadata->'catalogue_refs'->'conditions_admission',
                                    '[]'::jsonb
                                )
                            ) ref(id)
                            WHERE NOT EXISTS (
                                SELECT 1
                                FROM conditions_admission ca
                                WHERE ca.id = ref.id::int
                                    AND ca."statutPublication" = 'PUBLIE'
                                    AND (
                                        ca."dateDebutValidite" IS NULL
                                        OR ca."dateDebutValidite" <= NOW()
                                    )
                                    AND (
                                        ca."dateFinValidite" IS NULL
                                        OR ca."dateFinValidite" >= NOW()
                                    )
                            )
                        )
                    )
                )

                AND d.statut = 'ACTIF'
                AND d."statutPublication" = 'PUBLIE'
                AND (
                    d."formationId" IS NULL
                    OR f.statut = 'PUBLIE'
                )

        ), unique_passages AS (
            SELECT DISTINCT ON (normalized_content) *
            FROM eligible
            WHERE similarity BETWEEN %s AND 1
                AND normalized_content <> ''
            ORDER BY normalized_content, similarity DESC, chunk_id
        )

        SELECT
            chunk_id,
            content,
            chunk_index,
            metadata,
            version_id,
            document_version,
            filename,
            document_id,
            document_name,
            document_type,
            document_description,
            etablissement_id,
            formation_id,
            formation_name,
            establishment,
            similarity
        FROM unique_passages
        ORDER BY similarity DESC, chunk_id
        LIMIT %s;
    """

    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(
                search_query,
                (
                    query_vector,
                    catalogue_school,
                    catalogue_school,
                    catalogue_kinds or [],
                    min_similarity,
                    top_k,
                ),
            )

            column_names = [
                description.name
                for description in cursor.description
            ]

            rows = cursor.fetchall()

    return [
        dict(zip(column_names, row))
        for row in rows
    ]
