import {
  BOUNDED_CONTEXTS,
  type BoundedContext,
  type ServiceHealthStatus,
  type SystemHealthStatus,
} from "@repo/contracts";
import Link from "next/link";
import { RefreshStatusButton } from "@/components/refresh-status-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { fetchSystemHealth } from "@/lib/api";

export const dynamic = "force-dynamic";

const BOUNDED_CONTEXT_METADATA: Record<
  BoundedContext,
  { title: string; description: string; badge: string; publicHref?: string; publicCta?: string }
> = {
  core: {
    title: "Core Platform",
    description: "Identity, multi-tenancy, authentication, RBAC, billing, and audit logs.",
    badge: "Schema: core",
  },
  fitness: {
    title: "Fitness Studio — Yoga & Calisthenics",
    description:
      "Glo-style Yoga (Asana, Pranayama, Bandha, Mudra & Meditation) and peer Calisthenics skill progressions with a bilingual (Hindi/English) Kindle + Speechify audio reader and 3-mode anatomy/chakra visualizer.",
    badge: "Schema: fitness",
    publicHref: "/fitness",
    publicCta: "Explore Fitness Studio →",
  },
  programming: {
    title: "Programming Domain",
    description: "Software engineering exercises, code submissions, and MinIO artifact keys.",
    badge: "Schema: programming",
  },
  ai: {
    title: "AI Gateway & RAG",
    description: "pgvector embeddings and sole internal X-Internal-Token gateway to ai-service.",
    badge: "Schema: ai • Internal Proxy",
  },
  robotics: {
    title: "Robotics Domain",
    description: "Hardware profiles, firmware registries, telemetry, and control simulations.",
    badge: "Schema: robotics",
  },
};

function systemBadgeStyles(status: SystemHealthStatus | "offline"): {
  label: string;
  classes: string;
  dot: string;
} {
  switch (status) {
    case "ok":
      return {
        label: "All Systems Operational",
        classes:
          "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-300",
        dot: "bg-emerald-500 dark:bg-emerald-400",
      };
    case "degraded":
      return {
        label: "Partially Degraded",
        classes:
          "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:border-amber-500/30 dark:text-amber-300",
        dot: "bg-amber-500 dark:bg-amber-400",
      };
    case "down":
      return {
        label: "Service Disruption",
        classes:
          "border-rose-600/30 bg-rose-500/10 text-rose-700 dark:border-rose-500/30 dark:text-rose-300",
        dot: "bg-rose-500 dark:bg-rose-400",
      };
    case "offline":
      return {
        label: "API Gateway Offline",
        classes:
          "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600/50 dark:bg-slate-800/70 dark:text-slate-300",
        dot: "bg-slate-500 dark:bg-slate-400",
      };
  }
}

function componentStatusStyles(status: ServiceHealthStatus | "offline"): {
  label: string;
  badge: string;
} {
  switch (status) {
    case "up":
      return {
        label: "UP",
        badge:
          "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-300",
      };
    case "degraded":
      return {
        label: "DEGRADED",
        badge:
          "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:border-amber-500/30 dark:text-amber-300",
      };
    case "unconfigured":
      return {
        label: "UNCONFIGURED",
        badge:
          "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:border-amber-500/30 dark:text-amber-300",
      };
    case "down":
      return {
        label: "DOWN",
        badge:
          "border-rose-600/30 bg-rose-500/10 text-rose-700 dark:border-rose-500/30 dark:text-rose-300",
      };
    case "offline":
      return {
        label: "UNREACHABLE",
        badge:
          "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600/50 dark:bg-slate-800 dark:text-slate-400",
      };
  }
}

export default async function SystemStatusPage() {
  const health = await fetchSystemHealth();
  const payload = health.payload;

  const overallState: SystemHealthStatus | "offline" = payload ? payload.status : "offline";
  const banner = systemBadgeStyles(overallState);

  const apiComponent = componentStatusStyles(health.reachable ? "up" : "offline");
  const dbComponent = componentStatusStyles(
    payload ? payload.checks.database.status : "offline",
  );
  const aiComponent = componentStatusStyles(
    payload?.checks.aiService ? payload.checks.aiService.status : "offline",
  );

  const activeModules = new Set<BoundedContext>(payload?.modules ?? []);

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      {/* Header */}
      <header className="flex flex-col gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md border border-sky-600/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:border-sky-500/30 dark:text-sky-300">
              Modular Monolith
            </span>
            {payload && (
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {payload.service} v{payload.version} ({payload.environment})
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            ScientistShield System Status
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live contract-validated telemetry from{" "}
            <code className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-sky-700 dark:border-transparent dark:bg-slate-900 dark:text-sky-300">
              {health.endpoint}
            </code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ThemeToggle />
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${banner.classes}`}
          >
            <span className={`h-2 w-2 rounded-full ${banner.dot}`} />
            {banner.label}
          </div>
          <RefreshStatusButton />
          <Link
            href="/fitness"
            className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/25 dark:text-amber-200"
          >
            Fitness Studio
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-sky-500/50 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:text-white"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-300"
          >
            Register
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:shadow-none dark:hover:bg-sky-400"
          >
            Dashboard
          </Link>
        </div>
      </header>

      {/* Error / Offline Diagnostic Callout */}
      {(!health.reachable || health.errorMessage) && (
        <section className="mt-6 rounded-xl border border-amber-500/35 bg-amber-50/90 p-5 dark:border-amber-500/30 dark:bg-amber-950/20">
          <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-300">
            API Gateway Connection Notice
          </h2>
          <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-200/80">
            Could not retrieve a healthy response from{" "}
            <code className="font-mono">{health.endpoint}</code>
            {health.errorMessage ? ` (${health.errorMessage})` : ""}. Ensure Docker infrastructure
            and the NestJS API are running:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            {`docker compose -f infrastructure/docker/docker-compose.yml up -d
pnpm db:push
pnpm dev`}
          </pre>
        </section>
      )}

      {/* Featured Fitness Studio Showcase Banner */}
      <section className="mt-8 rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50/90 via-white to-teal-50/70 p-6 shadow-md dark:border-amber-500/25 dark:from-stone-900/90 dark:via-slate-900/90 dark:to-teal-950/50 dark:shadow-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:border-amber-400/40 dark:text-amber-200">
                Featured Studio Experience
              </span>
              <span className="font-mono text-xs text-teal-700 dark:text-teal-300">
                हिन्दी + English • Kindle &amp; Speechify Audio Reader
              </span>
            </div>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Fitness Studio — Yoga &amp; Calisthenics
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Follow structured progressions from foundational primary poses to{" "}
              <span className="font-medium text-amber-800 dark:text-amber-200">
                Salamba Shirshasana (शीर्षासन)
              </span>{" "}
              and{" "}
              <span className="font-medium text-teal-800 dark:text-teal-200">
                Freestanding Handstands
              </span>
              —paired with a distraction-free YouTube studio player, live word-by-word bilingual
              audio reading, and an interactive 2D/3D muscle &amp; organ anatomy visualizer.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href="/fitness"
              className="rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-stone-950 shadow-sm transition hover:bg-amber-300"
            >
              Explore Public Fitness Page &rarr;
            </Link>
            <Link
              href="/dashboard/fitness"
              className="rounded-xl border border-teal-600/40 bg-teal-500/15 px-4 py-2.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-500/25 dark:border-teal-500/40 dark:text-teal-200"
            >
              Launch Member Studio
            </Link>
          </div>
        </div>
      </section>

      {/* Core Infrastructure Health Cards */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Core Runtime &amp; Infrastructure
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {/* NestJS API Card */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                NestJS API Gateway
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${apiComponent.badge}`}
              >
                {apiComponent.label}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Global <code className="font-mono text-slate-800 dark:text-slate-300">/api/v1</code>{" "}
              prefix with Zod contract validation &amp; strict module boundaries.
            </p>
            <dl className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
              <div>
                <dt className="inline">HTTP: </dt>
                <dd className="inline font-mono text-slate-900 dark:text-slate-200">
                  {health.httpStatus ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="inline">Uptime: </dt>
                <dd className="inline font-mono text-slate-900 dark:text-slate-200">
                  {payload ? `${payload.uptimeSeconds}s` : "—"}
                </dd>
              </div>
            </dl>
          </div>

          {/* PostgreSQL 17 + pgvector Card */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                PostgreSQL 17 + pgvector
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${dbComponent.badge}`}
              >
                {dbComponent.label}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              {payload?.checks.database.message ??
                "Schema-isolated Prisma storage across 5 bounded contexts with zero cross-schema FKs."}
            </p>
            <dl className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
              <div>
                <dt className="inline">Latency: </dt>
                <dd className="inline font-mono text-slate-900 dark:text-slate-200">
                  {payload?.checks.database.latencyMs !== undefined
                    ? `${payload.checks.database.latencyMs}ms`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="inline">Schemas: </dt>
                <dd className="inline font-mono text-slate-900 dark:text-slate-200">5 isolated</dd>
              </div>
            </dl>
          </div>

          {/* Internal FastAPI AI Service Proxy Card */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Internal AI Proxy
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${aiComponent.badge}`}
              >
                {aiComponent.label}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              {payload?.checks.aiService?.message ??
                "Private FastAPI inference service authenticated via X-Internal-Token."}
            </p>
            <dl className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
              <div>
                <dt className="inline">Latency: </dt>
                <dd className="inline font-mono text-slate-900 dark:text-slate-200">
                  {payload?.checks.aiService?.latencyMs !== undefined
                    ? `${payload.checks.aiService.latencyMs}ms`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="inline">Boundary: </dt>
                <dd className="inline font-mono text-slate-900 dark:text-slate-200">
                  Internal-Only
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Bounded Context Modules */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Bounded-Context Modules ({BOUNDED_CONTEXTS.length})
          </h2>
          <span className="text-xs text-slate-500">
            Contract: <code className="font-mono">@repo/contracts</code>
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BOUNDED_CONTEXTS.map((contextKey) => {
            const meta = BOUNDED_CONTEXT_METADATA[contextKey];
            const isRegistered = activeModules.has(contextKey);

            return (
              <div
                key={contextKey}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 dark:shadow-none"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {meta.title}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        isRegistered
                          ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-300"
                          : "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {isRegistered ? "Registered" : "Standby"}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {meta.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 dark:border-slate-800/70">
                  <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                    {meta.badge}
                  </span>
                  {meta.publicHref ? (
                    <Link
                      href={meta.publicHref}
                      className="text-[11px] font-semibold text-amber-700 transition hover:text-amber-600 dark:text-amber-300 dark:hover:text-amber-200"
                    >
                      {meta.publicCta ?? "Explore →"}
                    </Link>
                  ) : (
                    <span className="text-[11px] text-slate-500">Facade Export</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer Metadata */}
      <footer className="mt-12 flex flex-col justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800/80">
        <span>
          Checked at:{" "}
          <code className="font-mono text-slate-700 dark:text-slate-400">
            {payload?.timestamp ?? health.checkedAt}
          </code>
        </span>
        <span>Zero direct client-to-AI or cross-schema foreign keys (AGENTS.md compliant)</span>
      </footer>
    </main>
  );
}
