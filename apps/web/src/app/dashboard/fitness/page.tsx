"use client";

import {
  FITNESS_DIFFICULTIES,
  FITNESS_STUDIO_TITLE,
  type CurrentUserProfile,
  type FitnessDifficulty,
  type FitnessDiscipline,
  type FitnessLanguage,
  type FitnessLessonCard,
  type FitnessLessonDetail,
  type FitnessMasteryStatus,
  type FitnessOverviewResponse,
  type FitnessPathSummary,
} from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminContentStudio } from "@/components/fitness/admin-content-studio";
import { AnatomyVisualizer } from "@/components/fitness/anatomy-visualizer";
import { KindleSpeechifyReader } from "@/components/fitness/kindle-speechify-reader";
import { YoutubeStudioPlayer } from "@/components/fitness/youtube-studio-player";
import {
  AuthApiClientError,
  logoutWithApi,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";
import {
  fetchFitnessLessonDetail,
  fetchFitnessLessons,
  fetchFitnessOverview,
  upsertFitnessLessonProgress,
} from "@/lib/fitness-api";

type WorkspaceTab = "explore" | "studio" | "admin";

function masteryBadgeMeta(
  status: FitnessMasteryStatus,
  lang: FitnessLanguage,
): { label: string; classes: string } {
  switch (status) {
    case "MASTERED":
      return {
        label: lang === "hi" ? "सिद्ध (Mastered)" : "Mastered",
        classes: "border-emerald-400/45 bg-emerald-500/15 text-emerald-200",
      };
    case "IN_PROGRESS":
      return {
        label: lang === "hi" ? "अभ्यास जारी (In Progress)" : "In Progress",
        classes: "border-amber-400/45 bg-amber-500/15 text-amber-200",
      };
    case "NOT_STARTED":
      return {
        label: lang === "hi" ? "आरंभ करें (Not Started)" : "Not Started",
        classes: "border-stone-700 bg-stone-900/90 text-stone-400",
      };
  }
}

function difficultyBadgeClasses(difficulty: FitnessDifficulty): string {
  switch (difficulty) {
    case "BEGINNER":
      return "border-teal-400/35 bg-teal-500/10 text-teal-200";
    case "INTERMEDIATE":
      return "border-amber-400/35 bg-amber-500/10 text-amber-200";
    case "ADVANCED":
      return "border-rose-400/35 bg-rose-500/10 text-rose-200";
  }
}

export default function FitnessWorkspacePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<CurrentUserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [forbiddenState, setForbiddenState] = useState<{
    code: string;
    message: string;
  } | null>(null);

  // Studio data state
  const [overview, setOverview] = useState<FitnessOverviewResponse | null>(null);
  const [allLessons, setAllLessons] = useState<FitnessLessonCard[]>([]);
  const [activeLesson, setActiveLesson] = useState<FitnessLessonDetail | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);

  // UI & Filter state
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("explore");
  const [language, setLanguage] = useState<FitnessLanguage>("hi");
  const [theaterMode, setTheaterMode] = useState(false);

  const [selectedDiscipline, setSelectedDiscipline] = useState<FitnessDiscipline | "ALL">("ALL");
  const [selectedStyle, setSelectedStyle] = useState<string>("ALL");
  const [selectedDifficulty, setSelectedDifficulty] = useState<FitnessDifficulty | "ALL">("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Practice logger state inside Interactive Lesson Studio
  const [logMinutes, setLogMinutes] = useState<string>("15");
  const [journalNotes, setJournalNotes] = useState<string>("");
  const [savingProgress, setSavingProgress] = useState(false);
  const [progressNotice, setProgressNotice] = useState<string | null>(null);

  const isAdminOrOwner = useMemo(() => {
    if (!profile) {
      return false;
    }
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
    setSyncing(true);
    try {
      const [overviewRes, lessonsRes] = await Promise.all([
        fetchFitnessOverview(),
        fetchFitnessLessons(),
      ]);
      setOverview(overviewRes);
      setAllLessons(lessonsRes.lessons);
      setForbiddenState(null);

      // Adopt preferredLanguage from most recent user progress if present
      const firstPref = overviewRes.continuePracticing[0]?.userProgress?.preferredLanguage;
      if (firstPref) {
        setLanguage(firstPref);
      }
    } catch (error) {
      if (!handleApiEntitlementOrAuthError(error)) {
        throw error;
      }
    } finally {
      setSyncing(false);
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
        error instanceof Error
          ? error.message
          : `Unable to initialize ${FITNESS_STUDIO_TITLE}.`,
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
        if (detail.userProgress?.preferredLanguage) {
          setLanguage(detail.userProgress.preferredLanguage);
        }
        setActiveTab("studio");
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch (error) {
        if (!handleApiEntitlementOrAuthError(error)) {
          setProgressNotice(
            error instanceof Error ? error.message : "Failed to load interactive lesson.",
          );
        }
      } finally {
        setLoadingLesson(false);
      }
    },
    [handleApiEntitlementOrAuthError],
  );

  async function handleProgressUpdate(options: {
    status?: FitnessMasteryStatus;
    incrementPractice?: boolean;
    practiceMinutes?: number;
    saveNotes?: boolean;
    nextLanguage?: FitnessLanguage;
  }): Promise<void> {
    if (!activeLesson) {
      return;
    }
    setSavingProgress(true);
    setProgressNotice(null);
    try {
      await upsertFitnessLessonProgress(activeLesson.id, {
        ...(options.status ? { status: options.status } : {}),
        incrementPractice: options.incrementPractice ?? false,
        practiceMinutes: options.practiceMinutes ?? 0,
        preferredLanguage: options.nextLanguage ?? language,
        ...(options.saveNotes ? { notes: journalNotes.trim() || null } : {}),
      });

      const [refreshedDetail] = await Promise.all([
        fetchFitnessLessonDetail(activeLesson.id),
        loadStudioCatalog(),
      ]);
      setActiveLesson(refreshedDetail);
      setJournalNotes(refreshedDetail.userProgress?.notes ?? "");

      setProgressNotice(
        options.incrementPractice
          ? language === "hi"
            ? `अभ्यास सत्र दर्ज किया गया (+${options.practiceMinutes ?? 0} मिनट)।`
            : `Logged practice session (+${options.practiceMinutes ?? 0} min).`
          : language === "hi"
            ? "मास्टरी प्रगति सुरक्षित की गई।"
            : "Mastery progress saved.",
      );
    } catch (error) {
      if (!handleApiEntitlementOrAuthError(error)) {
        setProgressNotice(
          error instanceof Error ? error.message : "Unable to save lesson progress.",
        );
      }
    } finally {
      setSavingProgress(false);
    }
  }

  async function handleSignOut(): Promise<void> {
    await logoutWithApi();
    router.replace("/login");
  }

  // Dynamic Filter Options derived from catalog
  const availableStyles = useMemo(() => {
    const set = new Set<string>();
    for (const l of allLessons) {
      if (selectedDiscipline === "ALL" || l.discipline === selectedDiscipline) {
        set.add(l.style);
      }
    }
    return Array.from(set).sort();
  }, [allLessons, selectedDiscipline]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const l of allLessons) {
      if (selectedDiscipline === "ALL" || l.discipline === selectedDiscipline) {
        set.add(l.category);
      }
    }
    return Array.from(set).sort();
  }, [allLessons, selectedDiscipline]);

  const filteredPaths = useMemo((): FitnessPathSummary[] => {
    const paths = overview?.paths ?? [];
    const q = searchQuery.trim().toLowerCase();

    return paths.filter((path) => {
      if (selectedDiscipline !== "ALL" && path.discipline !== selectedDiscipline) {
        return false;
      }
      if (
        selectedStyle !== "ALL" &&
        path.style.toLowerCase() !== selectedStyle.toLowerCase() &&
        !path.steps.some((s) => s.style.toLowerCase() === selectedStyle.toLowerCase())
      ) {
        return false;
      }
      if (
        selectedDifficulty !== "ALL" &&
        path.difficulty !== selectedDifficulty &&
        !path.steps.some((s) => s.difficulty === selectedDifficulty)
      ) {
        return false;
      }
      if (
        selectedCategory !== "ALL" &&
        !path.steps.some((s) => s.category.toLowerCase() === selectedCategory.toLowerCase())
      ) {
        return false;
      }
      if (q) {
        const hay = [
          path.titleEn,
          path.titleHi,
          path.descriptionEn,
          path.descriptionHi,
          path.style,
          ...path.steps.flatMap((s) => [
            s.titleEn,
            s.titleHi,
            s.sanskritOrAltName ?? "",
            s.category,
          ]),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [
    overview?.paths,
    searchQuery,
    selectedCategory,
    selectedDifficulty,
    selectedDiscipline,
    selectedStyle,
  ]);

  const filteredLessons = useMemo((): FitnessLessonCard[] => {
    const q = searchQuery.trim().toLowerCase();
    return allLessons.filter((lesson) => {
      if (selectedDiscipline !== "ALL" && lesson.discipline !== selectedDiscipline) {
        return false;
      }
      if (selectedStyle !== "ALL" && lesson.style.toLowerCase() !== selectedStyle.toLowerCase()) {
        return false;
      }
      if (selectedDifficulty !== "ALL" && lesson.difficulty !== selectedDifficulty) {
        return false;
      }
      if (
        selectedCategory !== "ALL" &&
        lesson.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = [
          lesson.titleEn,
          lesson.titleHi,
          lesson.subtitleEn,
          lesson.subtitleHi,
          lesson.sanskritOrAltName ?? "",
          lesson.style,
          lesson.category,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [
    allLessons,
    searchQuery,
    selectedCategory,
    selectedDifficulty,
    selectedDiscipline,
    selectedStyle,
  ]);

  if (initializing) {
    return (
      <main className="mx-auto flex min-h-screen max-w-6xl items-center justify-center bg-[#0C0F14] px-6 text-stone-100">
        <div className="rounded-2xl border border-stone-800 bg-stone-900/70 px-6 py-4 text-sm text-stone-300">
          Verifying <code className="font-mono text-amber-300">@RequireModule(&apos;fitness&apos;)</code>{" "}
          entitlement &amp; loading {FITNESS_STUDIO_TITLE}...
        </div>
      </main>
    );
  }

  if (fatalError || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center bg-[#0C0F14] px-6 text-stone-100">
        <div className="rounded-3xl border border-rose-500/30 bg-rose-950/30 p-6">
          <h1 className="text-lg font-semibold text-rose-200">{FITNESS_STUDIO_TITLE}</h1>
          <p className="mt-2 text-xs text-rose-200/80">
            {fatalError ?? "Unable to verify authenticated session."}
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => void initializeWorkspace()}
              className="rounded-full border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
            >
              Retry
            </button>
            <Link
              href="/dashboard"
              className="rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-300"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#0C0F14] text-stone-100">
      {/* Top Glo-Style Studio Header */}
      <header className="sticky top-0 z-30 border-b border-stone-800/90 bg-[#0C0F14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-xs font-bold tracking-wide text-amber-200 transition hover:bg-amber-500/20"
            >
              ScientistShield
            </Link>
            <span className="text-xs text-stone-600">/</span>
            <span className="font-serif text-base font-bold text-white">
              {FITNESS_STUDIO_TITLE}
            </span>
            <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 font-mono text-[11px] text-teal-300">
              Schema: fitness
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Global Hindi / English Switcher */}
            <div className="inline-flex rounded-full border border-stone-700 bg-stone-900 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLanguage("hi")}
                className={`rounded-full px-3 py-1 transition ${
                  language === "hi"
                    ? "bg-amber-400 text-stone-950"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-full px-3 py-1 transition ${
                  language === "en"
                    ? "bg-amber-400 text-stone-950"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                English
              </button>
            </div>

            <Link
              href="/fitness"
              className="rounded-full border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-medium text-stone-300 transition hover:border-amber-400/50 hover:text-white"
            >
              {language === "hi" ? "पब्लिक शोकेस" : "Public Showcase"}
            </Link>

            <div className="rounded-full border border-stone-800 bg-stone-950/80 px-3 py-1 text-xs text-stone-300">
              {profile.displayName}{" "}
              <span className="font-mono text-[11px] text-amber-300">({profile.role})</span>
            </div>

            <button
              type="button"
              onClick={() => void loadStudioCatalog()}
              disabled={syncing || Boolean(forbiddenState)}
              className="rounded-full border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-medium text-stone-300 transition hover:border-stone-500 hover:text-white disabled:opacity-50"
            >
              {syncing ? "Syncing..." : "Refresh"}
            </button>

            <Link
              href="/dashboard"
              className="rounded-full border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-medium text-stone-200 transition hover:bg-stone-800"
            >
              &larr; Dashboard
            </Link>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Clean 403 Forbidden Entitlement Handling */}
        {forbiddenState ? (
          <section
            data-testid="fitness-entitlement-locked"
            className="mx-auto my-12 max-w-2xl rounded-3xl border border-amber-500/40 bg-stone-900/75 p-8 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
                🔒
              </span>
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
                  HTTP 403 Forbidden • {forbiddenState.code}
                </span>
                <h1 className="text-xl font-bold text-white">
                  {FITNESS_STUDIO_TITLE} Not Entitled
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-stone-300">{forbiddenState.message}</p>

            <div className="mt-5 rounded-2xl border border-stone-800 bg-stone-950/80 p-4 font-mono text-xs text-stone-400">
              <div>Account: {profile.email}</div>
              <div className="mt-1">
                Tenant: {profile.tenant.name} ({profile.tenant.slug})
              </div>
              <div className="mt-1">
                Enforced Guard:{" "}
                <span className="text-amber-300">
                  JwtAuthGuard + ModuleEntitlementGuard (@RequireModule(&apos;fitness&apos;))
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="rounded-full bg-amber-400 px-5 py-2 text-xs font-bold text-stone-950 transition hover:bg-amber-300"
              >
                Return to Workspace Dashboard
              </Link>
              <Link
                href="/fitness"
                className="rounded-full border border-stone-700 bg-stone-900 px-5 py-2 text-xs font-semibold text-stone-200 transition hover:bg-stone-800"
              >
                View Public Fitness Showcase
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* Studio Overview KPI Cards */}
            <section aria-label="Studio Practice Summary" className="mb-7">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <article className="rounded-3xl border border-stone-800 bg-stone-900/55 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "कुल अभ्यास सत्र" : "Practice Sessions"}
                    </span>
                    <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      {overview?.metrics.currentStreakDays ?? 0}d streak
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="font-serif text-3xl font-bold text-white">
                      {overview?.metrics.totalPracticeSessions ?? 0}
                    </span>
                    <span className="text-xs text-stone-400">
                      {language === "hi" ? "सत्र" : "sessions"}
                    </span>
                  </div>
                </article>

                <article className="rounded-3xl border border-stone-800 bg-stone-900/55 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "सचेत अभ्यास समय" : "Mindful Practice Time"}
                    </span>
                    <span className="rounded-full border border-teal-400/35 bg-teal-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-teal-200">
                      Studio Log
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="font-serif text-3xl font-bold text-teal-200">
                      {overview?.metrics.totalPracticeMinutes ?? 0}
                    </span>
                    <span className="text-xs text-stone-400">
                      {language === "hi" ? "मिनट" : "minutes"}
                    </span>
                  </div>
                </article>

                <article className="rounded-3xl border border-stone-800 bg-stone-900/55 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "सिद्ध आसन एवं कौशल" : "Mastered Poses & Skills"}
                    </span>
                    <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                      {overview?.metrics.inProgressCount ?? 0} active
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="font-serif text-3xl font-bold text-emerald-300">
                      {overview?.metrics.masteredCount ?? 0}
                    </span>
                    <span className="text-xs text-stone-400">
                      / {overview?.metrics.totalLessonsCount ?? 0}
                    </span>
                  </div>
                </article>

                <article className="rounded-3xl border border-stone-800 bg-stone-900/55 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "प्रगति पथ (Paths)" : "Progression Journeys"}
                    </span>
                    <span className="rounded-full border border-indigo-400/35 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-200">
                      {overview?.paths.length ?? 0} available
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="font-serif text-3xl font-bold text-indigo-200">
                      {overview?.metrics.activePathsCount ?? 0}
                    </span>
                    <span className="text-xs text-stone-400">
                      {language === "hi" ? "सक्रिय यात्राएँ" : "started"}
                    </span>
                  </div>
                </article>
              </div>
            </section>

            {/* Primary Workspace Mode Switcher */}
            <nav
              aria-label="Fitness Studio Views"
              className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-4"
            >
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="tab-explore-paths"
                  onClick={() => setActiveTab("explore")}
                  className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                    activeTab === "explore"
                      ? "bg-amber-400 text-stone-950 shadow"
                      : "border border-stone-800 bg-stone-900 text-stone-300 hover:border-stone-600"
                  }`}
                >
                  {language === "hi"
                    ? "प्रगति वृक्ष एवं अभ्यास लाइब्रेरी"
                    : "Progressions & Studio Library"}
                </button>

                <button
                  type="button"
                  data-testid="tab-lesson-studio"
                  onClick={() => {
                    if (activeLesson) {
                      setActiveTab("studio");
                    } else if (overview?.continuePracticing[0]) {
                      void openLessonStudio(overview.continuePracticing[0].id);
                    } else if (allLessons[0]) {
                      void openLessonStudio(allLessons[0].id);
                    }
                  }}
                  className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                    activeTab === "studio"
                      ? "bg-teal-400 text-stone-950 shadow"
                      : "border border-stone-800 bg-stone-900 text-stone-300 hover:border-stone-600"
                  }`}
                >
                  {loadingLesson
                    ? language === "hi"
                      ? "लोड हो रहा है..."
                      : "Opening Studio..."
                    : language === "hi"
                      ? "इंटरैक्टिव लेसन स्टूडियो (Kindle + 3D Anatomy)"
                      : "Interactive Lesson Studio"}
                </button>

                {isAdminOrOwner && (
                  <button
                    type="button"
                    data-testid="tab-admin-studio"
                    onClick={() => setActiveTab("admin")}
                    className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                      activeTab === "admin"
                        ? "bg-indigo-400 text-stone-950 shadow"
                        : "border border-indigo-500/35 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20"
                    }`}
                  >
                    {language === "hi" ? "✦ एडमिन कंटेंट स्टूडियो" : "✦ Admin Studio"}
                  </button>
                )}
              </div>

              {activeLesson && activeTab !== "studio" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("studio")}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200"
                >
                  {language === "hi" ? "वर्तमान आसन पर लौटें: " : "Resume Open Lesson: "}
                  <span className="underline">
                    {language === "hi" ? activeLesson.titleHi : activeLesson.titleEn}
                  </span>{" "}
                  &rarr;
                </button>
              )}
            </nav>

            {/* ============================================================== */}
            {/* VIEW 1: EXPLORE PROGRESSIONS & FILTERABLE STUDIO CATALOG       */}
            {/* ============================================================== */}
            {activeTab === "explore" && (
              <div className="space-y-10">
                {/* Discipline Sub-Module Switcher Cards */}
                <section aria-label="Discipline Sub-Module Switcher">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        {
                          key: "ALL" as const,
                          titleEn: "All Disciplines",
                          titleHi: "संपूर्ण स्टूडियो",
                          subEn: "Yoga • Calisthenics • Meditation",
                          subHi: "योग • कैलिस्थेनिक्स • ध्यान",
                          count: allLessons.length,
                        },
                        {
                          key: "YOGA" as const,
                          titleEn: "Yoga",
                          titleHi: "हठ योग (Yoga)",
                          subEn: "Primary Poses to Shirshasana",
                          subHi: "प्राथमिक आसन से शीर्षासन",
                          count: overview?.disciplineCounts.YOGA ?? 0,
                        },
                        {
                          key: "CALISTHENICS" as const,
                          titleEn: "Calisthenics",
                          titleHi: "कैलिस्थेनिक्स",
                          subEn: "Hollow Body to Handstand",
                          subHi: "स्कैपुला से हैंडस्टैंड",
                          count: overview?.disciplineCounts.CALISTHENICS ?? 0,
                        },
                        {
                          key: "MEDITATION" as const,
                          titleEn: "Meditation",
                          titleHi: "प्राणायाम एवं ध्यान",
                          subEn: "Nadi Shodhana & Soham Dhyana",
                          subHi: "नाड़ी शोधन एवं सोऽहम्",
                          count: overview?.disciplineCounts.MEDITATION ?? 0,
                        },
                      ] as const
                    ).map((item) => {
                      const selected = selectedDiscipline === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          data-testid={`discipline-tab-${item.key.toLowerCase()}`}
                          onClick={() => {
                            setSelectedDiscipline(item.key);
                            setSelectedStyle("ALL");
                            setSelectedCategory("ALL");
                          }}
                          className={`flex flex-col justify-between rounded-3xl border p-5 text-left transition ${
                            selected
                              ? "border-amber-400 bg-gradient-to-br from-amber-500/20 to-stone-900 shadow-lg"
                              : "border-stone-800 bg-stone-900/50 hover:border-stone-600"
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="font-serif text-lg font-bold text-white">
                              {language === "hi" ? item.titleHi : item.titleEn}
                            </span>
                            <span className="rounded-full border border-stone-700 bg-stone-950 px-2.5 py-0.5 font-mono text-xs text-amber-200">
                              {item.count}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-stone-400">
                            {language === "hi" ? item.subHi : item.subEn}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Smart Filter Bar */}
                <section
                  aria-label="Smart Filter Bar"
                  className="grid gap-3 rounded-3xl border border-stone-800 bg-stone-900/60 p-4 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "आसन या कौशल खोजें" : "Search Pose, Sanskrit or Skill"}
                    </label>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        language === "hi"
                          ? "उदा., शीर्षासन, Dolphin, Handstand, नाड़ी शोधन..."
                          : "e.g., Shirshasana, Dolphin, Handstand, Pranayama..."
                      }
                      className="mt-1 w-full rounded-2xl border border-stone-700 bg-stone-950 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "शैली (Style)" : "Style"}
                    </label>
                    <select
                      value={selectedStyle}
                      onChange={(e) => setSelectedStyle(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="ALL">{language === "hi" ? "सभी शैलियाँ" : "All Styles"}</option>
                      {availableStyles.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "स्तर (Difficulty)" : "Difficulty"}
                    </label>
                    <select
                      value={selectedDifficulty}
                      onChange={(e) =>
                        setSelectedDifficulty(e.target.value as FitnessDifficulty | "ALL")
                      }
                      className="mt-1 w-full rounded-2xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="ALL">{language === "hi" ? "सभी स्तर" : "All Levels"}</option>
                      {FITNESS_DIFFICULTIES.map((diff) => (
                        <option key={diff} value={diff}>
                          {diff}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      {language === "hi" ? "श्रेणी (Focus)" : "Category / Focus"}
                    </label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="ALL">{language === "hi" ? "सभी श्रेणियाँ" : "All Focus Areas"}</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </section>

                {/* Continue Practicing Shelf */}
                {overview && overview.continuePracticing.length > 0 && selectedDiscipline === "ALL" && !searchQuery && (
                  <section aria-label="Continue Practicing">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-serif text-xl font-bold text-white">
                        {language === "hi" ? "अभ्यास जारी रखें" : "Continue Your Practice"}
                      </h2>
                      <span className="text-xs text-stone-400">
                        {language === "hi"
                          ? "स्टूडियो खोलने के लिए किसी भी कार्ड पर क्लिक करें"
                          : "Click any session to open Interactive Studio"}
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {overview.continuePracticing.map((item) => {
                        const status = item.userProgress?.status ?? "NOT_STARTED";
                        const badge = masteryBadgeMeta(status, language);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => void openLessonStudio(item.id)}
                            className="flex flex-col justify-between rounded-3xl border border-stone-800 bg-stone-900/65 p-5 text-left transition hover:border-amber-400/50 hover:bg-stone-900"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-bold text-amber-300">
                                  {item.discipline} • {item.style}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                                >
                                  {badge.label}
                                </span>
                              </div>
                              <h3 className="mt-2.5 font-serif text-base font-bold text-white">
                                {language === "hi" ? item.titleHi : item.titleEn}
                              </h3>
                              <p className="mt-1 line-clamp-2 text-xs text-stone-400">
                                {language === "hi" ? item.subtitleHi : item.subtitleEn}
                              </p>
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t border-stone-800 pt-3 text-xs">
                              <span className="font-mono text-stone-400">
                                {item.durationMinutes} min
                              </span>
                              <span className="font-semibold text-amber-300">
                                {language === "hi" ? "स्टूडियो खोलें →" : "Open Studio →"}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Visual Progression Path Trees (Primary Pose -> Intermediate Steps -> Mastery Goal) */}
                <section aria-label="Visual Progression Path Trees" className="space-y-7">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-white">
                      {language === "hi"
                        ? "संरचित प्रगति पथ (प्राथमिक आसन → मध्यवर्ती चरण → लक्ष्य सिद्धि)"
                        : "Guided Progression Trees (Primary Pose → Intermediate Steps → Mastery)"}
                    </h2>
                    <p className="mt-1 text-xs text-stone-400">
                      {language === "hi"
                        ? "प्रत्येक चरण अपने पूर्व-आवश्यक आधार आसन से जुड़ा है ताकि चोट-मुक्त और प्रामाणिक प्रगति सुनिश्चित हो।"
                        : "Each stage links explicitly to its foundational prerequisite pose or skill inside the isolated fitness schema."}
                    </p>
                  </div>

                  {filteredPaths.map((path) => (
                    <article
                      key={path.id}
                      data-testid={`progression-path-${path.slug}`}
                      className="rounded-3xl border border-stone-800 bg-stone-900/50 p-6 shadow-xl"
                    >
                      <div className="flex flex-col gap-4 border-b border-stone-800/80 pb-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="max-w-3xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold text-amber-200">
                              {path.discipline} • {path.style}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${difficultyBadgeClasses(
                                path.difficulty,
                              )}`}
                            >
                              {path.difficulty}
                            </span>
                            <span className="font-mono text-xs text-stone-400">
                              {path.estimatedWeeks}{" "}
                              {language === "hi" ? "सप्ताह" : "weeks"} • {path.lessonCount}{" "}
                              {language === "hi" ? "चरण" : "steps"}
                            </span>
                          </div>
                          <h3 className="mt-2 font-serif text-2xl font-bold text-white">
                            {language === "hi" ? path.titleHi : path.titleEn}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-stone-300">
                            {language === "hi" ? path.descriptionHi : path.descriptionEn}
                          </p>
                        </div>

                        {/* Completion Progress Meter */}
                        <div className="min-w-[210px] rounded-2xl border border-stone-800 bg-stone-950/80 p-4">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-stone-400">
                              {language === "hi" ? "मास्टरी पूर्णता" : "Path Mastery"}
                            </span>
                            <span className="font-mono font-bold text-emerald-300">
                              {path.completionPercent}% ({path.masteredCount}/{path.lessonCount})
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                              style={{ width: `${path.completionPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Ordered Progression Steps */}
                      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {path.steps.map((step, idx) => {
                          const status = step.userProgress?.status ?? "NOT_STARTED";
                          const badge = masteryBadgeMeta(status, language);
                          const isPrimary = idx === 0;
                          const isMasteryTarget = idx === path.steps.length - 1 && path.steps.length > 1;

                          return (
                            <div
                              key={step.id}
                              onClick={() => void openLessonStudio(step.id)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  void openLessonStudio(step.id);
                                }
                              }}
                              role="button"
                              tabIndex={0}
                              data-testid={`lesson-step-card-${step.slug}`}
                              className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition ${
                                status === "MASTERED"
                                  ? "border-emerald-500/35 bg-emerald-950/15 hover:border-emerald-400"
                                  : isMasteryTarget
                                    ? "border-amber-400/40 bg-gradient-to-b from-amber-500/10 to-stone-950/90 hover:border-amber-300"
                                    : "border-stone-800 bg-stone-950/75 hover:border-amber-400/50"
                              }`}
                            >
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="font-mono text-[11px] font-bold text-amber-300">
                                    {isPrimary
                                      ? language === "hi"
                                        ? "चरण 1 • प्राथमिक आसन"
                                        : "Step 1 • Primary Pose"
                                      : isMasteryTarget
                                        ? language === "hi"
                                          ? `चरण ${step.stepOrder} • लक्ष्य सिद्धि`
                                          : `Step ${step.stepOrder} • Mastery Goal`
                                        : language === "hi"
                                          ? `चरण ${step.stepOrder} • प्रगति`
                                          : `Step ${step.stepOrder} • Progression`}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                                  >
                                    {badge.label}
                                  </span>
                                </div>

                                <h4 className="mt-2.5 font-serif text-base font-bold text-white group-hover:text-amber-200">
                                  {language === "hi" ? step.titleHi : step.titleEn}
                                </h4>
                                {step.sanskritOrAltName && (
                                  <p className="mt-0.5 truncate text-[11px] text-amber-200/75">
                                    {step.sanskritOrAltName}
                                  </p>
                                )}
                                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-stone-400">
                                  {language === "hi" ? step.subtitleHi : step.subtitleEn}
                                </p>
                              </div>

                              <div className="mt-4 space-y-2 border-t border-stone-800/80 pt-3 text-[11px]">
                                {step.primaryPrerequisite ? (
                                  <div className="truncate text-stone-400">
                                    {language === "hi" ? "आधार: " : "Prereq: "}
                                    <span className="text-stone-200">
                                      {language === "hi"
                                        ? step.primaryPrerequisite.titleHi
                                        : step.primaryPrerequisite.titleEn}
                                    </span>
                                  </div>
                                ) : (
                                  <div className="text-teal-300">
                                    {language === "hi"
                                      ? "✦ आधारभूत प्रवेश आसन"
                                      : "✦ Entry Foundation Pose"}
                                  </div>
                                )}

                                <div className="flex items-center justify-between text-stone-400">
                                  <span className="font-mono">
                                    {step.durationMinutes}m • {step.difficulty}
                                  </span>
                                  <span className="font-semibold text-amber-300">
                                    {language === "hi" ? "अभ्यास करें →" : "Practice →"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  ))}
                </section>

                {/* Filtered Studio Lesson Catalog Grid (includes standalone or custom workspace lessons) */}
                <section aria-label="Filtered Studio Catalog">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-serif text-xl font-bold text-white">
                      {language === "hi"
                        ? `संपूर्ण सत्र सूची (${filteredLessons.length})`
                        : `Filtered Studio Sessions (${filteredLessons.length})`}
                    </h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredLessons.map((lesson) => {
                      const status = lesson.userProgress?.status ?? "NOT_STARTED";
                      const badge = masteryBadgeMeta(status, language);
                      return (
                        <article
                          key={lesson.id}
                          className="flex flex-col justify-between rounded-3xl border border-stone-800 bg-stone-900/50 p-5 transition hover:border-stone-600"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[11px] text-amber-300">
                                {lesson.discipline} • {lesson.style} • {lesson.category}
                              </span>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <h3 className="mt-2 font-serif text-lg font-bold text-white">
                              {language === "hi" ? lesson.titleHi : lesson.titleEn}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-stone-400">
                              {language === "hi" ? lesson.subtitleHi : lesson.subtitleEn}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-stone-800 pt-3">
                            <span className="font-mono text-xs text-stone-400">
                              {lesson.durationMinutes} min • {lesson.difficulty}
                            </span>
                            <button
                              type="button"
                              onClick={() => void openLessonStudio(lesson.id)}
                              className="rounded-full bg-amber-400 px-4 py-1.5 text-xs font-bold text-stone-950 transition hover:bg-amber-300"
                            >
                              {language === "hi" ? "लेसन खोलें" : "Open Studio"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* ============================================================== */}
            {/* VIEW 2: INTERACTIVE LESSON STUDIO (VIDEO + KINDLE + ANATOMY)   */}
            {/* ============================================================== */}
            {activeTab === "studio" && activeLesson && (
              <div data-testid="interactive-lesson-studio" className="space-y-7">
                {/* Lesson Header + Ordered Path Ladder */}
                <section className="rounded-3xl border border-stone-800 bg-stone-900/60 p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("explore")}
                        className="text-xs font-semibold text-amber-300 hover:text-amber-200"
                      >
                        &larr;{" "}
                        {language === "hi"
                          ? "सभी प्रगति वृक्षों पर वापस जाएँ"
                          : "Back to All Progression Trees"}
                      </button>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-xs font-bold text-amber-200">
                          {activeLesson.discipline} • {activeLesson.style}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${difficultyBadgeClasses(
                            activeLesson.difficulty,
                          )}`}
                        >
                          {activeLesson.difficulty}
                        </span>
                        <span className="rounded-full border border-stone-700 bg-stone-950 px-3 py-0.5 font-mono text-xs text-stone-300">
                          Step {activeLesson.stepOrder} • {activeLesson.durationMinutes} min
                        </span>
                      </div>

                      <h1 className="mt-3 font-serif text-3xl font-bold text-white">
                        {language === "hi" ? activeLesson.titleHi : activeLesson.titleEn}
                      </h1>
                      {activeLesson.sanskritOrAltName && (
                        <p className="mt-1 text-sm font-medium text-amber-200/90">
                          {activeLesson.sanskritOrAltName}
                        </p>
                      )}
                      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-stone-300">
                        {language === "hi" ? activeLesson.subtitleHi : activeLesson.subtitleEn}
                      </p>
                    </div>

                    {/* Current User Mastery Pill */}
                    <div className="rounded-2xl border border-stone-800 bg-stone-950/85 p-4 text-right">
                      <div className="text-[11px] uppercase tracking-wider text-stone-400">
                        {language === "hi" ? "आपकी वर्तमान स्थिति" : "Your Mastery Status"}
                      </div>
                      <div className="mt-1.5">
                        <span
                          className={`inline-block rounded-full border px-3.5 py-1 text-xs font-bold ${
                            masteryBadgeMeta(
                              activeLesson.userProgress?.status ?? "NOT_STARTED",
                              language,
                            ).classes
                          }`}
                        >
                          {
                            masteryBadgeMeta(
                              activeLesson.userProgress?.status ?? "NOT_STARTED",
                              language,
                            ).label
                          }
                        </span>
                      </div>
                      <div className="mt-2 font-mono text-[11px] text-stone-400">
                        {activeLesson.userProgress?.practiceCount ?? 0}{" "}
                        {language === "hi" ? "सत्र" : "sessions"} •{" "}
                        {activeLesson.userProgress?.totalPracticeMinutes ?? 0}{" "}
                        {language === "hi" ? "मिनट" : "min"}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Path Step Ladder */}
                  {activeLesson.pathSteps.length > 1 && (
                    <div className="mt-5 border-t border-stone-800 pt-4">
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        {language === "hi" ? "पथ के क्रमिक चरण: " : "Progression Journey: "}
                        <span className="text-stone-200">
                          {language === "hi"
                            ? activeLesson.pathTitleHi
                            : activeLesson.pathTitleEn}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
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
                              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                                isCurrent
                                  ? "border-amber-400 bg-amber-400 text-stone-950 shadow"
                                  : step.masteryStatus === "MASTERED"
                                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400"
                                    : "border-stone-700 bg-stone-950 text-stone-300 hover:border-stone-500"
                              }`}
                            >
                              {step.stepOrder}.{" "}
                              {language === "hi" ? step.titleHi : step.titleEn}
                              {step.masteryStatus === "MASTERED" ? " ✓" : ""}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>

                {/* Studio Split / Theater Grid: Clean YouTube IFrame + Kindle/Speechify Reader */}
                <div
                  className={`grid gap-6 ${
                    theaterMode ? "grid-cols-1" : "lg:grid-cols-12"
                  }`}
                >
                  <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
                    <YoutubeStudioPlayer
                      youtubeVideoId={activeLesson.youtubeVideoId}
                      title={language === "hi" ? activeLesson.titleHi : activeLesson.titleEn}
                      sanskritOrAltName={activeLesson.sanskritOrAltName}
                      discipline={activeLesson.discipline}
                      style={activeLesson.style}
                      durationMinutes={activeLesson.durationMinutes}
                      isTheaterMode={theaterMode}
                      onToggleTheaterMode={() => setTheaterMode((v) => !v)}
                      language={language}
                    />
                  </div>

                  <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
                    <KindleSpeechifyReader
                      sectionsEn={activeLesson.readerSectionsEn}
                      sectionsHi={activeLesson.readerSectionsHi}
                      language={language}
                      onLanguageChange={(nextLang) => {
                        setLanguage(nextLang);
                        void handleProgressUpdate({ nextLanguage: nextLang });
                      }}
                      audioUrlEn={activeLesson.audioUrlEn}
                      audioUrlHi={activeLesson.audioUrlHi}
                      lessonTitleEn={activeLesson.titleEn}
                      lessonTitleHi={activeLesson.titleHi}
                    />
                  </div>
                </div>

                {/* Lower Studio Grid: 2D/3D Anatomy Visualizer + Prerequisite Chain & Mastery Logger */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <AnatomyVisualizer
                      primaryMuscles={activeLesson.targetMusclesPrimary}
                      secondaryMuscles={activeLesson.targetMusclesSecondary}
                      targetOrgans={activeLesson.targetOrgans}
                      anatomyImageUrl={activeLesson.anatomyImageUrl}
                      language={language}
                    />
                  </div>

                  <div className="space-y-6 lg:col-span-5">
                    {/* Prerequisite & Next Progression Navigation Cards */}
                    <section className="rounded-3xl border border-stone-800 bg-stone-900/60 p-6">
                      <h3 className="text-xs font-bold uppercase tracking-widest text-amber-300">
                        {language === "hi"
                          ? "आसन प्रगति श्रृंखला (Progression Chain)"
                          : "Prerequisite & Next Step Chain"}
                      </h3>

                      <div className="mt-4 space-y-3">
                        {activeLesson.primaryPrerequisite ? (
                          <button
                            type="button"
                            onClick={() =>
                              void openLessonStudio(activeLesson.primaryPrerequisite!.id)
                            }
                            className="w-full rounded-2xl border border-stone-800 bg-stone-950/80 p-4 text-left transition hover:border-amber-400/50"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-stone-400">
                                &larr;{" "}
                                {language === "hi"
                                  ? "आधारभूत पूर्व-आवश्यक आसन"
                                  : "Primary Prerequisite Pose"}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  masteryBadgeMeta(
                                    activeLesson.primaryPrerequisite.masteryStatus,
                                    language,
                                  ).classes
                                }`}
                              >
                                {
                                  masteryBadgeMeta(
                                    activeLesson.primaryPrerequisite.masteryStatus,
                                    language,
                                  ).label
                                }
                              </span>
                            </div>
                            <div className="mt-1 font-serif text-sm font-bold text-white">
                              Step {activeLesson.primaryPrerequisite.stepOrder}:{" "}
                              {language === "hi"
                                ? activeLesson.primaryPrerequisite.titleHi
                                : activeLesson.primaryPrerequisite.titleEn}
                            </div>
                          </button>
                        ) : (
                          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-4 text-xs text-emerald-200">
                            {language === "hi"
                              ? "✦ यह इस यात्रा का प्राथमिक आधार आसन (Primary Foundation Pose) है।"
                              : "✦ This is the Primary Foundation Pose for this progression."}
                          </div>
                        )}

                        {activeLesson.nextProgressionStep ? (
                          <button
                            type="button"
                            onClick={() =>
                              void openLessonStudio(activeLesson.nextProgressionStep!.id)
                            }
                            className="w-full rounded-2xl border border-teal-500/30 bg-teal-950/20 p-4 text-left transition hover:border-teal-400"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-teal-300">
                                {language === "hi"
                                  ? "अगला प्रगति चरण"
                                  : "Next Progression Step"}{" "}
                                &rarr;
                              </span>
                              <span className="font-mono text-stone-400">
                                {activeLesson.nextProgressionStep.durationMinutes} min
                              </span>
                            </div>
                            <div className="mt-1 font-serif text-sm font-bold text-white">
                              Step {activeLesson.nextProgressionStep.stepOrder}:{" "}
                              {language === "hi"
                                ? activeLesson.nextProgressionStep.titleHi
                                : activeLesson.nextProgressionStep.titleEn}
                            </div>
                          </button>
                        ) : (
                          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-200">
                            {language === "hi"
                              ? "★ यह इस प्रगति पथ का शिखर लक्ष्य सिद्धि आसन (Target Mastery Pose) है।"
                              : "★ This is the Target Mastery Pose of this progression path."}
                          </div>
                        )}
                      </div>
                    </section>

                    {/* Practice Logger, Mastery Status & Personal Practice Journal */}
                    <section
                      data-testid="mastery-practice-tracker"
                      className="rounded-3xl border border-stone-800 bg-stone-900/60 p-6"
                    >
                      <h3 className="text-xs font-bold uppercase tracking-widest text-teal-300">
                        {language === "hi"
                          ? "अभ्यास सत्र एवं मास्टरी ट्रैकर"
                          : "Practice Session & Mastery Tracker"}
                      </h3>

                      {progressNotice && (
                        <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-950/35 px-3.5 py-2 text-xs text-emerald-200">
                          {progressNotice}
                        </div>
                      )}

                      {/* Mastery Status Selector */}
                      <div className="mt-4">
                        <span className="block text-xs font-medium text-stone-300">
                          {language === "hi" ? "मास्टरी स्तर चुनें:" : "Update Mastery Stage:"}
                        </span>
                        <div className="mt-2 grid grid-cols-3 gap-2">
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
                                className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                                  current
                                    ? "border-amber-400 bg-amber-400 text-stone-950"
                                    : "border-stone-700 bg-stone-950 text-stone-300 hover:border-stone-500"
                                }`}
                              >
                                {masteryBadgeMeta(st, language).label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* One-Click Log Practice Session */}
                      <div className="mt-5 flex items-end gap-2">
                        <div className="w-28">
                          <label className="block text-[11px] text-stone-400">
                            {language === "hi" ? "अभ्यास मिनट" : "Minutes"}
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={600}
                            value={logMinutes}
                            onChange={(e) => setLogMinutes(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-white"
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
                          className="flex-1 rounded-xl bg-teal-400 px-4 py-2 text-xs font-bold text-stone-950 shadow transition hover:bg-teal-300 disabled:opacity-50"
                        >
                          {language === "hi"
                            ? "+ अभ्यास सत्र दर्ज करें"
                            : "+ Log Practice Session"}
                        </button>
                      </div>

                      {/* Personal Practice Notes */}
                      <div className="mt-5">
                        <label className="block text-xs font-medium text-stone-300">
                          {language === "hi"
                            ? "व्यक्तिगत साधना नोट्स (श्वास, संरेखण अनुभव)"
                            : "Personal Practice Journal Notes"}
                        </label>
                        <textarea
                          rows={3}
                          value={journalNotes}
                          onChange={(e) => setJournalNotes(e.target.value)}
                          placeholder={
                            language === "hi"
                              ? "आज के अभ्यास में कंधों की स्थिरता और श्वास का अनुभव लिखें..."
                              : "Record alignment breakthroughs, hold duration, or breath observations..."
                          }
                          className="mt-1.5 w-full rounded-2xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-amber-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingProgress}
                          onClick={() => void handleProgressUpdate({ saveNotes: true })}
                          className="mt-2 rounded-full border border-stone-700 bg-stone-950 px-4 py-1.5 text-xs font-semibold text-stone-200 transition hover:border-amber-400/50 hover:text-amber-200 disabled:opacity-50"
                        >
                          {language === "hi" ? "नोट्स सहेजें" : "Save Notes"}
                        </button>
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* VIEW 3: ADMIN CONTENT STUDIO (`OWNER` / `ADMIN` ONLY)          */}
            {/* ============================================================== */}
            {activeTab === "admin" && isAdminOrOwner && (
              <AdminContentStudio
                paths={overview?.paths ?? []}
                lessons={allLessons}
                language={language}
                onCatalogMutated={async (openedLesson) => {
                  await loadStudioCatalog();
                  if (openedLesson) {
                    setActiveLesson(openedLesson);
                    setActiveTab("studio");
                  }
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
