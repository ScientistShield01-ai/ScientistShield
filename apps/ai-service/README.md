# `apps/ai-service` — Internal Python FastAPI AI Service

Private internal service handling AI/ML inference, embeddings, and orchestration.

## Architectural Constraints
- **Internal-only:** Must bind only to private network interfaces and never be exposed publicly.
- **No direct frontend access:** Must only be invoked by `apps/api` (`src/modules/ai`) with a valid `X-Internal-Token` header.
