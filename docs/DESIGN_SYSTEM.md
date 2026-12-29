# Scientist Shield — Centralized Design System & UI Engineering Guide

This document defines the permanent visual identity, semantic design tokens, reusable UI primitives, theme engine, responsive standards, WCAG 2.2 AA accessibility rules, performance standards, and new-module scalability guidelines for **Scientist Shield**.

All frontend contributions in `apps/web` MUST adhere to this specification alongside the Modular Monolith architectural boundaries in [AGENTS.md](../AGENTS.md).

---

## 1. Design Philosophy

Scientist Shield embodies a **Premium Futuristic Scientific SaaS** identity:

- **Adaptive Liquid Glassmorphism**: Layered translucent panels (`.ss-glass`, `.ss-glass-elevated`, `.ss-bento-card`) with subtle specular borders and controlled backdrop blur (`16px–20px`), avoiding excessive neon clutter or GPU-heavy animation loops.
- **Responsive Bento Grid Architecture**: Data-dense workspaces, telemetry strips, and learning flows are organized into modular 12-column Bento grids that collapse cleanly down to `320px`.
- **High-Discipline Minimalism**: Inspired by Apple's visual refinement, Linear's focused keyboard workflows, Vercel's crisp developer hierarchy, Stripe's SaaS clarity, and Raycast's `Ctrl/Cmd + K` command palette.
- **Zero Fabricated Metrics**: Every dashboard ring, streak counter, activity chart, and corpus metric renders real API/user state or an honest actionable `EmptyState`.

---

## 2. Semantic Design Tokens

Centralized tokens live in:
- CSS Custom Properties & Glass Utilities: `apps/web/src/app/globals.css`
- Tailwind Semantic Theme Mapping: `apps/web/tailwind.config.mjs`
- TypeScript Token & Module Registry: `apps/web/src/lib/design-tokens.ts`

### Core Surface & Text Palette

| Semantic Token | CSS Variable | Tailwind Class | Dark Mode | Light Mode |
| --- | --- | --- | --- | --- |
| Primary Canvas | `--bg-canvas` | `bg-canvas` | `#030B18` | `#F5F7FB` |
| Secondary Canvas | `--bg-secondary` | `bg-secondary` | `#071426` | `#EEF2F7` |
| Card Surface | `--bg-surface` | `bg-surface` | `#0D2035` | `#FFFFFF` |
| Elevated Surface | `--bg-surface-elevated` | `bg-surface-elevated` | `#122A46` | `#FFFFFF` |
| Primary Accent | `--accent-primary` | `text-accent` / `bg-accent` | `#00D9FF` | `#1D4ED8` |
| Secondary Accent | `--accent-secondary` | `text-accent-secondary` | `#2563EB` | `#0E7490` |
| Primary Text | `--text-primary` | `text-ink-primary` | `#F8FAFC` | `#0F172A` |
| Secondary Text | `--text-secondary` | `text-ink-secondary` | `#C4D2E3` | `#334155` |
| Muted Text | `--text-muted` | `text-ink-muted` | `#9FB0C7` | `#475569` |

### Domain Module Accent System

Each bounded-context SaaS module owns a distinct semantic palette registered in `MODULE_DESIGN_REGISTRY` (`apps/web/src/lib/design-tokens.ts`):

1. **Fitness (`fitness`)**: Emerald & Teal (`#10B981` / `#047857`)
2. **Programming (`programming`)**: Violet & Purple (`#A855F7` / `#6D28D9`)
3. **Artificial Intelligence (`ai`)**: Cyan & Electric Blue (`#00D9FF` / `#0369A1`)
4. **Robotics (`robotics`)**: Amber & Orange (`#F59E0B` / `#B45309`)

Never hardcode ad-hoc hex backgrounds on new pages; always consume semantic Tailwind classes (`bg-canvas`, `bg-surface`, `text-ink-primary`, `text-ink-secondary`, `border-border-subtle`) or `MODULE_DESIGN_REGISTRY[moduleKey]`.

---

## 3. Global Theme Management (`Light`, `Dark`, `System`)

- **Pre-Hydration Zero-Flash Script**: `THEME_INIT_SCRIPT` (`apps/web/src/lib/theme-script.ts`) executes synchronously inside `<head>` before first body paint, reading `localStorage["scientistshield-theme"]` and OS `prefers-color-scheme` to apply `.dark`, `data-theme-preference`, `data-resolved-theme`, and `color-scheme`.
- **Context & Cross-Tab Sync**: `ThemeProvider` (`apps/web/src/components/theme-provider.tsx`) listens to OS `matchMedia("(prefers-color-scheme: dark)")` and `window` `storage` events.
- **Accessible Switcher**: `ThemeToggle` (`apps/web/src/components/theme-toggle.tsx`) implements an accessible WAI-ARIA `role="radiogroup"` with roving `tabIndex` and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation in both `compact` and full labeled variants.

---

## 4. Reusable Component Library

Shared primitives live under `apps/web/src/components/ui/` and `apps/web/src/components/layout/`:

- **Primitives (`ui/primitives.tsx`)**:
  - `Button` (`primary`, `secondary`, `outline`, `ghost`, `danger`; sizes `sm`, `md`, `lg`; `loading` spinner)
  - `GlassPanel` & `BentoGrid` (`elevated`, `interactive`)
  - `Badge` (semantic & module tones with optional non-color dot/icon indicators)
  - `InputField`, `SelectField`, `TextareaField` (automatic `<label>`, `aria-invalid`, `aria-describedby`, and `role="alert"` validation errors)
  - `Breadcrumbs` & `SegmentedTabs` (`role="tablist"` / `role="tab"`)
  - `ProgressBar`, `DonutProgressChart`, `ActivityBarChart`
  - `Skeleton`, `EmptyState`, `NoticeBanner`, `ModalDialog`, `PaginationBar`
- **Module Cards & Artwork (`ui/module-card.tsx`, `ui/brand-illustrations.tsx`)**:
  - `ScientistShieldLogo`, `HeroHolographicShield`, `ModuleArtwork`, `LandingModuleCard`, `DashboardModuleCard`
- **Navigation & Workspace Shell (`layout/`)**:
  - `PublicNavbar` & `PublicFooter` — Responsive public chrome with accessible `Modules` dropdown, mobile drawer, `Ctrl+K` trigger, and auth-aware CTAs.
  - `AppShell` — Persistent authenticated shell with collapsible desktop sidebar, mobile slide-over drawer, expandable module sub-navigation, universal search bar, notifications popover, `ThemeToggle`, and user profile menu.
  - `CommandPaletteProvider` — Global `Ctrl/Cmd + K` navigation and theme-switching command palette.

---

## 5. Responsive, Accessibility & Performance Standards

1. **Viewport Coverage**: Every page must render without unintended horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`) across `320px`, `375px`, `390px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, and `2560px`.
2. **WCAG 2.2 AA Compliance**:
   - Minimum `4.5:1` contrast for body/label text and `3:1` for large text & UI controls in **both** Light and Dark themes.
   - Minimum `24×24px` interactive target size (`SC 2.5.8`) across all icon buttons, password toggles, and action controls.
   - Accessible names (`aria-label`) on controls with visible text MUST include the visible text (`SC 2.5.3 Label in Name`), or omit `aria-label` in favor of visible text.
   - Skip-to-content link (`#main-content`), visible `:focus-visible` outlines, and `Escape`-dismissible dialogs/menus.
   - Strictly honor `@media (prefers-reduced-motion: reduce)`.
3. **Performance & Boundaries**:
   - All client-side API calls route through same-origin `/api/v1/*` Next.js rewrites (`getApiBaseUrl()` in `apps/web/src/lib/api.ts`), never directly to `apps/ai-service`.
   - Authenticated routes (`/dashboard/*`) are disallowed from search indexing via `apps/web/src/app/robots.ts`.

---

## 6. Adding a New SaaS Module (Future Scalability Guide)

To introduce a new bounded-context module (e.g., `biotech`) without redesigning the frontend:

1. **Contract & Schema**: Add the module key to `SAAS_MODULES` in `packages/contracts/src/auth.ts` and declare its isolated PostgreSQL schema in `packages/database/prisma/schema.prisma` (zero cross-schema foreign keys).
2. **Design Token Registration**: Add a `ModuleVisualTheme` entry in `MODULE_DESIGN_REGISTRY` (`apps/web/src/lib/design-tokens.ts`) and `--mod-<key>-rgb` CSS variables in `apps/web/src/app/globals.css`.
3. **Automatic Inheritance**: The Landing Page module grid, `PublicNavbar` Modules dropdown, `AppShell` expandable sidebar tree, `Ctrl/Cmd + K` Command Palette, Dashboard entitlement grid, Admin RBAC matrix, and Account Settings entitlement cards will automatically render the new module.
4. **Workspace Route**: Create `apps/web/src/app/dashboard/<module>/page.tsx` wrapped in `<AppShell>`, enforce entitlement state cleanly, and add an automated Playwright + `@axe-core/playwright` regression test in `apps/web/e2e/`.
