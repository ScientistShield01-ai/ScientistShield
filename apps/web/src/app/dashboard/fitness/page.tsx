"use client";

import {
  FITNESS_STUDIO_TITLE,
  formatFitnessHierarchyBreadcrumb,
  type CurrentUserProfile,
  type FitnessLanguage,
  type FitnessLessonCard,
  type FitnessLessonDetail,
  type FitnessMasteryStatus,
  type FitnessOverviewResponse,
  type FitnessPathSummary,
} from "@repo/contracts";
import Link from "next/link";
import yogaStyles from "@/components/fitness/yoga.module.css";
import { YogaHub, yogaUrl } from "@/components/fitness/yoga-hub";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminContentStudio } from "@/components/fitness/admin-content-studio";
import { AnatomyVisualizer } from "@/components/fitness/anatomy-visualizer";
import {
  clearActiveGloFilters,
  describeActiveHierarchyTitle,
  filterGloLessons,
  filterGloPaths,
  formatGloLevel,
  GloClassCard,
  type GloFilterState,
  GloProgramCard,
  GloProgramDrawer,
  GloSearchHero,
  getFirstName,
  getTimeOfDayGreeting,
  hasActiveGloFilters,
  INITIAL_GLO_FILTER_STATE,
  LevelBarsIcon,
} from "@/components/fitness/glo-studio-primitives";
import { KindleSpeechifyReader } from "@/components/fitness/kindle-speechify-reader";
import { YoutubeStudioPlayer } from "@/components/fitness/youtube-studio-player";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge, GlassPanel, Skeleton } from "@/components/ui/primitives";
import {
  AuthApiClientError,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";
import {
  fetchFitnessLessonDetail,
  fetchFitnessLessons,
  fetchFitnessOverview,
  upsertFitnessLessonProgress,
} from "@/lib/fitness-api";

type GloNavTab = "today" | "search" | "practice" | "admin";
type PracticeSectionFilter = "all" | "programs" | "in_progress" | "mastered";

function masteryLabel(status: FitnessMasteryStatus): string {
  switch (status) {
    case "MASTERED":
      return "Mastered";
    case "IN_PROGRESS":
      return "In Progress";
    case "NOT_STARTED":
      return "Not Started";
  }
}

function masteryPillClasses(status: FitnessMasteryStatus): string {
  switch (status) {
    case "MASTERED":
      return "border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:border-emerald-400/35 dark:text-emerald-200";
    case "IN_PROGRESS":
      return "border-amber-500/35 bg-amber-500/15 text-amber-800 dark:border-amber-400/35 dark:text-amber-200";
    case "NOT_STARTED":
      return "border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800/90 dark:text-stone-300";
  }
}

export default function FitnessWorkspacePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-80 w-full" />
        </main>
      }
    >
      <FitnessWorkspaceContent />
    </Suspense>
  );
}

function FitnessWorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [profile, setProfile] = useState<CurrentUserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [forbiddenState, setForbiddenState] = useState<{
    code: string;
    message: string;
  } | null>(null);

  // Studio catalog & active lesson state
  const [overview, setOverview] = useState<FitnessOverviewResponse | null>(null);
  const [allLessons, setAllLessons] = useState<FitnessLessonCard[]>([]);
  const [activeLesson, setActiveLesson] = useState<FitnessLessonDetail | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);

  // Glo navigation & drawer state ("Search" is default active view per Glo.com layout)
  const [activeTab, setActiveTab] = useState<GloNavTab>("search");
  const [practiceFilter, setPracticeFilter] = useState<PracticeSectionFilter>("all");
  const [drawerProgramId, setDrawerProgramId] = useState<string | null>(null);
  const [filters, setFilters] = useState<GloFilterState>(INITIAL_GLO_FILTER_STATE);

  // Reader-only bilingual toggle state (main UI defaults cleanly to English)
  const [readerLanguage, setReaderLanguage] = useState<FitnessLanguage>("en");
  const [theaterMode, setTheaterMode] = useState(false);

  // Practice logger state inside Interactive Lesson Studio
  const [logMinutes, setLogMinutes] = useState<string>("15");
  const [journalNotes, setJournalNotes] = useState<string>("");
  const [savingProgress, setSavingProgress] = useState(false);
  const [progressNotice, setProgressNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const appliedQueryRef = useRef<string>("");

  const isAdminOrOwner = useMemo(() => {
    if (!profile) return false;
    return (
      profile.role === "ADMIN" ||
      profile.role === "OWNER" ||
      profile.roles.includes("ADMIN") ||
      profile.roles.includes("OWNER")
    );
  }, [profile]);

  const handleApiEntitlementOrAuthError = useCallback(
    (error: unknown): boolean => {
      if (error instanceof AuthApiClientError) {
        if (error.status === 401) {
          router.replace("/login");
          return true;
        }
        if (error.status === 403 && error.code === "MODULE_NOT_ENTITLED") {
          setForbiddenState({
            code: error.code,
            message: error.message,
          });
          return true;
        }
      }
      return false;
    },
    [router],
  );

  const loadStudioCatalog = useCallback(async () => {
    try {
      const [overviewRes, lessonsRes] = await Promise.all([
        fetchFitnessOverview(),
        fetchFitnessLessons(),
      ]);
      setOverview(overviewRes);
      setAllLessons(lessonsRes.lessons);
      setForbiddenState(null);
    } catch (error) {
      if (!handleApiEntitlementOrAuthError(error)) {
        throw error;
      }
    }
  }, [handleApiEntitlementOrAuthError]);

  const initializeWorkspace = useCallback(async () => {
    setFatalError(null);
    setInitializing(true);
    try {
      const resolved = await resolveAuthenticatedSession();
      if (!resolved) {
        router.replace("/login");
        return;
      }
      setProfile(resolved.profile);
      await loadStudioCatalog();
    } catch (error) {
      setFatalError(
        error instanceof Error ? error.message : `Unable to load ${FITNESS_STUDIO_TITLE}.`,
      );
    } finally {
      setInitializing(false);
    }
  }, [loadStudioCatalog, router]);

  useEffect(() => {
    void initializeWorkspace();
  }, [initializeWorkspace]);

  const openLessonStudio = useCallback(
    async (idOrSlug: string) => {
      setLoadingLesson(true);
      setProgressNotice(null);
      try {
        const detail = await fetchFitnessLessonDetail(idOrSlug);
        setActiveLesson(detail);
        setLogMinutes(String(detail.durationMinutes));
        setJournalNotes(detail.userProgress?.notes ?? "");
        setReaderLanguage(detail.userProgress?.preferredLanguage ?? "en");
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch (error) {
        if (!handleApiEntitlementOrAuthError(error)) {
          setProgressNotice({
            type: "error",
            text: error instanceof Error ? error.message : "Failed to open class.",
          });
        }
      } finally {
        setLoadingLesson(false);
      }
    },
    [handleApiEntitlementOrAuthError],
  );

  const handleQuickCardStatusChange = useCallback(
    async (lessonId: string, status: FitnessMasteryStatus) => {
      try {
        await upsertFitnessLessonProgress(lessonId, {
          status,
          incrementPractice: false,
          practiceMinutes: 0,
        });
        await loadStudioCatalog();
      } catch (error) {
        handleApiEntitlementOrAuthError(error);
      }
    },
    [handleApiEntitlementOrAuthError, loadStudioCatalog],
  );

  async function handleProgressUpdate(options: {
    status?: FitnessMasteryStatus;
    incrementPractice?: boolean;
    practiceMinutes?: number;
    saveNotes?: boolean;
    nextLanguage?: FitnessLanguage;
  }): Promise<void> {
    if (!activeLesson) return;
    setSavingProgress(true);
    setProgressNotice(null);
    try {
      await upsertFitnessLessonProgress(activeLesson.id, {
        ...(options.status ? { status: options.status } : {}),
        incrementPractice: options.incrementPractice ?? false,
        practiceMinutes: options.practiceMinutes ?? 0,
        preferredLanguage: options.nextLanguage ?? readerLanguage,
        ...(options.saveNotes ? { notes: journalNotes.trim() || null } : {}),
      });

      const [refreshedDetail] = await Promise.all([
        fetchFitnessLessonDetail(activeLesson.id),
        loadStudioCatalog(),
      ]);
      setActiveLesson(refreshedDetail);
      setJournalNotes(refreshedDetail.userProgress?.notes ?? "");

      if (!options.nextLanguage) {
        setProgressNotice({
          type: "success",
          text: options.incrementPractice
            ? `Logged practice session (+${options.practiceMinutes ?? 0} mins).`
            : "Progress saved.",
        });
      }
    } catch (error) {
      if (!handleApiEntitlementOrAuthError(error)) {
        setProgressNotice({
          type: "error",
          text: error instanceof Error ? error.message : "Unable to save progress.",
        });
      }
    } finally {
      setSavingProgress(false);
    }
  }

  // Sync URL query parameters (?discipline=YOGA|CALISTHENICS, ?sub=MEDITATION|PRANAYAMA|..., ?tab=admin|today|practice|search, ?lesson=<slug>)
  useEffect(() => {
    const queryKey = searchParams.toString();
    if (initializing || appliedQueryRef.current === queryKey) return;
    if (!queryKey && appliedQueryRef.current.includes("discipline=YOGA")) {
      setActiveLesson(null);
      setFilters(INITIAL_GLO_FILTER_STATE);
    }
    appliedQueryRef.current = queryKey;

    const tabParam = searchParams.get("tab");
    if (tabParam === "today" || tabParam === "search" || tabParam === "practice" || tabParam === "admin") {
      setActiveLesson(null);
      setActiveTab(tabParam);
    }

    if (tabParam === "search" && !searchParams.has("discipline")) setFilters(INITIAL_GLO_FILTER_STATE);
    const discParam = searchParams.get("discipline");
    const subParam = searchParams.get("sub");
    if (discParam === "YOGA" || discParam === "CALISTHENICS") {
      setActiveLesson(null);
      if (discParam !== "YOGA" || !tabParam) setActiveTab("search");
      setFilters((prev) => ({
        ...prev,
        discipline: discParam,
        yoga:
          discParam === "YOGA" &&
          (subParam === "ASANA" ||
            subParam === "PRANAYAMA" ||
            subParam === "BANDHA" ||
            subParam === "MUDRA" ||
            subParam === "MEDITATION")
            ? { ...prev.yoga, yogaSubModule: subParam, asanaStage: "ALL" }
            : prev.yoga,
      }));
    }

    const lessonParam = searchParams.get("lesson");
    if (discParam === "YOGA" && lessonParam && !allLessons.some(
      (item) => item.discipline === "YOGA" && (item.id === lessonParam || item.slug === lessonParam),
    )) {
      setProgressNotice({ type: "error", text: "This yoga lesson is unavailable." });
      return;
    }
    if (discParam === "YOGA") setProgressNotice(null);
    if (lessonParam && !initializing && profile) {
      void openLessonStudio(lessonParam);
    }
  }, [allLessons, initializing, openLessonStudio, profile, searchParams]);

  const yoga = filters.discipline === "YOGA";
  const practiceLessons = useMemo(
    () => yoga ? allLessons.filter((lesson) => lesson.discipline === "YOGA") : allLessons,
    [allLessons, yoga],
  );
  const practicePaths = overview?.paths.filter((path) => !yoga || path.discipline === "YOGA") ?? [];
  const bridges = activeLesson?.complementaryLessons.filter(
    (lesson) => activeLesson.discipline !== "YOGA" || lesson.discipline === "YOGA",
  ) ?? [];
  const filteredLessons = useMemo(
    () => filterGloLessons(allLessons, filters),
    [allLessons, filters],
  );

  const filteredPaths = useMemo(
    () => filterGloPaths(overview?.paths ?? [], filters),
    [overview?.paths, filters],
  );

  const inProgressLessons = useMemo(
    () => practiceLessons.filter((l) => l.userProgress?.status === "IN_PROGRESS"),
    [practiceLessons],
  );

  const masteredLessons = useMemo(
    () => practiceLessons.filter((l) => l.userProgress?.status === "MASTERED"),
    [practiceLessons],
  );

  const activeHeadings = useMemo(
    () => describeActiveHierarchyTitle(filters),
    [filters],
  );

  const activeDrawerProgram: FitnessPathSummary | null = useMemo(() => {
    if (!drawerProgramId || !overview) return null;
    return overview.paths.find((p) => p.id === drawerProgramId) ?? null;
  }, [drawerProgramId, overview]);

  if (initializing) {
    return (
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-44 w-full" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      </main>
    );
  }

  if (fatalError || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <GlassPanel elevated>
          <h1 className="font-display text-lg font-bold text-ink-primary">
            Unable to open Fitness Studio
          </h1>
          <p className="mt-2 text-xs text-ink-secondary">
            {fatalError ?? "Your session could not be verified."}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void initializeWorkspace()}
              className="ss-btn-primary px-4 py-2 text-xs"
            >
              Try again
            </button>
            <Link href="/dashboard" className="ss-btn-secondary px-4 py-2 text-xs">
              Main Dashboard
            </Link>
            <ThemeToggle compact />
          </div>
        </GlassPanel>
      </main>
    );
  }

  const firstName = getFirstName(profile.displayName);

  const navItems: Array<{ key: GloNavTab; label: string }> = [
    { key: "today", label: "Today" },
    { key: "search", label: "Explore & Search" },
    { key: "practice", label: "My Practice" },
    ...(isAdminOrOwner ? [{ key: "admin" as const, label: "Studio Admin" }] : []),
  ];

  return (
    <AppShell
      profile={profile}
      onProfileRefreshed={setProfile}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Fitness Studio" },
      ]}
    >
      {/* ================================================================== */}
      {/* FITNESS MODULE SUB-NAVIGATION HEADER                               */}
      {/* ================================================================== */}
      <GlassPanel className="mb-6 flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="fitness" dot>
              {yoga ? "Yoga • Audio & Anatomy" : "Schema: fitness • Bilingual Audio & Anatomy"}
            </Badge>
            <span className="font-mono text-xs text-ink-muted">
              {yoga ? masteredLessons.length : overview?.metrics.masteredCount ?? 0}/{yoga ? practiceLessons.length : overview?.metrics.totalLessonsCount ?? allLessons.length} Mastered
            </span>
          </div>
          <h1 className="mt-1.5 font-display text-xl font-extrabold tracking-tight text-ink-primary sm:text-2xl">
            {yoga ? "Fitness Studio — Yoga" : "Fitness Studio — Yoga & Calisthenics"}
          </h1>
        </div>

        <nav
          aria-label="Studio navigation"
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border-subtle bg-surface-muted/90 p-1 dark:border-emerald-400/20 dark:bg-[#071426]"
        >
          {navItems.map((tab) => {
            const isActive = !activeLesson && activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                data-testid={`glo-nav-${tab.key}`}
                onClick={() => {
                  setActiveLesson(null);
                  setActiveTab(tab.key);
                  if (yoga) {
                    const back = new URLSearchParams(searchParams.toString());
                    back.delete("lesson");
                    back.set("tab", tab.key);
                    router.replace("?" + back.toString());
                  }
                }}
                className={`inline-flex min-h-[34px] items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-sm dark:from-emerald-400 dark:to-teal-400 dark:text-[#03131A]"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </GlassPanel>

      {/* Loading Overlay Bar when opening a class */}
      {loadingLesson && (
        <div className="mb-4 h-1 w-full animate-pulse rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
      )}

      {/* ================================================================== */}
      {/* 403 MODULE ENTITLEMENT LOCKED STATE                                */}
      {/* ================================================================== */}
      {forbiddenState ? (
        <main className="mx-auto max-w-2xl px-6 py-16">
          <section
            data-testid="fitness-entitlement-locked"
            className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm dark:border-stone-800 dark:bg-[#141923]"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Membership Access Required
            </span>
            <h1 className="mt-1.5 text-2xl font-semibold text-stone-900 dark:text-white">
              Fitness Studio is not enabled for this workspace
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {forbiddenState.message}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950 dark:hover:bg-stone-200"
              >
                Main Dashboard
              </Link>
              <Link
                href="/fitness"
                className="rounded-full border border-stone-300 px-5 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Public Showcase
              </Link>
            </div>
          </section>
        </main>
      ) : activeLesson ? (
        /* ================================================================== */
        /* INTERACTIVE LESSON STUDIO (YOUTUBE + KINDLE/SPEECHIFY + ANATOMY)   */
        /* ================================================================== */
        <main
          data-testid="interactive-lesson-studio"
          className={`mx-auto max-w-7xl space-y-7 px-6 py-7 ${activeLesson.discipline === "YOGA" ? yogaStyles.lesson : ""}`}
        >
          {/* Clean Back to Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200/80 pb-4 dark:border-stone-800/80">
            <button
              type="button"
              data-testid="back-to-search-btn"
              onClick={() => {
                if (yoga) {
                  const back = new URLSearchParams(searchParams.toString());
                  back.delete("lesson");
                  router.push("?" + back.toString());
                }
                setActiveLesson(null);
                setActiveTab("search");
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 transition hover:text-stone-950 dark:text-stone-300 dark:hover:text-white"
            >
              <span aria-hidden="true">&larr;</span>
              <span>Back to Search</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {activeLesson.supervisionLevel === "IN_PERSON_GURU_ONLY" && (
                <span
                  data-testid="guru-supervision-badge"
                  className="rounded-full border border-amber-500/45 bg-amber-500/15 px-3 py-1 font-semibold text-amber-900 dark:border-amber-400/40 dark:text-amber-200"
                >
                  Reference &amp; Theory Study Only — Requires Qualified In-Person Guru Supervision
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 font-medium text-white dark:bg-stone-800">
                <LevelBarsIcon difficulty={activeLesson.difficulty} className="h-3 w-3" />
                <span>{formatGloLevel(activeLesson.difficulty)}</span>
                <span>•</span>
                <span>{activeLesson.durationMinutes} mins</span>
              </span>
              {activeLesson.supervisionLevel !== "IN_PERSON_GURU_ONLY" && (
                <span
                  className={`rounded-full border px-3 py-1 font-semibold ${masteryPillClasses(
                    activeLesson.userProgress?.status ?? "NOT_STARTED",
                  )}`}
                >
                  {masteryLabel(activeLesson.userProgress?.status ?? "NOT_STARTED")}
                </span>
              )}
            </div>
          </div>

          {/* Class Header & Progression Step Bar */}
          <section className="space-y-4">
            <div className="max-w-3xl">
              <p
                data-testid="studio-hierarchy-breadcrumb"
                className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-600 dark:text-stone-300"
              >
                {formatFitnessHierarchyBreadcrumb(activeLesson, "en")}
                <span className="font-normal text-stone-400 dark:text-stone-500">
                  {" "}
                  • {activeLesson.practiceGroup} • Step {activeLesson.stepOrder}
                </span>
              </p>
              <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl dark:text-white">
                {activeLesson.titleEn}
              </h1>
              {activeLesson.sanskritOrAltName && (
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  {activeLesson.sanskritOrAltName}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                {activeLesson.subtitleEn}
              </p>
            </div>

            {activeLesson.pathSteps.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="mr-1 text-xs font-medium text-stone-500 dark:text-stone-400">
                  Stage steps:
                </span>
                {activeLesson.pathSteps.map((step) => {
                  const isCurrent = step.id === activeLesson.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        if (!isCurrent) {
                          void openLessonStudio(step.id);
                        }
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isCurrent
                          ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                          : step.masteryStatus === "MASTERED"
                            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 hover:border-emerald-500 dark:text-emerald-200"
                            : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-300"
                      }`}
                    >
                      {step.stepOrder}. {step.titleEn}
                      {step.masteryStatus === "MASTERED" ? " ✓" : ""}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Prerequisite Mastery Required Gate Card (when locked) */}
          {activeLesson.isPrerequisiteLocked && activeLesson.primaryPrerequisite && (
            <section
              data-testid="prerequisite-locked-gate"
              className="rounded-2xl border border-rose-500/35 bg-rose-50/90 p-5 text-rose-950 shadow-sm dark:border-rose-400/35 dark:bg-rose-950/25 dark:text-rose-100"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-rose-700 dark:text-rose-300">
                    Prerequisite Mastery Required
                  </span>
                  <h2 className="mt-1 text-base font-semibold">
                    Master &ldquo;{activeLesson.primaryPrerequisite.titleEn}&rdquo; before logging active practice
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-rose-900/85 dark:text-rose-200/85">
                    Classical Hatha &amp; Tantric pedagogy enforces sequential structural and Bandha mastery. You may study the video and bilingual Kindle text now, and active practice logging unlocks automatically once the prerequisite is marked Mastered.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="goto-prerequisite-lesson-btn"
                  onClick={() =>
                    void openLessonStudio(activeLesson.primaryPrerequisite!.id)
                  }
                  className="shrink-0 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950 dark:hover:bg-stone-200"
                >
                  Open Step {activeLesson.primaryPrerequisite.stepOrder}:{" "}
                  {activeLesson.primaryPrerequisite.titleEn} &rarr;
                </button>
              </div>
            </section>
          )}

          {/* Calm High-Legibility Safety & Contra-Indication Callout above YouTube Player */}
          {(activeLesson.supervisionLevel !== "SELF_PRACTICE" ||
            activeLesson.contraindicationsEn.length > 0) && (
            <section
              data-testid="lesson-safety-callout"
              className={`rounded-2xl border p-4 text-xs shadow-sm ${
                activeLesson.supervisionLevel === "IN_PERSON_GURU_ONLY"
                  ? "border-amber-500/45 bg-amber-50/90 text-amber-950 dark:border-amber-400/40 dark:bg-amber-950/30 dark:text-amber-100"
                  : "border-stone-300/90 bg-white/95 text-stone-800 dark:border-stone-700 dark:bg-[#141923] dark:text-stone-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold uppercase tracking-wider">
                  {activeLesson.supervisionLevel === "IN_PERSON_GURU_ONLY"
                    ? "Reference & Theory Study Only — Requires Qualified In-Person Guru Supervision"
                    : activeLesson.supervisionLevel === "CAUTION_REQUIRED"
                      ? "Practice Precaution — Observe Prerequisites & Contra-indications Strictly"
                      : "Contra-indications & Mindful Safety"}
                </span>
                <span className="rounded-full border border-current/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                  {activeLesson.supervisionLevel.replace(/_/g, " ")}
                </span>
              </div>

              {activeLesson.contraindicationsEn.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed opacity-95">
                  {(readerLanguage === "hi" && activeLesson.contraindicationsHi.length > 0
                    ? activeLesson.contraindicationsHi
                    : activeLesson.contraindicationsEn
                  ).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Split / Theater Studio Grid: YouTube Player + Kindle/Speechify Reader */}
          <div className={`grid gap-6 ${theaterMode ? "grid-cols-1" : "lg:grid-cols-12"}`}>
            <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
              <YoutubeStudioPlayer
                youtubeVideoId={activeLesson.youtubeVideoId}
                title={activeLesson.titleEn}
                sanskritOrAltName={activeLesson.sanskritOrAltName}
                discipline={activeLesson.discipline}
                yogaSubModule={activeLesson.yogaSubModule}
                difficulty={activeLesson.difficulty}
                style={activeLesson.style}
                durationMinutes={activeLesson.durationMinutes}
                isTheaterMode={theaterMode}
                onToggleTheaterMode={() => setTheaterMode((v) => !v)}
                language="en"
              />
            </div>

            <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
              <KindleSpeechifyReader
                sectionsEn={activeLesson.readerSectionsEn}
                sectionsHi={activeLesson.readerSectionsHi}
                language={readerLanguage}
                onLanguageChange={(nextLang) => {
                  setReaderLanguage(nextLang);
                  // Only persist language preference onto an unlocked active progress record
                  if (
                    activeLesson.userProgress !== null &&
                    !activeLesson.isPrerequisiteLocked &&
                    activeLesson.supervisionLevel !== "IN_PERSON_GURU_ONLY"
                  ) {
                    void handleProgressUpdate({ nextLanguage: nextLang });
                  }
                }}
                audioUrlEn={activeLesson.audioUrlEn}
                audioUrlHi={activeLesson.audioUrlHi}
                lessonTitleEn={activeLesson.titleEn}
                lessonTitleHi={activeLesson.titleHi}
              />
            </div>
          </div>

          {/* Lower Studio Grid: 3-Mode Anatomy/Chakra Visualizer + Progression, Bridges & Tracker */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <AnatomyVisualizer
                primaryMuscles={activeLesson.targetMusclesPrimary}
                secondaryMuscles={activeLesson.targetMusclesSecondary}
                targetOrgans={activeLesson.targetOrgans}
                targetChakras={activeLesson.targetChakras}
                anatomyImageUrl={activeLesson.anatomyImageUrl}
                language="en"
              />
            </div>

            <div className="space-y-6 lg:col-span-5">
              {/* Prerequisite & Next Step Progression Chain */}
              <section className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-[#141923]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  Progression pathway
                </h2>

                <div className="mt-4 space-y-3">
                  {activeLesson.primaryPrerequisite ? (
                    <button
                      type="button"
                      onClick={() =>
                        void openLessonStudio(activeLesson.primaryPrerequisite!.id)
                      }
                      className="w-full rounded-xl border border-stone-200 bg-stone-50/80 p-4 text-left transition hover:border-stone-400 dark:border-stone-800 dark:bg-[#0F131B] dark:hover:border-stone-600"
                    >
                      <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                        <span>
                          &larr;{" "}
                          {activeLesson.requiresMasteryOfPrerequisite
                            ? "Required prerequisite mastery"
                            : "Recommended foundation"}
                        </span>
                        <span>{masteryLabel(activeLesson.primaryPrerequisite.masteryStatus)}</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-stone-900 dark:text-white">
                        Step {activeLesson.primaryPrerequisite.stepOrder}:{" "}
                        {activeLesson.primaryPrerequisite.titleEn}
                      </div>
                    </button>
                  ) : (
                    <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-xs text-stone-600 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300">
                      Entry foundation class for this stage.
                    </div>
                  )}

                  {activeLesson.nextProgressionStep ? (
                    <button
                      type="button"
                      onClick={() =>
                        void openLessonStudio(activeLesson.nextProgressionStep!.id)
                      }
                      className="w-full rounded-xl border border-stone-200 bg-stone-50/80 p-4 text-left transition hover:border-stone-400 dark:border-stone-800 dark:bg-[#0F131B] dark:hover:border-stone-600"
                    >
                      <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                        <span>Next progression step &rarr;</span>
                        <span>{activeLesson.nextProgressionStep.durationMinutes} mins</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-stone-900 dark:text-white">
                        Step {activeLesson.nextProgressionStep.stepOrder}:{" "}
                        {activeLesson.nextProgressionStep.titleEn}
                      </div>
                    </button>
                  ) : (
                    <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-xs text-stone-600 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300">
                      Culminating step of this curriculum stage.
                    </div>
                  )}
                </div>

                {/* Recommended Counterpose Card */}
                {activeLesson.counterpose && (
                  <div className="mt-4 border-t border-stone-100 pt-4 dark:border-stone-800">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                      Recommended Counterpose
                    </span>
                    <button
                      type="button"
                      data-testid="recommended-counterpose-card"
                      onClick={() => void openLessonStudio(activeLesson.counterpose!.id)}
                      className="mt-2 w-full rounded-xl border border-teal-500/30 bg-teal-50/60 p-3.5 text-left transition hover:border-teal-500 dark:border-teal-400/25 dark:bg-teal-950/20 dark:hover:border-teal-400"
                    >
                      <div className="flex items-center justify-between text-[11px] text-teal-800 dark:text-teal-200">
                        <span>{activeLesson.counterpose.practiceGroup}</span>
                        <span>{activeLesson.counterpose.durationMinutes} mins &rarr;</span>
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-white">
                        {activeLesson.counterpose.titleEn}
                      </div>
                    </button>
                  </div>
                )}

                {/* Cross-Discipline Bridge (Yoga <-> Calisthenics) & Complementary Cards */}
                {bridges.length > 0 && (
                  <div
                    data-testid="complementary-bridges-card"
                    className="mt-4 border-t border-stone-100 pt-4 dark:border-stone-800"
                  >
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      Cross-Discipline Bridge (Yoga &harr; Calisthenics)
                    </span>
                    <div className="mt-2 space-y-2">
                      {bridges.map((bridge) => (
                        <button
                          key={bridge.id}
                          type="button"
                          onClick={() => void openLessonStudio(bridge.id)}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50/80 p-3.5 text-left transition hover:border-violet-400 dark:border-stone-800 dark:bg-[#0F131B] dark:hover:border-violet-500"
                        >
                          <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                            <span className="font-semibold text-violet-700 dark:text-violet-300">
                              {formatFitnessHierarchyBreadcrumb(bridge, "en")}
                            </span>
                            <span>{bridge.durationMinutes} mins &rarr;</span>
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-stone-900 dark:text-white">
                            {bridge.titleEn}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Practice Logger & Mastery Status (Gated for Guru-Only & Hard Prerequisites) */}
              <section
                data-testid="mastery-practice-tracker"
                className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-[#141923]"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Practice log &amp; mastery
                  </h2>
                  {activeLesson.supervisionLevel !== "IN_PERSON_GURU_ONLY" && (
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      {activeLesson.userProgress?.practiceCount ?? 0} sessions •{" "}
                      {activeLesson.userProgress?.totalPracticeMinutes ?? 0} mins
                    </span>
                  )}
                </div>

                {progressNotice && (
                  <div
                    className={`mt-3 rounded-xl border px-3.5 py-2 text-xs ${
                      progressNotice.type === "success"
                        ? "border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-200"
                        : "border-rose-500/30 bg-rose-50 text-rose-800 dark:bg-rose-950/35 dark:text-rose-200"
                    }`}
                  >
                    {progressNotice.text}
                  </div>
                )}

                {activeLesson.supervisionLevel === "IN_PERSON_GURU_ONLY" ? (
                  <div
                    data-testid="guru-theory-only-notice"
                    className="mt-4 rounded-xl border border-amber-500/40 bg-amber-50/85 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-400/35 dark:bg-amber-950/30 dark:text-amber-100"
                  >
                    <p className="font-semibold">
                      Reference &amp; Theory Study Only — Self-Practice Logging Disabled
                    </p>
                    <p className="mt-1.5 opacity-90">
                      Invasive classical Shatkarmas (Vastra/Vaman Dhauti, Sutra Neti, Shankhaprakshalana, Nauli, and Basti) are included strictly for traditional curriculum literacy and must only be undertaken in person under a qualified Guru.
                    </p>
                  </div>
                ) : activeLesson.isPrerequisiteLocked && activeLesson.primaryPrerequisite ? (
                  <div
                    data-testid="tracker-prerequisite-locked-notice"
                    className="mt-4 rounded-xl border border-rose-500/35 bg-rose-50/85 p-4 text-xs leading-relaxed text-rose-950 dark:border-rose-400/35 dark:bg-rose-950/25 dark:text-rose-100"
                  >
                    <p className="font-semibold">
                      Locked until &ldquo;{activeLesson.primaryPrerequisite.titleEn}&rdquo; is Mastered
                    </p>
                    <p className="mt-1 opacity-90">
                      Complete and mark the foundational pose or Bandha as Mastered first to unlock active session logging here.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void openLessonStudio(activeLesson.primaryPrerequisite!.id)
                      }
                      className="mt-3 rounded-full bg-stone-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950"
                    >
                      Go to Prerequisite Lesson &rarr;
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {(["NOT_STARTED", "IN_PROGRESS", "MASTERED"] as const).map((st) => {
                        const current =
                          (activeLesson.userProgress?.status ?? "NOT_STARTED") === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={savingProgress}
                            data-testid={`mastery-btn-${st.toLowerCase()}`}
                            onClick={() => void handleProgressUpdate({ status: st })}
                            className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                              current
                                ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                                : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                            }`}
                          >
                            {masteryLabel(st)}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 flex items-end gap-2">
                      <div className="w-24">
                        <label htmlFor="practice-minutes" className="block text-[11px] text-stone-500 dark:text-stone-400">
                          Minutes
                        </label>
                        <input
                          id="practice-minutes"
                          type="number"
                          min={1}
                          max={600}
                          value={logMinutes}
                          onChange={(e) => setLogMinutes(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-800 dark:bg-[#0F131B] dark:text-white"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingProgress}
                        data-testid="log-practice-session-btn"
                        onClick={() =>
                          void handleProgressUpdate({
                            status:
                              activeLesson.userProgress?.status === "MASTERED"
                                ? "MASTERED"
                                : "IN_PROGRESS",
                            incrementPractice: true,
                            practiceMinutes: Math.max(1, Number(logMinutes) || 15),
                            saveNotes: true,
                          })
                        }
                        className="flex-1 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-white dark:text-stone-950 dark:hover:bg-stone-200"
                      >
                        Log practice session
                      </button>
                    </div>

                    <div className="mt-4">
                      <label htmlFor="practice-notes" className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                        Practice notes
                      </label>
                      <textarea
                        id="practice-notes"
                        rows={3}
                        value={journalNotes}
                        onChange={(e) => setJournalNotes(e.target.value)}
                        placeholder="Record alignment cues, breath steadiness, or hold observations…"
                        className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:border-stone-400 focus:outline-none dark:border-stone-800 dark:bg-[#0F131B] dark:text-white dark:placeholder-stone-500"
                      />
                      <button
                        type="button"
                        disabled={savingProgress}
                        onClick={() => void handleProgressUpdate({ saveNotes: true })}
                        className="mt-2 rounded-full border border-stone-200 px-4 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-400 disabled:opacity-50 dark:border-stone-700 dark:text-stone-200 dark:hover:border-stone-500"
                      >
                        Save notes
                      </button>
                    </div>
                  </>
                )}
              </section>
            </div>
          </div>
        </main>
      ) : (
        /* ================================================================== */
        /* TABBED GLO VIEWS: SEARCH | TODAY | PRACTICE | STUDIO ADMIN         */
        /* ================================================================== */
        <>
          {/* ---------------- VIEW: SEARCH (DEFAULT ACTIVE) ---------------- */}
          {activeTab === "search" && yoga && (
            <main className="px-4 sm:px-6">
              {progressNotice?.type === "error" && <p role="alert">{progressNotice.text}</p>}
              <YogaHub lessons={allLessons} />
            </main>
          )}
          {activeTab === "search" && !yoga && (
            <div>
              <GloSearchHero
                filters={filters}
                onChange={(next) => {
                  if (next.discipline === "YOGA") router.push(yogaUrl());
                  else setFilters(next);
                }}
                lessons={allLessons}
                hierarchySummary={overview?.hierarchySummary ?? null}
                showMasteryProgress
              />

              <main className="mx-auto max-w-7xl space-y-16 px-6 py-10">
                {/* 1. Hierarchical Guided Programs & Skill Trees Row */}
                {filteredPaths.length > 0 && (
                  <section aria-label={activeHeadings.programsHeading}>
                    <div className="mb-6 flex items-baseline justify-between gap-4">
                      <div>
                        <h1 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                          {activeHeadings.programsHeading}
                        </h1>
                        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                          {activeHeadings.programsSubheading}
                        </p>
                      </div>
                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        {filteredPaths.length}{" "}
                        {filteredPaths.length === 1 ? "program" : "programs"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                      {filteredPaths.map((path) => (
                        <GloProgramCard
                          key={path.id}
                          path={path}
                          onSelectProgram={(selected) => setDrawerProgramId(selected.id)}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* 2. Thumbnail-First 3-Column Class Grid */}
                <section aria-label="Studio classes">
                  <div className="mb-6 flex items-baseline justify-between gap-4">
                    <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                      {activeHeadings.classesHeading}
                    </h2>

                    <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                      <span>
                        {filteredLessons.length}{" "}
                        {filteredLessons.length === 1 ? "class" : "classes"}
                      </span>
                      {hasActiveGloFilters(filters) && (
                        <button
                          type="button"
                          onClick={() => setFilters(clearActiveGloFilters(filters))}
                          className="font-medium text-stone-900 underline underline-offset-4 dark:text-white"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredLessons.length > 0 ? (
                    <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                      {filteredLessons.map((lesson, idx) => (
                        <GloClassCard
                          key={lesson.id}
                          lesson={lesson}
                          preferNewBadge={!hasActiveGloFilters(filters) && idx < 2}
                          onOpenLesson={(id) => void openLessonStudio(id)}
                          onQuickStatusChange={(id, st) => void handleQuickCardStatusChange(id, st)}
                          onOpenProgram={(pathId) => setDrawerProgramId(pathId)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-12 text-center dark:border-stone-800 dark:bg-[#141923]">
                      <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
                        No classes matched your current search or filters.
                      </p>
                      {hasActiveGloFilters(filters) && (
                        <button
                          type="button"
                          onClick={() => setFilters(clearActiveGloFilters(filters))}
                          className="mt-4 rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950"
                        >
                          Reset filters
                        </button>
                      )}
                    </div>
                  )}
                </section>
              </main>
            </div>
          )}

          {/* ---------------- VIEW: TODAY ---------------- */}
          {activeTab === "today" && (
            <main className="mx-auto max-w-7xl space-y-12 px-6 py-10">
              <section className="flex flex-col justify-between gap-6 border-b border-stone-200/80 pb-8 lg:flex-row lg:items-end dark:border-stone-800/80">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-stone-500 dark:text-stone-400">
                    Today
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl dark:text-white">
                    {getTimeOfDayGreeting()}, {firstName}
                  </h1>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {yoga ? "Continue your yoga practice." : "Pick up right where you left off in your sequential sadhana and bodyweight skills."}
                  </p>
                </div>

                {!yoga && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-stone-200/90 bg-white px-4 py-3 dark:border-stone-800 dark:bg-[#141923]">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">Streak</span>
                    <p className="mt-0.5 text-lg font-semibold text-stone-950 dark:text-white">
                      {overview?.metrics.currentStreakDays ?? 0}d
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200/90 bg-white px-4 py-3 dark:border-stone-800 dark:bg-[#141923]">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">Minutes</span>
                    <p className="mt-0.5 text-lg font-semibold text-stone-950 dark:text-white">
                      {overview?.metrics.totalPracticeMinutes ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200/90 bg-white px-4 py-3 dark:border-stone-800 dark:bg-[#141923]">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">Sessions</span>
                    <p className="mt-0.5 text-lg font-semibold text-stone-950 dark:text-white">
                      {overview?.metrics.totalPracticeSessions ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-stone-200/90 bg-white px-4 py-3 dark:border-stone-800 dark:bg-[#141923]">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">Mastered</span>
                    <p className="mt-0.5 text-lg font-semibold text-stone-950 dark:text-white">
                      {overview?.metrics.masteredCount ?? 0}/
                      {overview?.metrics.totalLessonsCount ?? 0}
                    </p>
                  </div>
                </div>}
              </section>

              <section aria-label="Continue Practice">
                <div className="mb-6 flex items-baseline justify-between">
                  <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                    Continue Practice
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("search")}
                    className="text-xs font-medium text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                  >
                    Browse all classes &rarr;
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                  {(yoga ? (inProgressLessons.length ? inProgressLessons : practiceLessons).slice(0, 3) : overview?.continuePracticing.length
                    ? overview.continuePracticing
                    : practiceLessons.slice(0, 3)
                  ).map((lesson) => (
                    <GloClassCard
                      key={lesson.id}
                      lesson={lesson}
                      onOpenLesson={(id) => void openLessonStudio(id)}
                      onQuickStatusChange={(id, st) => void handleQuickCardStatusChange(id, st)}
                      onOpenProgram={(pathId) => setDrawerProgramId(pathId)}
                    />
                  ))}
                </div>
              </section>

              {(practicePaths.length) > 0 && (
                <section aria-label={yoga ? "Yoga programs" : "Yoga & Calisthenics Guided Programs"}>
                  <div className="mb-6 flex items-baseline justify-between">
                    <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                      {yoga ? "Yoga programs" : "Yoga & Calisthenics Guided Programs"}
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                    {practicePaths.map((path) => (
                      <GloProgramCard
                        key={path.id}
                        path={path}
                        onSelectProgram={(selected) => setDrawerProgramId(selected.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </main>
          )}

          {/* ---------------- VIEW: PRACTICE ---------------- */}
          {activeTab === "practice" && (
            <main className="mx-auto max-w-7xl space-y-12 px-6 py-10">
              <section className="flex flex-col justify-between gap-4 border-b border-stone-200/80 pb-6 sm:flex-row sm:items-end dark:border-stone-800/80">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-stone-950 dark:text-white">
                    My Practice &amp; Hierarchical Roadmap
                  </h1>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {yoga ? "Your yoga programs and mastered lessons." : "Yoga branches (Asana stages, Pranayama, Bandha, Mudra & Meditation), Calisthenics Skill Tree, and mastered skills."}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: "all" as const, label: "All" },
                      {
                        key: "programs" as const,
                        label: `Stages & Programs (${practicePaths.length})`,
                      },
                      {
                        key: "in_progress" as const,
                        label: `In Progress (${inProgressLessons.length})`,
                      },
                      {
                        key: "mastered" as const,
                        label: `Mastered (${masteredLessons.length})`,
                      },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setPracticeFilter(pill.key)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                        practiceFilter === pill.key
                          ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-300"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </section>

              {(practiceFilter === "all" || practiceFilter === "programs") && (
                <section aria-label={yoga ? "Yoga programs" : "Yoga & Calisthenics Guided Programs"}>
                  <h2 className="mb-5 text-lg font-semibold text-stone-950 dark:text-white">
                    {yoga ? "Yoga programs" : "Yoga & Calisthenics Guided Programs"}
                  </h2>
                  <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                    {practicePaths.map((path) => (
                      <GloProgramCard
                        key={path.id}
                        path={path}
                        onSelectProgram={(selected) => setDrawerProgramId(selected.id)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {(practiceFilter === "all" || practiceFilter === "in_progress") && (
                <section aria-label="In-progress classes">
                  <h2 className="mb-5 text-lg font-semibold text-stone-950 dark:text-white">
                    In Progress ({inProgressLessons.length})
                  </h2>
                  {inProgressLessons.length > 0 ? (
                    <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                      {inProgressLessons.map((lesson) => (
                        <GloClassCard
                          key={lesson.id}
                          lesson={lesson}
                          onOpenLesson={(id) => void openLessonStudio(id)}
                          onQuickStatusChange={(id, st) => void handleQuickCardStatusChange(id, st)}
                          onOpenProgram={(pathId) => setDrawerProgramId(pathId)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-8 text-sm text-stone-500 dark:border-stone-800 dark:bg-[#141923] dark:text-stone-400">
                      No classes marked In Progress yet. Open any class from{" "}
                      <button
                        type="button"
                        onClick={() => setActiveTab("search")}
                        className="font-medium text-stone-900 underline dark:text-white"
                      >
                        Search
                      </button>{" "}
                      to begin logging sessions.
                    </div>
                  )}
                </section>
              )}

              {(practiceFilter === "all" || practiceFilter === "mastered") && (
                <section aria-label="Mastered skills">
                  <h2 className="mb-5 text-lg font-semibold text-stone-950 dark:text-white">
                    Mastered Skills ({masteredLessons.length})
                  </h2>
                  {masteredLessons.length > 0 ? (
                    <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                      {masteredLessons.map((lesson) => (
                        <GloClassCard
                          key={lesson.id}
                          lesson={lesson}
                          onOpenLesson={(id) => void openLessonStudio(id)}
                          onQuickStatusChange={(id, st) => void handleQuickCardStatusChange(id, st)}
                          onOpenProgram={(pathId) => setDrawerProgramId(pathId)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-8 text-sm text-stone-500 dark:border-stone-800 dark:bg-[#141923] dark:text-stone-400">
                      Poses, Bandhas, and skills you master will appear here.
                    </div>
                  )}
                </section>
              )}
            </main>
          )}

          {/* ---------------- VIEW: STUDIO ADMIN (OWNER / ADMIN ONLY) ---------------- */}
          {activeTab === "admin" && isAdminOrOwner && (
            <main className="mx-auto max-w-7xl px-6 py-10">
              <AdminContentStudio
                paths={overview?.paths ?? []}
                lessons={allLessons}
                language="en"
                onCatalogMutated={async (openedLesson) => {
                  await loadStudioCatalog();
                  if (openedLesson) {
                    setActiveLesson(openedLesson);
                  }
                }}
              />
            </main>
          )}
        </>
      )}

      {/* Step-by-Step Guided Program Drawer */}
      <GloProgramDrawer
        path={activeDrawerProgram}
        onClose={() => setDrawerProgramId(null)}
        onOpenLesson={(lessonId) => void openLessonStudio(lessonId)}
      />
    </AppShell>
  );
}
