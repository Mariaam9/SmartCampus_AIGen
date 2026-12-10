
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=10000)


class ChatRequest(BaseModel):
    conversation_id: int = Field(..., gt=0)
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]
    history: list[ChatMessage] = Field(default_factory=list, max_length=100)


class Source(BaseModel):
    document_id: int
    version_id: int
    document_version: int
    chunk_index: int
    title: str
    page: int | None = None
    establishment: str | None = None
    excerpt: str
    score: float


class ChatResponse(BaseModel):
    response: str = Field(..., min_length=1)
    model: str
    status: Literal["answered", "insufficient_evidence"]
    sources: list[Source]
