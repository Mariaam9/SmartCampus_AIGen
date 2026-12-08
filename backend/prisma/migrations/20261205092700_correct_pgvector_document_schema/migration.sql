-- Ensure pgvector is available.
CREATE EXTENSION IF NOT EXISTS vector;

-- Remove the two columns accidentally added to formations.
ALTER TABLE "formations"
DROP COLUMN "embedding",
DROP COLUMN "statutPublication";

-- Add publication status to documents.
ALTER TABLE "documents"
ADD COLUMN "statutPublication" "PublicationStatus"
NOT NULL DEFAULT 'BROUILLON';

CREATE INDEX "documents_statutPublication_idx"
ON "documents"("statutPublication");

-- Store 384-dimensional embeddings alongside document chunks.
ALTER TABLE "document_chunks"
ADD COLUMN "embedding" vector(384);
