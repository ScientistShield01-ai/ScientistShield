"""Internal-only FastAPI AI service.

SECURITY BOUNDARY:
This service MUST NOT be exposed to the public internet or called directly
by apps/web. All traffic must be authenticated, rate-limited, and proxied
internally by apps/api (NestJS AI module).
"""

import os
from fastapi import Depends, FastAPI, Header, HTTPException, status

app = FastAPI(
    title="Internal AI Service",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


def verify_internal_token(x_internal_token: str | None = Header(default=None)) -> None:
    expected = os.getenv("AI_SERVICE_INTERNAL_TOKEN")
    if not expected or x_internal_token != expected:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized internal service request",
        )


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "ai-service"}


@app.get("/internal/ping", dependencies=[Depends(verify_internal_token)])
def internal_ping() -> dict[str, str]:
    return {"status": "pong"}
