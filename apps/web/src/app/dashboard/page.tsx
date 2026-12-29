"use client";

import {
  SAAS_MODULES,
  type CurrentUserProfile,
  type ModuleEntitlementSummary,
  type SaasModuleKey,
} from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  logoutWithApi,
  readStoredSession,
  refreshWithApi,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";

const DOMAIN_MODULE_CATALOG: Record<
  SaasModuleKey,
  {
    title: string;
    subtitle: string;
    description: string;
    schemaBadge: string;
    capabilities: string[];
    workspaceHref?: string;
    workspaceCta?: string;
  }
> = {
  fitness: {
    title: "Fitness Studio — Yoga & Calisthenics",
    subtitle: "Hierarchical Yoga Branches, Peer Calisthenics, Bilingual Reader & 3-Mode Anatomy",
    description:
      "Master structured Yoga branches (Asana Beginner/Intermediate/Advanced, Pranayama, Bandha, Mudra & Meditation) and peer Calisthenics skills with live Hindi/English audio-highlighted reading and anatomical visualization.",
    schemaBadge: "Schema: fitness",
    capabilities: [
      "Hatha Yoga & Calisthenics skill trees",
      "Hindi/English Kindle + Speechify reader",
      "2D/3D muscle & organ visualizer",
    ],
    workspaceHref: "/dashboard/fitness",
    workspaceCta: "Open Fitness Studio",
  },
  programming: {
    title: "Programming & Sandboxes",
    subtitle: "Code Exercises & Artifact Storage",
    description:
      "Execute software engineering labs, manage MinIO-backed code submissions, and follow structured computational learning tracks.",
    schemaBadge: "Schema: programming",
    capabilities: ["Polyglot code submissions", "MinIO source artifacts", "Automated evaluation"],
  },
  ai: {
    title: "AI Research & RAG",
    subtitle: "pgvector Knowledge & Internal FastAPI Proxy",
    description:
      "Query pgvector embeddings and orchestrate private FastAPI inference workflows strictly proxied through the NestJS AI gateway.",
    schemaBadge: "Schema: ai • Internal Proxy",
    capabilities: ["1536-dim pgvector semantic search", "MinIO document ingestion", "Grounded RAG chat"],
    workspaceHref: "/dashboard/ai",
    workspaceCta: "Open AI Workspace",
  },
  robotics: {
    title: "Robotics & Control",
    subtitle: "Hardware Profiles, Firmware & Simulation",
    description:
      "Manage robot hardware registries, firmware versions, telemetry streams, and deterministic control workflow simulations.",
    schemaBadge: "Schema: robotics",
    capabilities: ["Hardware profile registry", "Firmware version tracking", "Control loops"],
  },
};

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<CurrentUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [rotationNotice, setRotationNotice] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    setErrorMessage(null);
    try {
      const resolved = await resolveAuthenticatedSession();
      if (!resolved) {
        router.replace("/login");
        return;
      }
      setProfile(resolved.profile);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to verify session against /api/v1/auth/me.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  async function handleRotateTokens(): Promise<void> {
    const stored = readStoredSession();
    if (!stored?.refreshToken) {
      router.replace("/login");
      return;
    }

    setIsRotating(true);
    setRotationNotice(null);
    try {
      const rotated = await refreshWithApi(stored.refreshToken);
      setProfile(rotated.user);
      setRotationNotice(
        `Session token pair rotated at ${new Date().toLocaleTimeString()} (previous refresh token revoked).`,
      );
    } catch {
      router.replace("/login");
    } finally {
      setIsRotating(false);
    }
  }

  async function handleLogout(): Promise<void> {
    setIsLoggingOut(true);
    try {
      await logoutWithApi();
    } finally {
      router.replace("/login");
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-6">
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:shadow-none">
          Verifying session &amp; module entitlements via{" "}
          <code className="font-mono text-sky-700 dark:text-sky-300">/api/v1/auth/me</code>...
        </div>
      </main>
    );
  }

  if (errorMessage || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
        <div className="rounded-2xl border border-rose-500/35 bg-rose-50/90 p-6 shadow-md dark:border-rose-500/30 dark:bg-rose-950/30 dark:shadow-none">
          <h1 className="text-lg font-semibold text-rose-900 dark:text-rose-200">
            Session Verification Error
          </h1>
          <p className="mt-2 text-xs text-rose-800/90 dark:text-rose-200/80">
            {errorMessage ?? "No active authenticated profile available."}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadSession();
              }}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Retry
            </button>
            <Link
              href="/login"
              className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Return to Sign In
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </main>
    );
  }

  const entitlementMap = new Map<SaasModuleKey, ModuleEntitlementSummary>(
    profile.entitlements.map((item) => [item.moduleKey, item]),
  );

  const unlockedCount = profile.entitledModules.length;
  const lockedCount = SAAS_MODULES.length - unlockedCount;
  const initials = profile.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* App Shell Top Navigation */}
      <header className="border-b border-slate-200/90 bg-white/85 backdrop-blur dark:border-slate-800/90 dark:bg-slate-900/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-lg border border-sky-600/30 bg-sky-500/10 px-2.5 py-1 text-xs font-bold tracking-wide text-sky-700 dark:border-sky-500/30 dark:text-sky-300">
              ScientistShield
            </span>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs dark:border-slate-800 dark:bg-slate-950/80">
              <span className="text-slate-500 dark:text-slate-400">Tenant:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {profile.tenant.name}
              </span>
              <span className="font-mono text-[11px] text-slate-500">({profile.tenant.slug})</span>
            </div>
            {profile.subscription && (
              <span className="rounded-full border border-indigo-600/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:text-indigo-300">
                {profile.subscription.plan} • {profile.subscription.status}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-slate-400 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:shadow-none dark:hover:border-slate-700 dark:hover:text-white"
            >
              System Health
            </Link>
            <button
              type="button"
              onClick={handleRotateTokens}
              disabled={isRotating}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-sky-700 shadow-sm transition hover:border-sky-500/50 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:shadow-none dark:hover:bg-slate-800"
            >
              {isRotating ? "Rotating..." : "Rotate Session"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 disabled:opacity-50 dark:border-rose-500/30 dark:text-rose-300"
            >
              {isLoggingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {rotationNotice && (
          <div className="mb-6 rounded-xl border border-emerald-500/35 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-200">
            {rotationNotice}
          </div>
        )}

        {/* Logged-in User Profile & RBAC Identity Card */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-sky-600/30 bg-sky-500/10 text-lg font-bold text-sky-700 dark:border-sky-500/30 dark:text-sky-300">
                {initials || "SS"}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {profile.displayName}
                  </h1>
                  <span className="rounded-md border border-sky-600/40 bg-sky-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-700 dark:border-sky-500/40 dark:text-sky-300">
                    {profile.role}
                  </span>
                  <span className="rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-300">
                    {profile.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{profile.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="text-[11px] uppercase tracking-wider text-slate-500">
                  Unlocked Modules
                </div>
                <div className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-300">
                  {unlockedCount}{" "}
                  <span className="text-xs font-normal text-slate-500">/ {SAAS_MODULES.length}</span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="text-[11px] uppercase tracking-wider text-slate-500">
                  Locked Modules
                </div>
                <div className="mt-1 text-xl font-bold text-amber-700 dark:text-amber-300">
                  {lockedCount}
                </div>
              </div>
              <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3 sm:col-span-1 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="text-[11px] uppercase tracking-wider text-slate-500">
                  RBAC Roles
                </div>
                <div className="mt-1 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {profile.roles.join(", ")}
                </div>
              </div>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 border-t border-slate-200 pt-4 text-xs text-slate-600 sm:grid-cols-3 dark:border-slate-800/80 dark:text-slate-400">
            <div>
              <dt className="text-slate-500">User ID (core.User)</dt>
              <dd className="mt-0.5 truncate font-mono text-slate-800 dark:text-slate-300">
                {profile.id}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Tenant ID (core.Tenant)</dt>
              <dd className="mt-0.5 truncate font-mono text-slate-800 dark:text-slate-300">
                {profile.tenant.id}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Boundary Contract</dt>
              <dd className="mt-0.5 font-mono text-sky-700 dark:text-sky-300">
                CoreFacade + ModuleEntitlementGuard
              </dd>
            </div>
          </dl>
        </section>

        {/* SaaS Domain Modules Entitlement Grid */}
        <section className="mt-10">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                SaaS Bounded-Context Modules
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Access is resolved from{" "}
                <code className="font-mono text-slate-800 dark:text-slate-300">
                  core.ModuleEntitlement
                </code>{" "}
                and enforced across domain controllers via{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  @RequireModule(...)
                </code>{" "}
                without cross-schema foreign keys.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500">
              {unlockedCount} Active • {lockedCount} Locked
            </span>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {SAAS_MODULES.map((moduleKey) => {
              const catalog = DOMAIN_MODULE_CATALOG[moduleKey];
              const entitlement = entitlementMap.get(moduleKey) ?? {
                moduleKey,
                enabled: false,
                source: "NONE" as const,
                scope: "DEFAULT" as const,
                expiresAt: null,
              };
              const isUnlocked = entitlement.enabled;

              return (
                <article
                  key={moduleKey}
                  data-module={moduleKey}
                  data-entitled={isUnlocked ? "true" : "false"}
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                    isUnlocked
                      ? "border-emerald-500/35 bg-white shadow-md shadow-emerald-900/5 dark:border-emerald-500/30 dark:bg-slate-900/70 dark:shadow-lg dark:shadow-emerald-950/10"
                      : "border-slate-200 bg-slate-50/80 opacity-90 dark:border-slate-800 dark:bg-slate-900/30 dark:opacity-85"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                          {catalog.schemaBadge}
                        </span>
                        <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                          {catalog.title}
                        </h3>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          {catalog.subtitle}
                        </p>
                      </div>

                      {isUnlocked ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-600/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-300">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            className="h-3.5 w-3.5"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.414 0l-3.25-3.25a1 1 0 111.414-1.42L8.75 11.83l6.543-6.54a1 1 0 011.411 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Unlocked
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-600/35 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/40 dark:text-amber-300">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            className="h-3.5 w-3.5"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 2a4 4 0 00-4 4v2H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-1V6a4 4 0 00-4-4zm2 6V6a2 2 0 10-4 0v2h4z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Locked
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {catalog.description}
                    </p>

                    <ul className="mt-4 flex flex-wrap gap-2">
                      {catalog.capabilities.map((capability) => (
                        <li
                          key={capability}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300"
                        >
                          {capability}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {isUnlocked ? (
                        <span>
                          Source:{" "}
                          <strong className="text-emerald-700 dark:text-emerald-300">
                            {entitlement.source}
                          </strong>{" "}
                          ({entitlement.scope})
                        </span>
                      ) : (
                        <span className="text-amber-800 dark:text-amber-300/90">
                          Guard: @RequireModule(&apos;{moduleKey}&apos;) &rarr; 403 Locked
                        </span>
                      )}
                    </div>

                    {isUnlocked ? (
                      catalog.workspaceHref ? (
                        <Link
                          href={catalog.workspaceHref}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:shadow-none dark:hover:bg-sky-400"
                        >
                          {catalog.workspaceCta ?? "Open Workspace"}
                          <span aria-hidden="true">&rarr;</span>
                        </Link>
                      ) : (
                        <span className="rounded-lg border border-emerald-600/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-200">
                          Domain Active
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
                        Upgrade or Admin Grant Required
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
