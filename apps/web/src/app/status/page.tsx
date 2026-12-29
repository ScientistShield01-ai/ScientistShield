import {
  BOUNDED_CONTEXTS,
  type BoundedContext,
  type ServiceHealthStatus,
  type SystemHealthStatus,
} from "@repo/contracts";
import { Activity, ArrowRight, Database, Server, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { RefreshStatusButton } from "@/components/refresh-status-button";
import { Badge, type BadgeTone, GlassPanel, NoticeBanner } from "@/components/ui/primitives";
import { fetchSystemHealth } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "System Health & Architecture Telemetry",
  description:
    "Live contract-validated telemetry across Scientist Shield's Modular Monolith NestJS gateway, PostgreSQL 17 + pgvector schemas, and internal FastAPI AI proxy.",
};

const BOUNDED_CONTEXT_METADATA: Record<
  BoundedContext,
  {
    title: string;
    description: string;
    badge: string;
    tone: BadgeTone;
    href?: string;
    cta?: string;
  }
> = {
  core: {
    title: "Core Identity & Tenancy",
    description: "Identity, multi-tenancy, JWT rotation, RBAC roles, billing, and module entitlements.",
    badge: "Schema: core",
    tone: "accent",
    href: "/login",
    cta: "Identity Gateway →",
  },
  fitness: {
    title: "Fitness Studio — Yoga & Calisthenics",
    description:
      "Hierarchical Yoga (Asana, Pranayama, Bandha, Mudra & Meditation) and peer Calisthenics progressions with bilingual Kindle + Speechify reader and 3-mode anatomy/chakra visualizer.",
    badge: "Schema: fitness",
    tone: "fitness",
    href: "/fitness",
    cta: "Open Fitness Studio →",
  },
  programming: {
    title: "Programming & Engineering",
    description:
      "Software engineering tracks, DSA & algorithm mastery, code submissions, and MinIO artifact keys.",
    badge: "Schema: programming",
    tone: "programming",
    href: "/dashboard/programming",
    cta: "Open Programming →",
  },
  ai: {
    title: "AI Gateway & Knowledge RAG",
    description:
      "1536-dim pgvector embeddings, MinIO corpus storage, and sole internal X-Internal-Token gateway to apps/ai-service.",
    badge: "Schema: ai • Internal Proxy",
    tone: "ai",
    href: "/dashboard/ai",
    cta: "Open AI Workspace →",
  },
  robotics: {
    title: "Robotics & Control Systems",
    description:
      "Hardware profile registries, firmware tracking, forward kinematics, and control simulations.",
    badge: "Schema: robotics",
    tone: "robotics",
    href: "/dashboard/robotics",
    cta: "Open Robotics →",
  },
};

function resolveSystemBanner(status: SystemHealthStatus | "offline"): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "ok":
      return { label: "All Systems Operational", tone: "success" };
    case "degraded":
      return { label: "Partially Degraded", tone: "warning" };
    case "down":
      return { label: "Service Disruption", tone: "danger" };
    case "offline":
      return { label: "API Gateway Offline", tone: "neutral" };
  }
}

function resolveServiceBadge(status: ServiceHealthStatus | "offline"): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "up":
      return { label: "UP", tone: "success" };
    case "degraded":
      return { label: "DEGRADED", tone: "warning" };
    case "unconfigured":
      return { label: "UNCONFIGURED", tone: "warning" };
    case "down":
      return { label: "DOWN", tone: "danger" };
    case "offline":
      return { label: "UNREACHABLE", tone: "neutral" };
  }
}

export default async function SystemStatusPage() {
  const health = await fetchSystemHealth();
  const payload = health.payload;
  const overallState: SystemHealthStatus | "offline" = payload ? payload.status : "offline";
  const banner = resolveSystemBanner(overallState);

  const apiComponent = resolveServiceBadge(health.reachable ? "up" : "offline");
  const dbComponent = resolveServiceBadge(payload ? payload.checks.database.status : "offline");
  const aiComponent = resolveServiceBadge(
    payload?.checks.aiService ? payload.checks.aiService.status : "offline",
  );
  const activeModules = new Set<BoundedContext>(payload?.modules ?? []);

  return (
    <div className="min-h-screen bg-canvas text-ink-primary ss-mesh-backdrop">
      <PublicNavbar />

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
        {/* Page Header */}
        <GlassPanel className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone="accent" icon={<Activity className="h-3 w-3" />}>
                Modular Monolith Telemetry
              </Badge>
              {payload && (
                <span className="font-mono text-xs text-ink-muted">
                  {payload.service} v{payload.version} ({payload.environment})
                </span>
              )}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
              Scientist Shield Platform Status
            </h1>
            <p className="mt-1 text-xs text-ink-secondary sm:text-sm">
              Live contract-validated telemetry from{" "}
              <code className="rounded-md border border-border-subtle bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-accent">
                /api/v1/health
              </code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={banner.tone} dot className="px-3.5 py-1.5 text-xs">
              {banner.label}
            </Badge>
            <RefreshStatusButton />
            <Link href="/dashboard" className="ss-btn-primary px-4 py-2 text-xs">
              <span>Workspace</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassPanel>

        {(!health.reachable || health.errorMessage) && (
          <div className="mt-6">
            <NoticeBanner tone="warning" title="API Gateway Connection Notice">
              Could not retrieve a healthy response from{" "}
              <code className="font-mono">/api/v1/health</code>
              {health.errorMessage ? ` (${health.errorMessage})` : ""}. Ensure Docker infrastructure
              and the NestJS API are running via <code className="font-mono">pnpm infra:up</code>{" "}
              and <code className="font-mono">pnpm dev</code>.
            </NoticeBanner>
          </div>
        )}

        {/* Core Runtime Cards */}
        <section aria-labelledby="runtime-heading" className="mt-8">
          <h2
            id="runtime-heading"
            className="text-xs font-bold uppercase tracking-wider text-ink-muted"
          >
            Core Runtime &amp; Infrastructure
          </h2>

          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <GlassPanel interactive>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-ink-primary">
                  <Server aria-hidden="true" className="h-4 w-4 text-accent" />
                  NestJS API Gateway
                </span>
                <Badge tone={apiComponent.tone}>{apiComponent.label}</Badge>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                Global <code className="font-mono text-ink-primary">/api/v1</code> prefix with Zod
                contract validation, RBAC guards &amp; strict module boundaries.
              </p>
              <dl className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-ink-muted">
                <div>
                  <dt className="inline">HTTP: </dt>
                  <dd className="inline font-mono font-semibold text-ink-primary">
                    {health.httpStatus ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="inline">Uptime: </dt>
                  <dd className="inline font-mono font-semibold text-ink-primary">
                    {payload ? `${payload.uptimeSeconds}s` : "—"}
                  </dd>
                </div>
              </dl>
            </GlassPanel>

            <GlassPanel interactive>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-ink-primary">
                  <Database aria-hidden="true" className="h-4 w-4 text-emerald-500" />
                  PostgreSQL 17 + pgvector
                </span>
                <Badge tone={dbComponent.tone}>{dbComponent.label}</Badge>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                {payload?.checks.database.message ??
                  "Schema-isolated Prisma multiSchema storage across 5 bounded contexts with zero cross-schema foreign keys."}
              </p>
              <dl className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-ink-muted">
                <div>
                  <dt className="inline">Latency: </dt>
                  <dd className="inline font-mono font-semibold text-ink-primary">
                    {payload?.checks.database.latencyMs !== undefined
                      ? `${payload.checks.database.latencyMs}ms`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="inline">Schemas: </dt>
                  <dd className="inline font-mono font-semibold text-ink-primary">5 isolated</dd>
                </div>
              </dl>
            </GlassPanel>

            <GlassPanel interactive>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-ink-primary">
                  <ShieldCheck aria-hidden="true" className="h-4 w-4 text-cyan-400" />
                  Internal AI Proxy
                </span>
                <Badge tone={aiComponent.tone}>{aiComponent.label}</Badge>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                {payload?.checks.aiService?.message ??
                  "Private FastAPI inference service authenticated via X-Internal-Token."}
              </p>
              <dl className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-ink-muted">
                <div>
                  <dt className="inline">Latency: </dt>
                  <dd className="inline font-mono font-semibold text-ink-primary">
                    {payload?.checks.aiService?.latencyMs !== undefined
                      ? `${payload.checks.aiService.latencyMs}ms`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="inline">Boundary: </dt>
                  <dd className="inline font-mono font-semibold text-ink-primary">Internal-Only</dd>
                </div>
              </dl>
            </GlassPanel>
          </div>
        </section>

        {/* Bounded Context Modules */}
        <section aria-labelledby="bounded-contexts-heading" className="mt-10">
          <div className="flex items-center justify-between">
            <h2
              id="bounded-contexts-heading"
              className="text-xs font-bold uppercase tracking-wider text-ink-muted"
            >
              Bounded-Context Modules ({BOUNDED_CONTEXTS.length})
            </h2>
            <span className="font-mono text-xs text-ink-muted">Contract: @repo/contracts</span>
          </div>

          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BOUNDED_CONTEXTS.map((contextKey) => {
              const meta = BOUNDED_CONTEXT_METADATA[contextKey];
              const isRegistered = activeModules.has(contextKey);

              return (
                <GlassPanel
                  key={contextKey}
                  as="article"
                  interactive
                  className="flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-ink-primary">
                        {meta.title}
                      </h3>
                      <Badge tone={isRegistered ? "success" : "neutral"} dot>
                        {isRegistered ? "Registered" : "Standby"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {meta.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3.5">
                    <Badge tone={meta.tone}>{meta.badge}</Badge>
                    {meta.href && (
                      <Link
                        href={meta.href}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        {meta.cta ?? "Explore →"}
                      </Link>
                    )}
                  </div>
                </GlassPanel>
              );
            })}
          </div>
        </section>
      </main>

      <PublicFooter apiOnline={health.reachable && payload?.status === "ok"} />
    </div>
  );
}
