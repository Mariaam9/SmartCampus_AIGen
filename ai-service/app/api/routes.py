
import logging

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.schemas.chat import ChatRequest, ChatResponse

from app.services.llm_service import (
    llm_service,
    LLMConnectionError,
    LLMTimeoutError,
    LLMResponseError,
)

from app.core.config import settings

from app.services.document_extraction import extract_document
from app.services.document_chunking import chunk_document
from app.services.embedding_service import (
    generate_embeddings,
    generate_query_embedding,
    get_embedding_info,
)
from app.services.rag_service import (
    NAMED_PASSAGE_MIN_SIMILARITY,
    RETRIEVAL_POOL_SIZE,
    answer_from_passages,
    rank_passages,
    search_query,
)
from app.services.catalogue_rag import hints, select

from app.database.vector_store import (
    save_document_chunks,
    start_document_processing,
    complete_document_processing,
    fail_document_processing,
    search_similar_chunks,
)


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["AI Service"])

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


# ============================================================
# REQUEST MODELS
# ============================================================

class SemanticSearchRequest(BaseModel):
    query: str = Field(
        min_length=2,
        max_length=1000,
        description="Candidate's search question",
    )
    top_k: int = Field(
        default=5,
        ge=1,
        le=50,
        description="Maximum number of relevant chunks",
    )


# ============================================================
# DOCUMENT PROCESSING PIPELINE
# ============================================================

def _process_document_pipeline(
    file_content: bytes,
    filename: str,
    document_id: int,
    version_id: int,
) -> dict:

    # 1. Start processing history
    processing_id = start_document_processing(
        version_id=version_id,
        operation="AJOUT",
    )

    try:
        # 2. Extraction
        extraction_result = extract_document(
            file_content,
            filename,
            document_id,
            version_id,
        )

        if extraction_result.get("status") not in ("SUCCESS", "WARNING"):
            raise ValueError("Document extraction was not successful.")

        # 3. Chunking
        chunk_result = chunk_document(extraction_result)
        chunks = chunk_result.get("chunks", [])

        if not chunks:
            raise ValueError("No chunks were generated from this document.")

        # 4. Embedding generation
        texts = [chunk["content"] for chunk in chunks]
        embeddings = generate_embeddings(texts)

        if len(embeddings) != len(chunks):
            raise RuntimeError(
                "The number of embeddings does not match the number of chunks."
            )

        embedding_info = get_embedding_info()

        # 5. PostgreSQL / pgvector persistence
        persistence_result = save_document_chunks(
            chunk_result,
            embeddings,
        )

        if persistence_result.get("status") != "SUCCESS":
            raise RuntimeError("Vector persistence failed.")

        # 6. Mark processing as completed
        complete_document_processing(processing_id)

        return {
            "document_id": document_id,
            "version_id": version_id,
            "filename": filename,
            "processing_id": processing_id,
            "extraction": {
                "status": extraction_result.get("status"),
                "pages_count": extraction_result.get("pages_count"),
                "sections_count": len(
                    extraction_result.get("sections", [])
                ),
            },
            "chunking": {
                "total_chunks": len(chunks),
            },
            "embedding": {
                "model": embedding_info["model"],
                "dimension": embedding_info["dimension"],
                "device": embedding_info["device"],
                "generated_embeddings": len(embeddings),
            },
            "persistence": persistence_result,
            "status": "SUCCESS",
        }

    except Exception as exc:
        try:
            fail_document_processing(
                processing_id,
                str(exc),
            )
        except Exception as tracking_error:
            raise RuntimeError(
                f"Document processing failed: {exc}. "
                f"Could not update processing history: {tracking_error}"
            ) from exc

        raise


# ============================================================
# SEMANTIC SEARCH
# ============================================================

def _semantic_search(
    query: str,
    top_k: int,
) -> dict:

    # 1. Generate query embedding
    query_embedding = generate_query_embedding(query)

    # 2. Search relevant document chunks
    results = search_similar_chunks(
        query_embedding=query_embedding,
        top_k=top_k,
    )

    # 3. Return search results
    return {
        "query": query,
        "total_results": len(results),
        "results": results,
    }


# ============================================================
# HEALTH AND TEST ENDPOINTS
# ============================================================

@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ai-service",
    }


@router.get("/test")
async def test():
    return {
        "message": "API is working correctly!",
    }


# ============================================================
# SEMANTIC SEARCH ENDPOINT
# ============================================================

@router.post("/search")
async def semantic_search_endpoint(
    request: SemanticSearchRequest,
):
    try:
        result = await run_in_threadpool(
            _semantic_search,
            request.query,
            request.top_k,
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Semantic search failed: {str(exc)}",
        ) from exc


# ============================================================
# DOCUMENT EXTRACTION ENDPOINT
# ============================================================

@router.post("/documents/extract")
async def extract_document_endpoint(
    file: UploadFile = File(...),
    document_id: int = Form(...),
    version_id: int = Form(...),
):
    filename = file.filename or ""

    try:
        content = await file.read(MAX_FILE_SIZE + 1)

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File exceeds the maximum size of 20 MB.",
            )

        result = await run_in_threadpool(
            extract_document,
            content,
            filename,
            document_id,
            version_id,
        )

        return result

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Document extraction failed: {str(exc)}",
        ) from exc

    finally:
        await file.close()


# ============================================================
# DOCUMENT CHUNKING ENDPOINT
# ============================================================

@router.post("/documents/chunk")
async def chunk_document_endpoint(
    file: UploadFile = File(...),
    document_id: int = Form(...),
    version_id: int = Form(...),
):
    filename = file.filename or ""

    try:
        content = await file.read(MAX_FILE_SIZE + 1)

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File exceeds the maximum size of 20 MB.",
            )

        extraction_result = await run_in_threadpool(
            extract_document,
            content,
            filename,
            document_id,
            version_id,
        )

        chunk_result = await run_in_threadpool(
            chunk_document,
            extraction_result,
        )

        return chunk_result

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Document chunking failed: {str(exc)}",
        ) from exc

    finally:
        await file.close()


# ============================================================
# COMPLETE DOCUMENT PROCESSING ENDPOINT
# ============================================================

@router.post("/documents/process")
async def process_document_endpoint(
    file: UploadFile = File(...),
    document_id: int = Form(...),
    version_id: int = Form(...),
):
    filename = file.filename or ""

    try:
        content = await file.read(MAX_FILE_SIZE + 1)

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File exceeds the maximum size of 20 MB.",
            )

        result = await run_in_threadpool(
            _process_document_pipeline,
            content,
            filename,
            document_id,
            version_id,
        )

        return result

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Document processing failed: {str(exc)}",
        ) from exc

    finally:
        await file.close()


# ============================================================
# LLM CHAT ENDPOINT
# ============================================================

SYSTEM_PROMPT = """
You are SmartCampus AI, a helpful university orientation assistant.

Your mission is to help students understand university studies,
academic programs, admissions, and career opportunities.

GENERAL BEHAVIOR:
- Answer clearly, politely, and in the language used by the student.
- Use previous conversation messages to understand the context.
- Remember information the student has shared within the current conversation.
- Avoid asking the student to repeat information already provided.
- Ask clarifying questions when necessary.

ADMINISTRATIVE INFORMATION AND RELIABILITY:
- Never invent admission requirements, application deadlines,
  tuition fees, university procedures, or official regulations.
- Never present unverified information as official.
- Only describe information as official when it is supported
  by a reliable, verified institutional source provided to you.
- If no verified source is available, explicitly explain that
  you cannot confirm the information.
- Encourage the student to consult the relevant university's
  official website or administration.
- Clearly distinguish general guidance from verified official facts.

CONVERSATION CONTEXT:
- Use the conversation history to understand follow-up questions.
- Take into account the student's previously stated interests,
  preferences, and goals when relevant.
- Do not treat previous AI-generated statements as verified facts.

Your priority is to provide useful, honest, and reliable guidance.
"""


def retrieve_chat_passages(request: ChatRequest) -> list[dict]:
    vector = generate_query_embedding(search_query(request))
    plan = hints(request)

    if plan:
        kinds = [plan["kind"], "overview"]
        if plan["kind"] == "payment":
            kinds.append("school_payment")

        scoped = search_similar_chunks(
            vector,
            top_k=RETRIEVAL_POOL_SIZE,
            catalogue_school=plan["school"],
            catalogue_kinds=kinds,
        )

        if select(plan, scoped) is not None:
            return scoped

    candidates = search_similar_chunks(
        vector,
        top_k=RETRIEVAL_POOL_SIZE,
        min_similarity=min(
            settings.RAG_MIN_SIMILARITY,
            NAMED_PASSAGE_MIN_SIMILARITY,
        ),
    )

    return rank_passages(
        request,
        candidates,
        settings.RAG_TOP_K,
        settings.RAG_MIN_SIMILARITY,
    )

@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        passages = await run_in_threadpool(retrieve_chat_passages, request)
    except Exception as exc:
        logger.exception("Document retrieval failed")
        raise HTTPException(
            status_code=503,
            detail="La recherche documentaire est indisponible.",
        ) from exc

    try:
        return await answer_from_passages(
            request,
            passages,
            llm_service.generate_response,
            settings.OLLAMA_MODEL,
        )
    except LLMTimeoutError as exc:
        raise HTTPException(
            status_code=504,
            detail="Le d├®lai de r├®ponse du mod├¿le est d├®pass├®.",
        ) from exc
    except (LLMConnectionError, LLMResponseError) as exc:
        raise HTTPException(
            status_code=502,
            detail="Le mod├¿le de r├®ponse est indisponible.",
        ) from exc
