"""Pydantic schemas for internal FastAPI AI endpoints."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


class InternalHealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    provider: str
    embeddingDimensions: int


class EmbeddingsRequest(BaseModel):
    texts: list[str] = Field(..., min_length=1, max_length=128)


class EmbeddingsResponse(BaseModel):
    embeddings: list[list[float]]
    dimensions: int
    model: str
    provider: str


class RagContextChunk(BaseModel):
    documentId: str
    documentTitle: str
    chunkIndex: int = Field(..., ge=0)
    content: str
    similarity: float = 0.0


class ChatTurn(BaseModel):
    role: Literal["USER", "ASSISTANT", "SYSTEM"]
    content: str


class InternalChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=8000)
    contexts: list[RagContextChunk] = Field(default_factory=list, max_length=20)
    history: list[ChatTurn] = Field(default_factory=list, max_length=30)
    tenantId: str | None = None


class InternalChatResponse(BaseModel):
    answer: str
    model: str
    provider: str
    usedContextCount: int
