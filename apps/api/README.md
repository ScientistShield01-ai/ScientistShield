# `@repo/api` — NestJS Modular Monolith

Core NestJS backend hosting all five bounded-context modules:
- `src/modules/core` (`core` schema)
- `src/modules/fitness` (`fitness` schema)
- `src/modules/programming` (`programming` schema)
- `src/modules/ai` (`ai` schema — sole internal proxy to `apps/ai-service`)
- `src/modules/robotics` (`robotics` schema)

## Architectural Constraints
- Enforce strict NestJS module boundaries: interact across modules only via exported facades or domain events.
- Each module may only query Prisma models in its own PostgreSQL schema.
- All requests to `apps/ai-service` must be authenticated, rate-limited, and proxied through `src/modules/ai`.
