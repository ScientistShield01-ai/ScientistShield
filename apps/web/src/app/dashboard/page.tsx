"use client";

import {
  SAAS_MODULES,
  type FitnessLessonCard,
  type FitnessOverviewResponse,
  type KnowledgeDocumentSummary,
  type SaasModuleKey,
} from "@repo/contracts";
import {
  ArrowRight,
  Bookmark,
  Bot,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Code2,
  Cpu,
  Dumbbell,
  Flame,
  Layers,
  Play,
  Plus,
  Shield,
  Square,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { EditorialYoutubePoster, getFirstName } from "@/components/fitness/glo-studio-primitives";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { WelcomeMountainBackdrop } from "@/components/ui/brand-illustrations";
import { DashboardModuleCard } from "@/components/ui/module-card";
import {
  ActivityBarChart,
  Badge,
  Button,
  DonutProgressChart,
  GlassPanel,
  ProgressBar,
  Skeleton,
} from "@/components/ui/primitives";
import { fetchKnowledgeDocuments } from "@/lib/ai-api";
import { fetchFitnessLessons, fetchFitnessOverview } from "@/lib/fitness-api";
import { useWorkspaceSession } from "@/lib/use-workspace-session";

interface FocusTask {
  id: string;
  label: string;
  done: boolean;
  href: string;
}

function formatPracticeDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0m";
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${String(mins).padStart(2, "0")}m`;
}

function formatCalendarMeta(date: Date): {
  formattedDate: string;
  weekLabel: string;
} {
  const formattedDate = date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const diffDays = Math.floor((date.getTime() - startOfYear.getTime()) / 86_400_000) + 1;
  const weekNum = Math.max(1, Math.ceil(diffDays / 7));
  return {
    formattedDate,
    weekLabel: `Week ${weekNum} · Day ${diffDays}`,
  };
}

function formatRelativeTimestamp(iso: string): string {
  const deltaSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (deltaSec < 60) return "Just now";
  if (deltaSec < 3600) return `${Math.floor(deltaSec / 60)}m ago`;
  if (deltaSec < 86_400) return `${Math.floor(deltaSec / 3600)}h ago`;
  return `${Math.floor(deltaSec / 86_400)}d ago`;
}

export default function MainDashboardPage() {
  const { profile, setProfile, loading, error, reloadSession } = useWorkspaceSession();

  const [fitnessOverview, setFitnessOverview] = useState<FitnessOverviewResponse | null>(null);
  const [fitnessLessons, setFitnessLessons] = useState<FitnessLessonCard[]>([]);
  const [aiDocuments, setAiDocuments] = useState<KnowledgeDocumentSummary[]>([]);
  const [loadingDomainData, setLoadingDomainData] = useState(false);

  // Interactive Today's Focus & Learning Goals (persisted per user in localStorage)
  const [focusTasks, setFocusTasks] = useState<FocusTask[]>([]);
  const [newGoalInput, setNewGoalInput] = useState("");
  const [addingGoal, setAddingGoal] = useState(false);

  const entitledSet = useMemo(
    () => new Set<SaasModuleKey>(profile?.entitledModules ?? []),
    [profile?.entitledModules],
  );

  const loadDomainTelemetry = useCallback(async () => {
    if (!profile) return;
    setLoadingDomainData(true);
    try {
      const promises: Array<Promise<void>> = [];

      if (profile.entitledModules.includes("fitness")) {
        promises.push(
          Promise.all([fetchFitnessOverview(), fetchFitnessLessons()])
            .then(([overviewRes, lessonsRes]) => {
              setFitnessOverview(overviewRes);
              setFitnessLessons(lessonsRes.lessons);
            })
            .catch(() => {
              // Graceful degradation if fitness service temporarily unavailable
            }),
        );
      }

      if (profile.entitledModules.includes("ai")) {
        promises.push(
          fetchKnowledgeDocuments()
            .then((docsRes) => {
              setAiDocuments(docsRes.documents);
            })
            .catch(() => {
              // Graceful degradation if AI corpus unavailable
            }),
        );
      }

      await Promise.all(promises);
    } finally {
      setLoadingDomainData(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadDomainTelemetry();
  }, [loadDomainTelemetry]);

  // Initialize & persist Today's Focus checklist per user
  useEffect(() => {
    if (!profile) return;
    const storageKey = `scientistshield.focus.${profile.id}`;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as FocusTask[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFocusTasks(parsed);
          return;
        }
      }
    } catch {
      // Fall back to default seeded curriculum goals
    }

    const defaults: FocusTask[] = [
      {
        id: "focus-yoga",
        label: "Yoga Asana Practice (20 min)",
        done: false,
        href: "/dashboard/fitness?discipline=YOGA",
      },
      {
        id: "focus-cali",
        label: "Calisthenics Skill Progression (20 min)",
        done: false,
        href: "/dashboard/fitness?discipline=CALISTHENICS",
      },
      {
        id: "focus-dsa",
        label: "DSA — Arrays & Graph Complexity (30 min)",
        done: false,
        href: "/dashboard/programming?tab=dsa",
      },
      {
        id: "focus-ai",
        label: "AI Knowledge RAG Exploration (15 min)",
        done: false,
        href: "/dashboard/ai",
      },
    ];
    setFocusTasks(defaults);
  }, [profile]);

  function persistFocusTasks(next: FocusTask[]) {
    setFocusTasks(next);
    if (!profile) return;
    try {
      window.localStorage.setItem(`scientistshield.focus.${profile.id}`, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function toggleFocusTask(taskId: string) {
    persistFocusTasks(
      focusTasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    );
  }

  function handleAddGoal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newGoalInput.trim();
    if (!trimmed) return;
    const next: FocusTask[] = [
      ...focusTasks,
      {
        id: `goal-${Date.now()}`,
        label: trimmed,
        done: false,
        href: "/dashboard",
      },
    ];
    persistFocusTasks(next);
    setNewGoalInput("");
    setAddingGoal(false);
  }

  // Real Continue Learning Target
  const continueLesson: FitnessLessonCard | null = useMemo(() => {
    if (fitnessOverview?.continuePracticing && fitnessOverview.continuePracticing.length > 0) {
      return fitnessOverview.continuePracticing[0] ?? null;
    }
    return fitnessLessons[0] ?? null;
  }, [fitnessLessons, fitnessOverview?.continuePracticing]);

  const continueProgressPct = useMemo(() => {
    if (!continueLesson?.userProgress) return 0;
    if (continueLesson.userProgress.status === "MASTERED") return 100;
    if (continueLesson.userProgress.status === "IN_PROGRESS") {
      return Math.min(85, 35 + continueLesson.userProgress.practiceCount * 15);
    }
    return 0;
  }, [continueLesson]);

  // Real Discipline Practice Breakdown (in minutes)
  const fitnessDisciplineMinutes = useMemo(() => {
    let yogaAsana = 0;
    let calisthenics = 0;
    let meditation = 0;
    let pranayamaBandha = 0;

    for (const lesson of fitnessLessons) {
      const mins = lesson.userProgress?.totalPracticeMinutes ?? 0;
      if (mins <= 0) continue;
      if (lesson.discipline === "CALISTHENICS") {
        calisthenics += mins;
      } else if (lesson.yogaSubModule === "MEDITATION") {
        meditation += mins;
      } else if (lesson.yogaSubModule === "PRANAYAMA" || lesson.yogaSubModule === "BANDHA") {
        pranayamaBandha += mins;
      } else {
        yogaAsana += mins;
      }
    }
    return { yogaAsana, calisthenics, meditation, pranayamaBandha };
  }, [fitnessLessons]);

  // Real Last-7-Days Activity Bar Chart
  const weeklyBars = useMemo(() => {
    const today = new Date();
    const days: Array<{ key: string; label: string; value: number; isToday: boolean }> = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      days.push({ key, label, value: 0, isToday: offset === 0 });
    }
    const byDate = new Map(days.map((item) => [item.key, item]));
    for (const lesson of fitnessLessons) {
      if (lesson.userProgress?.lastPracticedAt && lesson.userProgress.totalPracticeMinutes > 0) {
        const dateKey = lesson.userProgress.lastPracticedAt.slice(0, 10);
        const bucket = byDate.get(dateKey);
        if (bucket) {
          bucket.value += lesson.userProgress.totalPracticeMinutes;
        }
      }
    }
    return days;
  }, [fitnessLessons]);

  // Real Overall Progress Calculation
  const moduleCompletion = useMemo(() => {
    const fitnessPct = fitnessOverview?.hierarchySummary.totals.completionPercent ?? 0;
    const focusDoneCount = focusTasks.filter((t) => t.done).length;
    const focusPct = focusTasks.length > 0 ? Math.round((focusDoneCount / focusTasks.length) * 100) : 0;
    const aiPct = entitledSet.has("ai")
      ? aiDocuments.length > 0
        ? Math.min(100, aiDocuments.length * 25)
        : 0
      : 0;
    const progPct = entitledSet.has("programming") ? focusPct : 0;
    const roboPct = entitledSet.has("robotics") ? 0 : 0;

    const activeModulesCount = Math.max(1, profile?.entitledModules.length ?? 1);
    const sumEntitled =
      (entitledSet.has("fitness") ? fitnessPct : 0) +
      (entitledSet.has("programming") ? progPct : 0) +
      (entitledSet.has("ai") ? aiPct : 0) +
      (entitledSet.has("robotics") ? roboPct : 0);

    return {
      overall: Math.round(sumEntitled / activeModulesCount),
      fitness: fitnessPct,
      programming: progPct,
      ai: aiPct,
      robotics: roboPct,
    };
  }, [
    aiDocuments.length,
    entitledSet,
    fitnessOverview?.hierarchySummary.totals.completionPercent,
    focusTasks,
    profile?.entitledModules.length,
  ]);

  // Real Chronological Recent Activity Feed
  const recentActivities = useMemo(() => {
    const events: Array<{
      id: string;
      title: string;
      timestamp: string;
      href: string;
      tone: "fitness" | "ai" | "core";
    }> = [];

    for (const lesson of fitnessLessons) {
      if (lesson.userProgress?.lastPracticedAt) {
        events.push({
          id: `fit-${lesson.id}`,
          title: `${
            lesson.userProgress.status === "MASTERED" ? "Mastered" : "Practiced"
          } ${lesson.titleEn} (${lesson.userProgress.totalPracticeMinutes}m)`,
          timestamp: lesson.userProgress.lastPracticedAt,
          href: `/dashboard/fitness?lesson=${encodeURIComponent(lesson.slug)}`,
          tone: "fitness",
        });
      }
    }

    for (const doc of aiDocuments) {
      events.push({
        id: `ai-${doc.id}`,
        title: `Ingested "${doc.title}" (${doc.chunkCount} pgvector chunks)`,
        timestamp: doc.createdAt,
        href: "/dashboard/ai",
        tone: "ai",
      });
    }

    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return events.slice(0, 4);
  }, [aiDocuments, fitnessLessons]);

  // Real Upcoming / Recommended Next Curriculum Steps
  const recommendedNextLessons = useMemo(() => {
    return fitnessLessons
      .filter(
        (l) =>
          l.userProgress?.status !== "MASTERED" &&
          !l.isPrerequisiteLocked &&
          l.supervisionLevel !== "IN_PERSON_GURU_ONLY",
      )
      .slice(0, 4);
  }, [fitnessLessons]);

  if (loading) {
    return (
      <main className="mx-auto max-w-[1440px] space-y-6 px-6 py-10">
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <GlassPanel elevated>
          <h1 className="font-display text-lg font-bold text-ink-primary">
            Session Verification Error
          </h1>
          <p className="mt-2 text-xs text-ink-secondary">
            {error ?? "No active authenticated profile available."}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => void reloadSession()}>
              Retry
            </Button>
            <Link href="/login" className="ss-btn-primary px-4 py-2 text-xs">
              Return to Sign In
            </Link>
            <ThemeToggle compact />
          </div>
        </GlassPanel>
      </main>
    );
  }

  const firstName = getFirstName(profile.displayName);
  const calendarMeta = formatCalendarMeta(new Date());
  const unlockedCount = profile.entitledModules.length;
  const totalPracticeMins = fitnessOverview?.metrics.totalPracticeMinutes ?? 0;
  const streakDays = fitnessOverview?.metrics.currentStreakDays ?? 0;
  const masteredCount = fitnessOverview?.metrics.masteredCount ?? 0;
  const totalLessonsCount = fitnessOverview?.metrics.totalLessonsCount ?? fitnessLessons.length;

  return (
    <AppShell profile={profile} onProfileRefreshed={setProfile}>
      <div className="space-y-5">
        {/* ================================================================ */}
        {/* ROW 1: PERSONALIZED WELCOME HERO BANNER (APPROVED MOCKUP)        */}
        {/* ================================================================ */}
        <section
          aria-label="Welcome banner"
          className="relative overflow-hidden rounded-3xl border border-border-subtle bg-gradient-to-r from-white via-blue-50/70 to-cyan-50/70 p-6 shadow-glass sm:p-7 dark:border-cyan-400/20 dark:from-[#061427] dark:via-[#081C36] dark:to-[#061529]"
        >
          <WelcomeMountainBackdrop />

          <div className="relative z-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">{profile.tenant.name}</Badge>
                <Badge tone="success" dot>
                  {profile.role} • {unlockedCount}/{SAAS_MODULES.length} Modules Unlocked
                </Badge>
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
                Welcome back,{" "}
                <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-500 bg-clip-text text-transparent dark:from-[#2DD4BF] dark:via-[#00E5FF] dark:to-[#38BDF8]">
                  {firstName}
                </span>{" "}
                <span aria-hidden="true">👋</span>
              </h1>
              <p className="mt-1 text-xs text-ink-secondary sm:text-sm">
                Continue your journey in Fitness, Programming, AI and Robotics.
              </p>
            </div>

            {/* Date & Week Pill Card (Approved Dashboard Mockup Top-Right Pill) */}
            <div className="inline-flex shrink-0 items-center gap-3 self-start rounded-2xl border border-border-strong/70 bg-surface/85 px-4 py-2.5 backdrop-blur-md md:self-auto dark:border-cyan-400/25 dark:bg-[#091C34]/90">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/12 text-accent">
                <Calendar aria-hidden="true" className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-ink-primary">
                  {calendarMeta.formattedDate}
                </div>
                <div className="font-mono text-[11px] text-ink-muted">
                  {calendarMeta.weekLabel}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* ROW 2: 4 CORE MODULE CARDS (APPROVED DASHBOARD MOCKUP)           */}
        {/* ================================================================ */}
        <section aria-label="Core SaaS modules">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashboardModuleCard
              moduleKey="fitness"
              entitled={entitledSet.has("fitness")}
              metricHint={
                totalLessonsCount > 0 ? `${masteredCount}/${totalLessonsCount} mastered` : "Studio"
              }
            />
            <DashboardModuleCard
              moduleKey="programming"
              entitled={entitledSet.has("programming")}
              metricHint={entitledSet.has("programming") ? "DSA & Code Labs" : "Tier Locked"}
            />
            <DashboardModuleCard
              moduleKey="ai"
              entitled={entitledSet.has("ai")}
              metricHint={
                entitledSet.has("ai") ? `${aiDocuments.length} corpus docs` : "Pro / Admin Grant"
              }
            />
            <DashboardModuleCard
              moduleKey="robotics"
              entitled={entitledSet.has("robotics")}
              metricHint={entitledSet.has("robotics") ? "Kinematics Sim" : "Pro / Admin Grant"}
            />
          </div>
        </section>

        {/* ================================================================ */}
        {/* ROW 3: CONTINUE LEARNING | OVERALL PROGRESS | WEEKLY ACTIVITY    */}
        {/* ================================================================ */}
        <section aria-label="Learning progress and weekly activity" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Continue Learning (5 cols) */}
          <GlassPanel className="flex flex-col justify-between xl:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-violet-500/35 bg-violet-500/15 text-violet-600 dark:text-violet-300">
                  <Play aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
                </span>
                <h2 className="font-display text-base font-bold text-ink-primary">
                  Continue Learning
                </h2>
              </div>
              <Link
                href="/dashboard/fitness"
                aria-label="Open Fitness Studio catalog"
                className="text-ink-muted transition hover:text-accent"
              >
                <Bookmark aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>

            {continueLesson ? (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="h-28 w-full shrink-0 overflow-hidden rounded-2xl border border-border-subtle sm:w-44">
                  <EditorialYoutubePoster
                    coverImageUrl="/images/modules/fitness-card.jpg"
                    youtubeVideoId={continueLesson.youtubeVideoId}
                    discipline={continueLesson.discipline}
                    yogaSubModule={continueLesson.yogaSubModule}
                    alt={continueLesson.titleEn}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-sm font-bold text-ink-primary sm:text-base">
                    {continueLesson.titleEn}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-ink-secondary">
                    {continueLesson.sanskritOrAltName ??
                      `${continueLesson.practiceGroup} • Step ${continueLesson.stepOrder}`}
                  </p>

                  <div className="mt-3 flex items-center gap-2.5">
                    <ProgressBar
                      value={continueProgressPct}
                      label={`Progress for ${continueLesson.titleEn}`}
                      barClassName="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400"
                    />
                    <span className="font-mono text-xs font-bold text-ink-primary">
                      {continueProgressPct}%
                    </span>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                      <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>~ {continueLesson.durationMinutes} min</span>
                    </span>
                    <Link
                      href={`/dashboard/fitness?lesson=${encodeURIComponent(continueLesson.slug)}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 dark:from-violet-500 dark:to-indigo-500"
                    >
                      <span>{continueLesson.userProgress ? "Resume" : "Start"}</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-border-strong/70 p-5 text-xs text-ink-muted">
                {loadingDomainData
                  ? "Loading your active curriculum..."
                  : "Open any guided module to start tracking sequential mastery."}
              </div>
            )}
          </GlassPanel>

          {/* Overall Progress (4 cols) */}
          <GlassPanel className="flex flex-col justify-between xl:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield aria-hidden="true" className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  Overall Progress
                </h2>
              </div>
              <Badge tone="neutral">Live Workspace</Badge>
            </div>

            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
              <DonutProgressChart
                percent={moduleCompletion.overall}
                centerLabel={`${moduleCompletion.overall}%`}
                subLabel="Total Progress"
                size={122}
              />

              <ul className="w-full flex-1 space-y-2.5 text-xs">
                {[
                  {
                    label: "Fitness",
                    dot: "bg-emerald-400",
                    val: entitledSet.has("fitness") ? `${moduleCompletion.fitness}%` : "Locked",
                  },
                  {
                    label: "Programming",
                    dot: "bg-violet-400",
                    val: entitledSet.has("programming")
                      ? `${moduleCompletion.programming}%`
                      : "Locked",
                  },
                  {
                    label: "AI",
                    dot: "bg-cyan-400",
                    val: entitledSet.has("ai") ? `${moduleCompletion.ai}%` : "Locked",
                  },
                  {
                    label: "Robotics",
                    dot: "bg-amber-400",
                    val: entitledSet.has("robotics") ? `${moduleCompletion.robotics}%` : "Locked",
                  },
                ].map((row) => (
                  <li key={row.label} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-ink-secondary">
                      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${row.dot}`} />
                      <span>{row.label}</span>
                    </span>
                    <span className="font-mono font-bold text-ink-primary">{row.val}</span>
                  </li>
                ))}
              </ul>
            </div>
          </GlassPanel>

          {/* Weekly Activity (3 cols) */}
          <GlassPanel className="flex flex-col justify-between xl:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp aria-hidden="true" className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  Weekly Activity
                </h2>
              </div>
              <span className="font-mono text-[10px] text-ink-muted">Last 7 Days</span>
            </div>

            <ActivityBarChart bars={weeklyBars} unit="min" />
          </GlassPanel>
        </section>

        {/* ================================================================ */}
        {/* ROW 4: TODAY'S FOCUS | FITNESS OVERVIEW | PROGRAMS | KEY METRICS */}
        {/* ================================================================ */}
        <section
          aria-label="Daily focus, domain overviews, and key metrics"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-12"
        >
          {/* Today's Focus & Learning Goals (3 cols at 2xl) */}
          <GlassPanel className="flex flex-col justify-between 2xl:col-span-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target aria-hidden="true" className="h-4 w-4 text-accent" />
                  <h2 className="font-display text-base font-bold text-ink-primary">
                    Today&apos;s Focus
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Add learning goal"
                  onClick={() => setAddingGoal((prev) => !prev)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle text-ink-muted hover:border-accent hover:text-accent"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>

              {addingGoal && (
                <form onSubmit={handleAddGoal} className="mt-3 flex gap-1.5">
                  <input
                    type="text"
                    value={newGoalInput}
                    onChange={(e) => setNewGoalInput(e.target.value)}
                    placeholder="Add a learning goal..."
                    aria-label="New learning goal"
                    className="min-w-0 flex-1 rounded-xl border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-ink-primary focus:border-accent focus:outline-none dark:bg-[#071426]"
                  />
                  <Button type="submit" size="sm">
                    Add
                  </Button>
                </form>
              )}

              <ul className="mt-3.5 space-y-2">
                {focusTasks.slice(0, 4).map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle/80 bg-surface-muted/50 px-3 py-2 text-xs dark:bg-[#071426]/80"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFocusTask(task.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      {task.done ? (
                        <CheckSquare
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-emerald-500"
                        />
                      ) : (
                        <Square aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-muted" />
                      )}
                      <span
                        className={`truncate ${
                          task.done ? "text-ink-muted line-through" : "font-medium text-ink-primary"
                        }`}
                      >
                        {task.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </GlassPanel>

          {/* Fitness Overview (3 cols at 2xl) */}
          <GlassPanel className="flex flex-col justify-between 2xl:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Dumbbell aria-hidden="true" className="h-4 w-4 text-emerald-500" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  Fitness Overview
                </h2>
              </div>
              <Link
                href="/dashboard/fitness"
                className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-accent hover:underline"
              >
                Studio &rarr;
              </Link>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <DonutProgressChart
                percent={moduleCompletion.fitness}
                centerLabel={formatPracticeDuration(totalPracticeMins)}
                subLabel="Total Practice"
                size={108}
              />

              <ul className="min-w-0 flex-1 space-y-2 text-xs">
                {[
                  { label: "Yoga Asana", mins: fitnessDisciplineMinutes.yogaAsana },
                  { label: "Calisthenics", mins: fitnessDisciplineMinutes.calisthenics },
                  { label: "Meditation", mins: fitnessDisciplineMinutes.meditation },
                  { label: "Pranayama", mins: fitnessDisciplineMinutes.pranayamaBandha },
                ].map((item) => (
                  <li key={item.label} className="flex items-center justify-between gap-2">
                    <span className="truncate text-ink-secondary">{item.label}</span>
                    <span className="shrink-0 whitespace-nowrap font-mono font-semibold text-ink-primary">
                      {item.mins > 0 ? formatPracticeDuration(item.mins) : "—"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </GlassPanel>

          {/* Active Guided Programs & RAG Corpus (3 cols at 2xl) */}
          <GlassPanel className="flex flex-col justify-between 2xl:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers aria-hidden="true" className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  Active Programs
                </h2>
              </div>
              <Link
                href="/dashboard/fitness"
                className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-accent hover:underline"
              >
                View All &rarr;
              </Link>
            </div>

            <div className="mt-3.5 space-y-3">
              {(fitnessOverview?.paths ?? []).slice(0, 2).map((program) => (
                <Link
                  key={program.id}
                  href="/dashboard/fitness"
                  className="block rounded-xl border border-border-subtle/80 bg-surface-muted/50 p-3 transition hover:border-accent/45 dark:bg-[#071426]/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-ink-primary">
                      {program.titleEn}
                    </span>
                    <Badge tone={program.completionPercent > 0 ? "fitness" : "neutral"}>
                      {program.completionPercent > 0 ? "In Progress" : `${program.lessonCount} steps`}
                    </Badge>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <ProgressBar
                      value={program.completionPercent}
                      label={program.titleEn}
                      barClassName="bg-gradient-to-r from-emerald-500 to-cyan-400"
                    />
                    <span className="font-mono text-[11px] font-bold text-ink-primary">
                      {program.completionPercent}%
                    </span>
                  </div>
                </Link>
              ))}

              {(fitnessOverview?.paths.length ?? 0) === 0 && (
                <div className="rounded-xl border border-dashed border-border-strong/70 p-4 text-xs text-ink-muted">
                  {loadingDomainData
                    ? "Loading curriculum paths..."
                    : "8 guided Yoga & Calisthenics stages ready in Fitness Studio."}
                </div>
              )}
            </div>
          </GlassPanel>

          {/* Key Metrics (3 cols at 2xl — 4 Vertical Bento Tiles) */}
          <GlassPanel className="flex flex-col justify-between 2xl:col-span-3">
            <div className="flex items-center gap-2">
              <TrendingUp aria-hidden="true" className="h-4 w-4 text-emerald-500" />
              <h2 className="font-display text-base font-bold text-ink-primary">Key Metrics</h2>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-2">
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3 text-center">
                <Flame aria-hidden="true" className="mx-auto h-4 w-4 text-amber-500" />
                <div className="mt-1.5 font-display text-base font-extrabold text-ink-primary">
                  {formatPracticeDuration(totalPracticeMins)}
                </div>
                <div className="text-[10px] text-ink-muted">Practice Logged</div>
              </div>

              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-center">
                <Dumbbell aria-hidden="true" className="mx-auto h-4 w-4 text-emerald-500" />
                <div className="mt-1.5 font-display text-base font-extrabold text-ink-primary">
                  {streakDays}d
                </div>
                <div className="text-[10px] text-ink-muted">Active Streak</div>
              </div>

              <div className="rounded-2xl border border-sky-500/25 bg-sky-500/10 p-3 text-center dark:border-cyan-400/25 dark:bg-cyan-400/10">
                <Code2 aria-hidden="true" className="mx-auto h-4 w-4 text-accent" />
                <div className="mt-1.5 font-display text-base font-extrabold text-ink-primary">
                  {masteredCount}/{totalLessonsCount}
                </div>
                <div className="text-[10px] text-ink-muted">Skills Mastered</div>
              </div>

              <div className="rounded-2xl border border-violet-500/25 bg-violet-500/10 p-3 text-center">
                <Cpu aria-hidden="true" className="mx-auto h-4 w-4 text-violet-500" />
                <div className="mt-1.5 font-display text-base font-extrabold text-ink-primary">
                  {entitledSet.has("ai") ? aiDocuments.length : `${unlockedCount}/4`}
                </div>
                <div className="text-[10px] text-ink-muted">
                  {entitledSet.has("ai") ? "RAG Corpus Docs" : "Modules Active"}
                </div>
              </div>
            </div>
          </GlassPanel>
        </section>

        {/* ================================================================ */}
        {/* ROW 5: QUICK ACTIONS | RECENT ACTIVITY | RECOMMENDED CURRICULUM  */}
        {/* ================================================================ */}
        <section
          aria-label="Quick actions, recent activity, and upcoming curriculum"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          {/* Quick Actions (4 cols) */}
          <GlassPanel className="lg:col-span-4">
            <div className="flex items-center gap-2">
              <Zap aria-hidden="true" className="h-4 w-4 text-accent" />
              <h2 className="font-display text-base font-bold text-ink-primary">Quick Actions</h2>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
              <Link
                href="/dashboard/fitness?discipline=YOGA"
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-center transition hover:-translate-y-0.5 hover:border-emerald-400"
              >
                <Dumbbell aria-hidden="true" className="h-5 w-5 text-emerald-500" />
                <span className="text-xs font-bold text-ink-primary">Start Yoga</span>
              </Link>

              <Link
                href="/dashboard/programming?tab=dsa"
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-3.5 text-center transition hover:-translate-y-0.5 hover:border-violet-400"
              >
                <Code2 aria-hidden="true" className="h-5 w-5 text-violet-500" />
                <span className="text-xs font-bold text-ink-primary">Practice DSA</span>
              </Link>

              <Link
                href="/dashboard/ai"
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-center transition hover:-translate-y-0.5 hover:border-cyan-400 dark:border-cyan-400/30 dark:bg-cyan-400/10"
              >
                <Cpu aria-hidden="true" className="h-5 w-5 text-accent" />
                <span className="text-xs font-bold text-ink-primary">Open AI Tools</span>
              </Link>

              <Link
                href="/dashboard/robotics"
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-center transition hover:-translate-y-0.5 hover:border-amber-400"
              >
                <Bot aria-hidden="true" className="h-5 w-5 text-amber-500" />
                <span className="text-xs font-bold text-ink-primary">Explore Robotics</span>
              </Link>
            </div>
          </GlassPanel>

          {/* Recent Activity (4 cols) */}
          <GlassPanel className="flex flex-col justify-between lg:col-span-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock aria-hidden="true" className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  Recent Activity
                </h2>
              </div>
              <Link
                href="/dashboard/settings"
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Account &rarr;
              </Link>
            </div>

            {recentActivities.length > 0 ? (
              <ul className="mt-4 space-y-2.5 text-xs">
                {recentActivities.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle/75 bg-surface-muted/50 px-3 py-2.5 transition hover:border-accent/45 dark:bg-[#071426]/80"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <CheckCircle2
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 ${
                            item.tone === "fitness" ? "text-emerald-500" : "text-accent"
                          }`}
                        />
                        <span className="truncate font-medium text-ink-primary">{item.title}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-muted">
                        {formatRelativeTimestamp(item.timestamp)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong/70 px-4 py-6 text-center text-xs text-ink-muted">
                <p>No logged practice sessions or RAG documents yet.</p>
                <Link
                  href="/dashboard/fitness"
                  className="mt-2 font-semibold text-accent hover:underline"
                >
                  Log your first practice session &rarr;
                </Link>
              </div>
            )}
          </GlassPanel>

          {/* Upcoming / Next Recommended Curriculum Steps (4 cols) */}
          <GlassPanel className="flex flex-col justify-between lg:col-span-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar aria-hidden="true" className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  Recommended Next
                </h2>
              </div>
              <Link
                href="/dashboard/fitness"
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Full Roadmap &rarr;
              </Link>
            </div>

            {recommendedNextLessons.length > 0 ? (
              <ul className="mt-4 space-y-2.5 text-xs">
                {recommendedNextLessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      href={`/dashboard/fitness?lesson=${encodeURIComponent(lesson.slug)}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle/75 bg-surface-muted/50 px-3 py-2.5 transition hover:border-accent/45 dark:bg-[#071426]/80"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full bg-accent"
                        />
                        <span className="truncate font-medium text-ink-primary">
                          {lesson.titleEn}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-muted">
                        {lesson.durationMinutes} min
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong/70 px-4 py-6 text-center text-xs text-ink-muted">
                <p>Explore structured tracks across all 4 core modules.</p>
              </div>
            )}
          </GlassPanel>
        </section>
      </div>
    </AppShell>
  );
}
