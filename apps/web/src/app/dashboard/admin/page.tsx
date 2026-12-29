"use client";

import {
  formatFitnessHierarchyBreadcrumb,
  SAAS_MODULES,
  type FitnessLessonCard,
  type FitnessOverviewResponse,
  type HealthCheckPayload,
  type KnowledgeDocumentSummary,
} from "@repo/contracts";
import {
  Activity,
  BookOpen,
  Database,
  FileText,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminContentStudio } from "@/components/fitness/admin-content-studio";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Badge,
  Button,
  GlassPanel,
  PaginationBar,
  SegmentedTabs,
  Skeleton,
} from "@/components/ui/primitives";
import { fetchKnowledgeDocuments } from "@/lib/ai-api";
import { fetchSystemHealth } from "@/lib/api";
import { MODULE_DESIGN_REGISTRY } from "@/lib/design-tokens";
import { fetchFitnessLessons, fetchFitnessOverview } from "@/lib/fitness-api";
import { useWorkspaceSession } from "@/lib/use-workspace-session";

type AdminSectionTab = "overview" | "catalog" | "studio" | "rbac" | "system";

const PAGE_SIZE = 8;

export default function AdminPanelPage() {
  const { profile, setProfile, loading, error, reloadSession } = useWorkspaceSession();

  const [activeTab, setActiveTab] = useState<AdminSectionTab>("overview");
  const [fitnessOverview, setFitnessOverview] = useState<FitnessOverviewResponse | null>(null);
  const [lessons, setLessons] = useState<FitnessLessonCard[]>([]);
  const [documents, setDocuments] = useState<KnowledgeDocumentSummary[]>([]);
  const [healthPayload, setHealthPayload] = useState<HealthCheckPayload | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Catalog table filter & pagination
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogPage, setCatalogPage] = useState(1);

  const isAdminOrOwner = useMemo(() => {
    if (!profile) return false;
    return (
      profile.role === "OWNER" ||
      profile.role === "ADMIN" ||
      profile.roles.includes("OWNER") ||
      profile.roles.includes("ADMIN")
    );
  }, [profile]);

  const loadAdminData = useCallback(async () => {
    if (!profile || !isAdminOrOwner) return;
    setSyncing(true);
    try {
      const [healthRes, fitOverview, fitLessons, aiDocs] = await Promise.all([
        fetchSystemHealth(),
        profile.entitledModules.includes("fitness")
          ? fetchFitnessOverview().catch(() => null)
          : Promise.resolve(null),
        profile.entitledModules.includes("fitness")
          ? fetchFitnessLessons().catch(() => ({ lessons: [] }))
          : Promise.resolve({ lessons: [] }),
        profile.entitledModules.includes("ai")
          ? fetchKnowledgeDocuments().catch(() => ({ documents: [] }))
          : Promise.resolve({ documents: [] }),
      ]);

      setHealthPayload(healthRes.payload ?? null);
      setFitnessOverview(fitOverview);
      setLessons(fitLessons.lessons);
      setDocuments(aiDocs.documents);
    } finally {
      setSyncing(false);
    }
  }, [isAdminOrOwner, profile]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const filteredLessons = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter((item) =>
      `${item.titleEn} ${item.practiceGroup} ${item.discipline} ${item.yogaSubModule ?? ""} ${item.youtubeVideoId}`
        .toLowerCase()
        .includes(q),
    );
  }, [catalogSearch, lessons]);

  const totalPages = Math.max(1, Math.ceil(filteredLessons.length / PAGE_SIZE));
  const paginatedLessons = useMemo(() => {
    const safePage = Math.min(catalogPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLessons.slice(start, start + PAGE_SIZE);
  }, [catalogPage, filteredLessons, totalPages]);

  useEffect(() => {
    setCatalogPage(1);
  }, [catalogSearch]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <GlassPanel elevated>
          <h1 className="font-display text-lg font-bold text-ink-primary">Admin Console Error</h1>
          <p className="mt-2 text-xs text-ink-secondary">{error ?? "Session unavailable."}</p>
          <div className="mt-5 flex items-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => void reloadSession()}>
              Retry
            </Button>
            <Link href="/login" className="ss-btn-primary px-4 py-2 text-xs">
              Sign In
            </Link>
            <ThemeToggle compact />
          </div>
        </GlassPanel>
      </main>
    );
  }

  return (
    <AppShell
      profile={profile}
      onProfileRefreshed={setProfile}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Admin Panel" },
      ]}
    >
      {/* Strict RBAC Boundary Check (`@Roles('OWNER', 'ADMIN')`) */}
      {!isAdminOrOwner ? (
        <section data-testid="admin-rbac-denied" className="mx-auto my-8 max-w-2xl">
          <GlassPanel elevated className="p-7 sm:p-8">
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-500">
                <ShieldAlert aria-hidden="true" className="h-6 w-6" />
              </span>
              <div>
                <Badge tone="danger">HTTP 403 • RBAC Role Boundary</Badge>
                <h1 className="mt-1.5 font-display text-xl font-extrabold text-ink-primary">
                  Administrator Privileges Required
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
              Your account (<code className="font-mono">{profile.email}</code>) holds the{" "}
              <strong className="text-ink-primary">{profile.role}</strong> role. Administrative
              curriculum mutations, module governance, and content studios require{" "}
              <code className="font-mono text-accent">OWNER</code> or{" "}
              <code className="font-mono text-accent">ADMIN</code> RBAC permissions enforced by{" "}
              <code className="font-mono">RolesGuard</code>.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard" className="ss-btn-primary px-5 py-2.5 text-xs">
                Return to Workspace Dashboard
              </Link>
              <Link href="/dashboard/settings" className="ss-btn-secondary px-5 py-2.5 text-xs">
                View My Role &amp; Entitlements
              </Link>
            </div>
          </GlassPanel>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Admin Header */}
          <GlassPanel className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent" icon={<ShieldCheck className="h-3 w-3" />}>
                  RBAC: {profile.role} • {profile.tenant.name}
                </Badge>
                <Badge tone={healthPayload?.status === "ok" ? "success" : "neutral"} dot>
                  {healthPayload?.status === "ok" ? "API & DB Healthy" : "Telemetry Ready"}
                </Badge>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-primary">
                Scientist Shield Administration &amp; Content Studio
              </h1>
              <p className="mt-1 text-xs text-ink-secondary">
                Manage curriculum programs, bilingual lessons, exercise metadata, media assets,
                tenant RBAC entitlements, and system health.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={syncing}
                onClick={() => void loadAdminData()}
                leftIcon={
                  <RefreshCw
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                  />
                }
              >
                {syncing ? "Syncing..." : "Sync Console"}
              </Button>
            </div>
          </GlassPanel>

          {/* Admin Section Tabs */}
          <SegmentedTabs<AdminSectionTab>
            label="Administration sections"
            activeKey={activeTab}
            onChange={setActiveTab}
            tabs={[
              { key: "overview", label: "Analytics & Overview" },
              { key: "catalog", label: "Lessons & Media Table", badge: lessons.length },
              { key: "studio", label: "Content & Chapter Editor" },
              { key: "rbac", label: "Roles & Modules", badge: SAAS_MODULES.length },
              { key: "system", label: "AI Corpus & System" },
            ]}
          />

          {/* 1. ANALYTICS & OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <GlassPanel>
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>Guided Programs</span>
                    <BookOpen aria-hidden="true" className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-extrabold text-ink-primary">
                    {fitnessOverview?.paths.length ?? 0}
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Yoga branches &amp; Calisthenics skill tree
                  </p>
                </GlassPanel>

                <GlassPanel>
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>Published Exercises &amp; Classes</span>
                    <Activity aria-hidden="true" className="h-4 w-4 text-accent" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-extrabold text-ink-primary">
                    {lessons.length}
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Bilingual EN/HI + YouTube &amp; Anatomy metadata
                  </p>
                </GlassPanel>

                <GlassPanel>
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>AI Knowledge Documents</span>
                    <FileText aria-hidden="true" className="h-4 w-4 text-cyan-400" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-extrabold text-ink-primary">
                    {documents.length}
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {documents.reduce((acc, d) => acc + d.chunkCount, 0)} indexed pgvector chunks
                  </p>
                </GlassPanel>

                <GlassPanel>
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>Entitled Domain Schemas</span>
                    <Database aria-hidden="true" className="h-4 w-4 text-violet-500" />
                  </div>
                  <div className="mt-2 font-display text-2xl font-extrabold text-ink-primary">
                    {profile.entitledModules.length} / {SAAS_MODULES.length}
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Plan: {profile.subscription?.plan ?? "ENTERPRISE"} • {profile.role}
                  </p>
                </GlassPanel>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <GlassPanel>
                  <h2 className="font-display text-base font-bold text-ink-primary">
                    Quick Administrative Workflows
                  </h2>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Jump directly to content creation, media &amp; chapter editing, or RBAC
                    inspection.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("studio")}
                      className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-left transition hover:border-emerald-400"
                    >
                      <div className="text-xs font-bold text-ink-primary">
                        Create / Edit Lesson &amp; Chapters
                      </div>
                      <div className="mt-1 text-[11px] text-ink-secondary">
                        Author bilingual Kindle chapters, YouTube IDs &amp; muscles
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("catalog")}
                      className="rounded-2xl border border-sky-500/35 bg-sky-500/10 p-4 text-left transition hover:border-cyan-400 dark:border-cyan-400/35 dark:bg-cyan-400/10"
                    >
                      <div className="text-xs font-bold text-ink-primary">
                        Inspect Exercise &amp; Media Table
                      </div>
                      <div className="mt-1 text-[11px] text-ink-secondary">
                        Search, filter &amp; paginate all {lessons.length} classes
                      </div>
                    </button>
                  </div>
                </GlassPanel>

                <GlassPanel>
                  <h2 className="font-display text-base font-bold text-ink-primary">
                    Runtime Telemetry Snapshot
                  </h2>
                  <dl className="mt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                      <dt className="text-ink-secondary">API Service</dt>
                      <dd className="font-mono font-semibold text-ink-primary">
                        {healthPayload
                          ? `${healthPayload.service} v${healthPayload.version}`
                          : "Online"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                      <dt className="text-ink-secondary">PostgreSQL 17 + pgvector</dt>
                      <dd className="font-mono font-semibold text-emerald-600 dark:text-emerald-300">
                        {healthPayload?.checks.database.status.toUpperCase() ?? "UP"}{" "}
                        {healthPayload?.checks.database.latencyMs !== undefined
                          ? `(${healthPayload.checks.database.latencyMs}ms)`
                          : ""}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-ink-secondary">Internal FastAPI Proxy</dt>
                      <dd className="font-mono font-semibold text-accent">
                        {healthPayload?.checks.aiService?.status.toUpperCase() ?? "UP"}{" "}
                        {healthPayload?.checks.aiService?.latencyMs !== undefined
                          ? `(${healthPayload.checks.aiService.latencyMs}ms)`
                          : ""}
                      </dd>
                    </div>
                  </dl>
                </GlassPanel>
              </div>
            </div>
          )}

          {/* 2. LESSONS, EXERCISES & MEDIA DATA TABLE */}
          {activeTab === "catalog" && (
            <GlassPanel className="space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-base font-bold text-ink-primary">
                    Exercise, Tutorial &amp; Media Inventory ({filteredLessons.length})
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Responsive administrative table of published global and tenant classes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-ink-muted"
                    />
                    <input
                      type="search"
                      aria-label="Filter exercise inventory"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Filter by title, branch, or video ID..."
                      className="rounded-full border border-border-strong/80 bg-surface py-1.5 pr-4 pl-8 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent focus:outline-none dark:bg-[#071426]"
                    />
                  </div>
                  <Button size="sm" onClick={() => setActiveTab("studio")}>
                    Open Editor
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-border-subtle">
                <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-muted/80 text-[11px] font-bold uppercase tracking-wider text-ink-muted dark:bg-[#071426]">
                      <th className="px-4 py-3">Step / Title</th>
                      <th className="px-4 py-3">Hierarchy</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Supervision</th>
                      <th className="px-4 py-3">YouTube Media ID</th>
                      <th className="px-4 py-3">Scope</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {paginatedLessons.map((lesson) => (
                      <tr
                        key={lesson.id}
                        className="transition hover:bg-surface-muted/50 dark:hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={`/dashboard/fitness?lesson=${encodeURIComponent(lesson.slug)}`}
                            className="font-bold text-ink-primary hover:text-accent"
                          >
                            {lesson.stepOrder}. {lesson.titleEn}
                          </Link>
                          <div className="mt-0.5 text-[11px] text-ink-muted">
                            {lesson.practiceGroup}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={lesson.discipline === "CALISTHENICS" ? "accent" : "fitness"}
                          >
                            {formatFitnessHierarchyBreadcrumb(lesson, "en")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-ink-secondary">
                          {lesson.durationMinutes} min
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              lesson.supervisionLevel === "IN_PERSON_GURU_ONLY"
                                ? "warning"
                                : lesson.supervisionLevel === "CAUTION_REQUIRED"
                                  ? "accent"
                                  : "success"
                            }
                          >
                            {lesson.supervisionLevel.replace(/_/g, " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-ink-secondary">
                          {lesson.youtubeVideoId}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={lesson.isGlobal ? "neutral" : "accent"}>
                            {lesson.isGlobal ? "Global Seed" : "Tenant Custom"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={catalogPage}
                totalPages={totalPages}
                totalItems={filteredLessons.length}
                onPageChange={setCatalogPage}
              />
            </GlassPanel>
          )}

          {/* 3. FULL CONTENT, TUTORIAL & CHAPTER EDITOR (`AdminContentStudio`) */}
          {activeTab === "studio" && (
            <AdminContentStudio
              paths={fitnessOverview?.paths ?? []}
              lessons={lessons}
              language="en"
              onCatalogMutated={async () => {
                await loadAdminData();
              }}
            />
          )}

          {/* 4. RBAC ROLES, PERMISSIONS & MODULE ENTITLEMENTS */}
          {activeTab === "rbac" && (
            <div className="grid gap-6 lg:grid-cols-12">
              <GlassPanel className="lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users aria-hidden="true" className="h-4 w-4 text-accent" />
                    <h2 className="font-display text-base font-bold text-ink-primary">
                      Module Entitlement Governance ({profile.tenant.slug})
                    </h2>
                  </div>
                  <Badge tone="accent">core.ModuleEntitlement</Badge>
                </div>

                <div className="mt-4 overflow-x-auto rounded-2xl border border-border-subtle">
                  <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle bg-surface-muted/80 text-[11px] font-bold uppercase tracking-wider text-ink-muted dark:bg-[#071426]">
                        <th className="px-4 py-3">Module</th>
                        <th className="px-4 py-3">Schema</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Source &amp; Scope</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {SAAS_MODULES.map((modKey) => {
                        const meta = MODULE_DESIGN_REGISTRY[modKey];
                        const ent = profile.entitlements.find((e) => e.moduleKey === modKey);
                        const enabled = ent?.enabled ?? false;
                        return (
                          <tr key={modKey}>
                            <td className="px-4 py-3 font-bold text-ink-primary">{meta.name}</td>
                            <td className="px-4 py-3 font-mono text-ink-secondary">
                              {meta.schemaName}
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={enabled ? "success" : "warning"} dot>
                                {enabled ? "Enabled" : "Locked"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-ink-secondary">
                              {ent ? `${ent.source} (${ent.scope})` : "NONE"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </GlassPanel>

              <GlassPanel className="lg:col-span-5">
                <div className="flex items-center gap-2">
                  <Lock aria-hidden="true" className="h-4 w-4 text-accent" />
                  <h2 className="font-display text-base font-bold text-ink-primary">
                    Platform RBAC Role Hierarchy
                  </h2>
                </div>
                <ul className="mt-4 space-y-2.5 text-xs">
                  {[
                    {
                      role: "OWNER",
                      desc: "Full tenant billing, entitlement management, and administrative content CRUD.",
                    },
                    {
                      role: "ADMIN",
                      desc: "Administrative console access, Fitness path/lesson authoring, and RAG corpus management.",
                    },
                    {
                      role: "MEMBER",
                      desc: "Standard learner/engineer access to entitled workspace modules without admin mutations.",
                    },
                    {
                      role: "VIEWER",
                      desc: "Read-only observer access within entitled workspace boundaries.",
                    },
                  ].map((r) => (
                    <li
                      key={r.role}
                      className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3 dark:bg-[#071426]/80"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-ink-primary">{r.role}</span>
                        {profile.roles.includes(r.role as typeof profile.role) && (
                          <Badge tone="success">Assigned to You</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-ink-secondary">{r.desc}</p>
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            </div>
          )}

          {/* 5. AI CORPUS & SYSTEM SETTINGS */}
          {activeTab === "system" && (
            <GlassPanel className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-ink-primary">
                    Tenant MinIO + pgvector Knowledge Documents ({documents.length})
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Manage ingested RAG documents or open the AI Workspace to add new protocols.
                  </p>
                </div>
                <Link href="/dashboard/ai" className="ss-btn-primary px-4 py-2 text-xs">
                  Open AI RAG Studio
                </Link>
              </div>

              {documents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-strong/70 p-8 text-center text-xs text-ink-muted">
                  No tenant documents ingested yet. Open AI RAG Studio to ingest Markdown protocols.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border-subtle">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle bg-surface-muted/80 text-[11px] font-bold uppercase tracking-wider text-ink-muted dark:bg-[#071426]">
                        <th className="px-4 py-3">Document Title</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Chunks</th>
                        <th className="px-4 py-3">MinIO Key</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {documents.map((doc) => (
                        <tr key={doc.id}>
                          <td className="px-4 py-3 font-bold text-ink-primary">{doc.title}</td>
                          <td className="px-4 py-3">
                            <Badge tone={doc.status === "READY" ? "success" : "warning"}>
                              {doc.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-mono">{doc.chunkCount}</td>
                          <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-ink-muted">
                            {doc.minioObjectKey}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </GlassPanel>
          )}
        </div>
      )}
    </AppShell>
  );
}
