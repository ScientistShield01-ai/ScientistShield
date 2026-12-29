# AGENTS.md — Modular Monolith SaaS Platform

This document is the authoritative architectural contract for all human engineers and AI coding agents working in this repository. Every change MUST adhere to the tech stack, directory layout, and non-negotiable architectural boundaries defined below.

---

## 1. Architecture Overview

We are building a **Modular Monolith SaaS platform**. Domain logic is cleanly separated into bounded contexts inside a unified monorepo and a single NestJS runtime, backed by schema-isolated PostgreSQL storage, with a dedicated internal Python FastAPI service for AI/ML workloads.

### Repository Layout

```text
.
├── AGENTS.md                  # Architecture contract & engineering rules (this file)
├── package.json               # Root workspace scripts & Turborepo orchestration
├── pnpm-workspace.yaml        # pnpm workspace definitions (apps/*, packages/*)
├── turbo.json                 # Turborepo task graph & caching configuration
├── apps/
│   ├── web/                   # Next.js frontend application (App Router, TypeScript)
│   ├── api/                   # NestJS Modular Monolith API & gateway (TypeScript)
│   └── ai-service/            # Python FastAPI internal AI/ML service
└── packages/
    └── database/              # Shared Prisma client & PostgreSQL multiSchema definitions
```

---

## 2. Approved Tech Stack

| Layer | Technology | Role & Notes |
| --- | --- | --- |
| **Monorepo** | pnpm Workspaces + Turborepo | Dependency management, workspace linking, task orchestration & caching |
| **Frontend** | Next.js (TypeScript) | SSR/RSC web client in `apps/web`; communicates only with `apps/api` |
| **Core Backend** | NestJS (TypeScript) | Modular Monolith API in `apps/api`; owns auth, tenancy, business domains, and AI proxying |
| **AI / ML Service** | Python FastAPI | Internal-only AI/ML inference, RAG, embeddings, and orchestration in `apps/ai-service` |
| **Database** | PostgreSQL 17 + `pgvector` | Primary relational + vector store with strict schema isolation (`multiSchema`) |
| **ORM / Schema** | Prisma (`packages/database`) | Type-safe schema management and client generation across isolated PostgreSQL schemas |
| **Cache & Queues** | Redis | Distributed caching, rate limiting, session/token state, pub/sub, and background job queues |
| **Object Storage** | MinIO | S3-compatible storage for user uploads, media, datasets, and generated artifacts |

Do not introduce alternative databases, ORMs, web frameworks, or message brokers without explicit architectural approval.

---

## 3. Strict Architecture Rules (Non-Negotiable)

### Rule 1: No Cross-Schema Prisma Foreign Keys

PostgreSQL 17 is partitioned into **five bounded-context schemas**:
- `core` — Identity, tenancy, authentication, billing, audit, and platform settings
- `fitness` — Fitness tracking, workouts, metrics, and coaching domain
- `programming` — Software engineering, code exercises, learning paths, and sandboxes
- `ai` — AI conversations, prompt templates, vector embeddings (`pgvector`), and agent runs
- `robotics` — Robotics telemetry, simulations, hardware profiles, and control workflows

**Mandatory constraints:**
1. **Zero cross-schema `@relation` / `FOREIGN KEY` constraints.** A Prisma model in schema `A` MUST NEVER declare a `@relation` or database-level foreign key referencing a model in schema `B`.
2. **Reference by opaque scalar ID only.** Cross-domain references (such as a `fitness` or `robotics` record belonging to a user in `core`) MUST be stored as plain scalar fields (e.g., `userId String @db.Uuid`) and indexed as needed, without a Prisma `@relation`.
3. **Application-level integrity & eventual consistency.** Referential validation across schemas is enforced via domain module public facades or asynchronous domain events, never via cross-schema SQL joins or cascading database constraints.
4. **Why:** Preserves strict bounded-context ownership so any domain schema can be migrated, scaled, or extracted into a standalone database/service without schema untangling.

### Rule 2: Strict NestJS Module Boundaries

Inside `apps/api`, each bounded context (`core`, `fitness`, `programming`, `ai`, `robotics`) lives in its own dedicated NestJS module.

**Mandatory constraints:**
1. **No reaching into another module's internals.** A module MUST NOT import internal services, repositories, entities, DTOs, or helper files from another domain module.
2. **Communicate only via explicit public contracts.** Cross-module interaction MUST happen exclusively through:
   - Explicitly exported Facade/Contract services listed in a module's `exports` array, OR
   - Asynchronous domain events (e.g., NestJS event bus / Redis-backed queues).
3. **Schema ownership per module.** Each NestJS domain module may only read/write Prisma models belonging to its own PostgreSQL schema. Never query another domain's tables directly from a foreign module.
4. **No circular module dependencies.** Avoid `forwardRef()` between domain modules; use domain events or extract shared primitives into a thin shared contract if needed.

### Rule 3: Internal-Only AI Proxying

`apps/ai-service` (Python FastAPI) is a **private internal service** and MUST NEVER be exposed to the public internet or accessed directly by clients.

**Mandatory constraints:**
1. **No direct client-to-AI calls.** `apps/web` (browser or Next.js server actions/routes) MUST NEVER call `apps/ai-service` directly. All AI traffic MUST route through `apps/api`.
2. **NestJS `ai` module is the sole gateway.** The `apps/api` AI module is responsible for:
   - Authentication, RBAC, and tenant isolation
   - Rate limiting and usage/quota metering (via Redis)
   - Request validation, payload sanitization, and audit logging
   - Proxying approved requests over the private internal network to `apps/ai-service`
3. **Private network & service-to-service auth.** `apps/ai-service` binds only on internal network interfaces and requires an internal service authentication header/token issued by `apps/api`.
4. **Streaming support.** Server-Sent Events (SSE) or chunked streaming responses from FastAPI must be proxied cleanly through `apps/api` without bypassing auth or metering checks.

---

## 4. Database & Vector Guidelines

- All Prisma schema changes live in `packages/database/prisma/schema.prisma` (or modular Prisma schema files under `packages/database/prisma/`).
- Every model MUST explicitly declare `@@schema("<schema_name>")`.
- Enable `postgresqlExtensions` with `vector` (`pgvector`) for embedding columns inside the `ai` schema (e.g., `Unsupported("vector(1536)")`).
- Use UUIDs (`@id @default(uuid()) @db.Uuid`) for primary keys across all schemas to ensure globally unique, collision-free identifiers across bounded contexts.

---

## 5. Agent & Developer Checklist

Before submitting or finalizing any change, verify:
- [ ] Does every new Prisma model declare `@@schema(...)`?
- [ ] Are there **zero** Prisma `@relation` fields spanning two different schemas?
- [ ] Do NestJS modules only interact through exported facades or domain events?
- [ ] Is `apps/ai-service` only reachable through `apps/api` (never directly from `apps/web`)?
- [ ] Are secrets, DB URLs, Redis URLs, MinIO credentials, and internal AI tokens loaded from environment variables (never hardcoded)?
- [ ] Does every new or modified `apps/web` page use semantic design tokens (`docs/DESIGN_SYSTEM.md`), support Light/Dark/System themes without FOIT, pass WCAG 2.2 AA (`@axe-core/playwright`), and avoid horizontal overflow from `320px` to `2560px`?

---

## 6. Permanent UI/UX & Frontend Design System Rules (`apps/web`)

All frontend work MUST follow the Scientist Shield Design System documented in `docs/DESIGN_SYSTEM.md`:

1. **Design Identity & Tokens**:
   - Maintain the unified **Futuristic Liquid Glass & Bento SaaS** aesthetic across all public, authenticated, module-specific, and administrative routes.
   - Never hardcode ad-hoc surface/text hex colors in page components. Always use centralized semantic tokens (`bg-canvas`, `bg-secondary`, `bg-surface`, `text-ink-primary`, `text-ink-secondary`, `text-ink-muted`, `border-border-subtle`, `.ss-glass`, `.ss-bento-card`) defined in `apps/web/src/app/globals.css`, `apps/web/tailwind.config.mjs`, and `apps/web/src/lib/design-tokens.ts`.
   - Use module-scoped palettes via `MODULE_DESIGN_REGISTRY` (`fitness`: Emerald/Teal, `programming`: Violet/Purple, `ai`: Cyan/Electric Blue, `robotics`: Amber/Orange).
2. **Global Theme Engine (`Light`, `Dark`, `System`)**:
   - Preserve pre-hydration zero-flash initialization (`THEME_INIT_SCRIPT` in `apps/web/src/lib/theme-script.ts`) and `ThemeProvider` (`apps/web/src/components/theme-provider.tsx`). Every page must remain legible and accessible in both Light and Dark themes.
3. **Shared Shell & Reusable Primitives**:
   - Public routes use `PublicNavbar` and `PublicFooter`. Authenticated workspace routes wrap in `AppShell` (collapsible sidebar, mobile navigation drawer, `Ctrl/Cmd + K` `CommandPaletteProvider`, notifications, `ThemeToggle`, and user profile menu).
   - Reuse standardized UI primitives in `apps/web/src/components/ui/primitives.tsx` (`Button`, `GlassPanel`, `BentoGrid`, `Badge`, `InputField`, `SelectField`, `TextareaField`, `Breadcrumbs`, `SegmentedTabs`, `ProgressBar`, `DonutProgressChart`, `ActivityBarChart`, `EmptyState`, `NoticeBanner`, `ModalDialog`, `PaginationBar`).
   - Never fabricate fake testimonials, user counts, or fake production analytics; always render real API/user state or an honest `EmptyState`.
4. **Responsive, Accessibility (WCAG 2.2 AA) & Performance Standards**:
   - Zero unintended horizontal overflow across `320px`, `375px`, `390px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, and `2560px`.
   - Minimum `4.5:1` text contrast, `>= 24×24px` interactive touch targets (`SC 2.5.8`), matching visible/accessible button labels (`SC 2.5.3`), visible `:focus-visible` rings, keyboard operability, and `@media (prefers-reduced-motion: reduce)` compliance.
   - Disallow search engine indexing of authenticated/admin routes (`/dashboard/*`) via `apps/web/src/app/robots.ts`.
5. **New Module Extensibility & Verification**:
   - Register any new SaaS module in `MODULE_DESIGN_REGISTRY` (`apps/web/src/lib/design-tokens.ts`) so navigation, module cards, theme accents, and the `Ctrl/Cmd + K` command palette inherit it automatically.
   - Verify UI changes against `pnpm typecheck`, `pnpm build`, and `pnpm --filter @repo/web test:e2e` (Playwright + `@axe-core/playwright`).
