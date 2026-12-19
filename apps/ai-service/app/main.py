"""Internal-only FastAPI AI service.

SECURITY BOUNDARY (AGENTS.md Rule 3):
This service MUST NOT be exposed to the public internet or called directly
by apps/web. All traffic must be authenticated, rate-limited, and proxied
internally by apps/api (NestJS AI module) using X-Internal-Token.
"""

from __future__ import annotations

import hmac
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.responses import JSONResponse

from .config import EMBEDDING_DIMENSIONS, get_settings
from .providers import generate_embeddings, generate_grounded_chat_answer
from .schemas import (
    EmbeddingsRequest,
    EmbeddingsResponse,
    InternalChatRequest,
    InternalChatResponse,
    InternalHealthResponse,
)

SERVICE_VERSION = "0.2.0"

app = FastAPI(
    title="Internal AI Service",
    version=SERVICE_VERSION,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


@app.middleware("http")
async def enforce_internal_service_token(request: Request, call_next):
    """Enforce X-Internal-Token authentication on all internal AI service endpoints."""
    settings = get_settings()
    if not settings.internal_token:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"detail": "AI_SERVICE_INTERNAL_TOKEN is not configured on ai-service"},
        )

    provided_token = request.headers.get("x-internal-token")
    if not provided_token or not hmac.compare_digest(provided_token, settings.internal_token):
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": "Unauthorized internal service request"},
        )

    return await call_next(request)


@app.get("/internal/health", response_model=InternalHealthResponse)
async def internal_health() -> InternalHealthResponse:
    settings = get_settings()
    return InternalHealthResponse(
        status="ok",
        service="ai-service",
        version=SERVICE_VERSION,
        provider=settings.active_provider,
        embeddingDimensions=EMBEDDING_DIMENSIONS,
    )


@app.get("/internal/ping")
async def internal_ping() -> dict[str, str]:
    return {"status": "pong"}


@app.post("/internal/embeddings", response_model=EmbeddingsResponse)
async def internal_embeddings(payload: EmbeddingsRequest) -> EmbeddingsResponse:
    settings = get_settings()
    cleaned_texts = [text.strip() or " " for text in payload.texts]
    try:
        vectors, model_name, provider_name = await generate_embeddings(cleaned_texts, settings)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Embedding generation failed: {exc}",
        ) from exc

    return EmbeddingsResponse(
        embeddings=vectors,
        dimensions=EMBEDDING_DIMENSIONS,
        model=model_name,
        provider=provider_name,
    )


@app.post("/internal/chat", response_model=InternalChatResponse)
async def internal_chat(payload: InternalChatRequest) -> InternalChatResponse:
    settings = get_settings()
    try:
        answer, model_name, provider_name = await generate_grounded_chat_answer(
            query=payload.query,
            contexts=payload.contexts,
            history=payload.history,
            settings=settings,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Grounded chat generation failed: {exc}",
        ) from exc

    return InternalChatResponse(
        answer=answer,
        model=model_name,
        provider=provider_name,
        usedContextCount=len(payload.contexts),
    )
