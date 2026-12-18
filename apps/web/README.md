# `@repo/web` — Next.js Frontend

Next.js (App Router, TypeScript) client application for the Modular Monolith SaaS platform.

## Architectural Constraints
- Communicate **only** with `apps/api` (`NEXT_PUBLIC_API_URL`).
- Never call `apps/ai-service` directly from the browser or Next.js server routes.
- Never import `@repo/database` directly; all data access goes through `apps/api`.
