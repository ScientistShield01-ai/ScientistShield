"use client";

import {
  TRAINING_DIFFICULTIES,
  WORKOUT_ACTIVITY_TYPES,
  type BiometricLogSummary,
  type CurrentUserProfile,
  type FitnessDashboardSummary,
  type TrainingDifficulty,
  type TrainingPlanSummary,
  type WorkoutActivityType,
  type WorkoutSessionSummary,
} from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  AuthApiClientError,
  logoutWithApi,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";
import {
  createBiometricLog,
  createTrainingPlan,
  createWorkoutSession,
  fetchBiometricLogs,
  fetchFitnessSummary,
  fetchTrainingPlans,
  fetchWorkoutSessions,
} from "@/lib/fitness-api";

interface FormFeedback {
  type: "success" | "error";
  text: string;
}

function formatReadinessAccent(score: number | null): {
  label: string;
  badgeClass: string;
  valueClass: string;
} {
  if (score === null) {
    return {
      label: "No Telemetry",
      badgeClass: "border-slate-700 bg-slate-800/80 text-slate-300",
      valueClass: "text-slate-300",
    };
  }
  if (score >= 85) {
    return {
      label: "Peak Readiness",
      badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
      valueClass: "text-emerald-300",
    };
  }
  if (score >= 70) {
    return {
      label: "Optimal",
      badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-300",
      valueClass: "text-sky-300",
    };
  }
  return {
    label: "Recovery Advised",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    valueClass: "text-amber-300",
  };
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

  // Domain telemetry state
  const [summary, setSummary] = useState<FitnessDashboardSummary | null>(null);
  const [plans, setPlans] = useState<TrainingPlanSummary[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSessionSummary[]>([]);
  const [biometrics, setBiometrics] = useState<BiometricLogSummary[]>([]);

  // Quick Form 1: Create Training Plan
  const [planTitle, setPlanTitle] = useState("");
  const [planGoal, setPlanGoal] = useState("");
  const [planDifficulty, setPlanDifficulty] = useState<TrainingDifficulty>("INTERMEDIATE");
  const [planDurationWeeks, setPlanDurationWeeks] = useState("8");
  const [planIsActive, setPlanIsActive] = useState(true);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [planFeedback, setPlanFeedback] = useState<FormFeedback | null>(null);

  // Quick Form 2: Log Workout Session
  const [workoutTitle, setWorkoutTitle] = useState("");
  const [workoutActivityType, setWorkoutActivityType] = useState<WorkoutActivityType>("STRENGTH");
  const [workoutPlanId, setWorkoutPlanId] = useState("");
  const [workoutDurationMinutes, setWorkoutDurationMinutes] = useState("45");
  const [workoutCalories, setWorkoutCalories] = useState("380");
  const [workoutRpe, setWorkoutRpe] = useState("7");
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [creatingWorkout, setCreatingWorkout] = useState(false);
  const [workoutFeedback, setWorkoutFeedback] = useState<FormFeedback | null>(null);

  // Quick Form 3: Record Biometrics
  const [bioReadinessScore, setBioReadinessScore] = useState("86");
  const [bioWeightKg, setBioWeightKg] = useState("");
  const [bioRestingHr, setBioRestingHr] = useState("");
  const [bioSleepHours, setBioSleepHours] = useState("");
  const [creatingBio, setCreatingBio] = useState(false);
  const [bioFeedback, setBioFeedback] = useState<FormFeedback | null>(null);

  const handleApiEntitlementOrAuthError = useCallback(
    (error: unknown): boolean => {
      if (error instanceof AuthApiClientError) {
        if (error.status === 401) {
          router.replace("/login");
          return true;
        }
        if (error.status === 403) {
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

  const loadFitnessTelemetry = useCallback(async () => {
    setSyncing(true);
    try {
      const [summaryRes, plansRes, workoutsRes, biometricsRes] = await Promise.all([
        fetchFitnessSummary(),
        fetchTrainingPlans(),
        fetchWorkoutSessions(),
        fetchBiometricLogs(),
      ]);
      setSummary(summaryRes);
      setPlans(plansRes.plans);
      setWorkouts(workoutsRes.workouts);
      setBiometrics(biometricsRes.biometrics);
      setForbiddenState(null);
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

      // Authoritatively verify against protected `/api/v1/fitness/*` endpoints enforced by
      // `JwtAuthGuard` + `ModuleEntitlementGuard` + `@RequireModule('fitness')`.
      await loadFitnessTelemetry();
    } catch (error) {
      setFatalError(
        error instanceof Error
          ? error.message
          : "Unable to initialize Fitness & Biometrics workspace.",
      );
    } finally {
      setInitializing(false);
    }
  }, [loadFitnessTelemetry, router]);

  useEffect(() => {
    void initializeWorkspace();
  }, [initializeWorkspace]);

  async function handleCreatePlan(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setPlanFeedback(null);
    setCreatingPlan(true);

    try {
      const created = await createTrainingPlan({
        title: planTitle,
        goal: planGoal,
        difficulty: planDifficulty,
        durationWeeks: Number(planDurationWeeks),
        isActive: planIsActive,
      });

      setPlanTitle("");
      setPlanGoal("");
      setPlanFeedback({
        type: "success",
        text: `Created training plan "${created.title}" (${created.difficulty}, ${created.durationWeeks} weeks).`,
      });
      await loadFitnessTelemetry();
    } catch (error) {
      if (handleApiEntitlementOrAuthError(error)) {
        return;
      }
      setPlanFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to create training plan.",
      });
    } finally {
      setCreatingPlan(false);
    }
  }

  async function handleCreateWorkout(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setWorkoutFeedback(null);
    setCreatingWorkout(true);

    try {
      const created = await createWorkoutSession({
        title: workoutTitle,
        activityType: workoutActivityType,
        planId: workoutPlanId ? workoutPlanId : null,
        durationMinutes: Number(workoutDurationMinutes),
        caloriesBurned: workoutCalories.trim() ? Number(workoutCalories) : null,
        perceivedExertion: workoutRpe.trim() ? Number(workoutRpe) : null,
        notes: workoutNotes.trim() ? workoutNotes : null,
      });

      setWorkoutTitle("");
      setWorkoutNotes("");
      setWorkoutFeedback({
        type: "success",
        text: `Logged "${created.title}" (${created.durationMinutes} min ${created.activityType}).`,
      });
      await loadFitnessTelemetry();
    } catch (error) {
      if (handleApiEntitlementOrAuthError(error)) {
        return;
      }
      setWorkoutFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to log workout session.",
      });
    } finally {
      setCreatingWorkout(false);
    }
  }

  async function handleCreateBiometric(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBioFeedback(null);
    setCreatingBio(true);

    try {
      const created = await createBiometricLog({
        readinessScore: Number(bioReadinessScore),
        weightKg: bioWeightKg.trim() ? Number(bioWeightKg) : null,
        restingHeartRate: bioRestingHr.trim() ? Number(bioRestingHr) : null,
        sleepHours: bioSleepHours.trim() ? Number(bioSleepHours) : null,
      });

      setBioFeedback({
        type: "success",
        text: `Recorded biometric snapshot (Readiness ${created.readinessScore}/100).`,
      });
      await loadFitnessTelemetry();
    } catch (error) {
      if (handleApiEntitlementOrAuthError(error)) {
        return;
      }
      setBioFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to record biometric telemetry.",
      });
    } finally {
      setCreatingBio(false);
    }
  }

  async function handleSignOut(): Promise<void> {
    await logoutWithApi();
    router.replace("/login");
  }

  if (initializing) {
    return (
      <main className="mx-auto flex min-h-screen max-w-6xl items-center justify-center bg-slate-950 px-6 text-slate-100">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-6 py-4 text-sm text-slate-300">
          Verifying <code className="font-mono text-sky-300">@RequireModule(&apos;fitness&apos;)</code>{" "}
          entitlement &amp; loading biometric workspace...
        </div>
      </main>
    );
  }

  if (fatalError || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center bg-slate-950 px-6 text-slate-100">
        <div className="rounded-2xl border border-rose-500/30 bg-rose-950/30 p-6">
          <h1 className="text-lg font-semibold text-rose-200">Fitness Workspace Error</h1>
          <p className="mt-2 text-xs text-rose-200/80">
            {fatalError ?? "Unable to verify authenticated session."}
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => void initializeWorkspace()}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              Retry
            </button>
            <Link
              href="/dashboard"
              className="rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const readinessAccent = formatReadinessAccent(summary?.latestReadinessScore ?? null);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Workspace Header */}
      <header className="border-b border-slate-800/90 bg-slate-900/50 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-bold tracking-wide text-sky-300 transition hover:bg-sky-500/20"
            >
              ScientistShield
            </Link>
            <span className="text-xs text-slate-600">/</span>
            <span className="text-sm font-semibold text-white">Fitness &amp; Biometrics</span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
              Schema: fitness • Isolated UUID Scope
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1 text-xs text-slate-300">
              {profile.displayName}{" "}
              <span className="font-mono text-[11px] text-sky-300">({profile.role})</span>
            </div>
            <button
              type="button"
              onClick={() => void loadFitnessTelemetry()}
              disabled={syncing || Boolean(forbiddenState)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
            >
              {syncing ? "Syncing..." : "Refresh"}
            </button>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              &larr; Dashboard
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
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
            className="mx-auto my-12 max-w-2xl rounded-2xl border border-amber-500/40 bg-slate-900/70 p-8 shadow-xl"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-5 w-5"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 2a4 4 0 00-4 4v2H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-1V6a4 4 0 00-4-4zm2 6V6a2 2 0 10-4 0v2h4z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
                  HTTP 403 Forbidden • {forbiddenState.code}
                </span>
                <h1 className="text-xl font-bold text-white">
                  Fitness &amp; Biometrics Module Not Entitled
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">{forbiddenState.message}</p>

            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/80 p-4 font-mono text-xs text-slate-400">
              <div>Account: {profile.email}</div>
              <div className="mt-1">
                Tenant: {profile.tenant.name} ({profile.tenant.slug})
              </div>
              <div className="mt-1">
                Active Entitlements:{" "}
                <span className="text-emerald-300">
                  {profile.entitledModules.length > 0
                    ? profile.entitledModules.join(", ")
                    : "none"}
                </span>
              </div>
              <div className="mt-1">
                Enforced Guard:{" "}
                <span className="text-sky-300">
                  JwtAuthGuard + ModuleEntitlementGuard (@RequireModule(&apos;fitness&apos;))
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Return to Workspace Dashboard
              </Link>
              <button
                type="button"
                onClick={() => void initializeWorkspace()}
                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Re-check Entitlement
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Summary KPI Cards */}
            <section aria-label="Fitness Dashboard Summary" className="mb-8">
              <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="text-xl font-bold text-white">
                    Training Load, Workout Sessions &amp; Physiological Readiness
                  </h1>
                  <p className="mt-1 text-xs text-slate-400">
                    All records persist strictly inside PostgreSQL{" "}
                    <code className="font-mono text-slate-300">fitness</code> schema tables scoped by
                    opaque scalar <code className="font-mono text-sky-300">tenantId</code> &amp;{" "}
                    <code className="font-mono text-sky-300">userId</code> UUIDs.
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  GET /api/v1/fitness/summary • Trailing 7-Day Window
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* KPI 1: Weekly Volume */}
                <article
                  data-testid="kpi-weekly-volume"
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Weekly Volume (7d)
                    </span>
                    <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                      {summary?.weeklyWorkoutCount ?? 0} session(s)
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-white">
                      {summary?.weeklyDurationMinutes ?? 0}
                    </span>
                    <span className="text-xs font-medium text-slate-400">min</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Total active training minutes logged in the past 7 days.
                  </p>
                </article>

                {/* KPI 2: Weekly Calories */}
                <article
                  data-testid="kpi-weekly-calories"
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Weekly Energy (7d)
                    </span>
                    <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-300">
                      Metabolic Output
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-indigo-300">
                      {(summary?.weeklyCaloriesBurned ?? 0).toLocaleString()}
                    </span>
                    <span className="text-xs font-medium text-slate-400">kcal</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Cumulative estimated energy expenditure across weekly workouts.
                  </p>
                </article>

                {/* KPI 3: Latest Readiness Score */}
                <article
                  data-testid="kpi-readiness"
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Latest Readiness
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${readinessAccent.badgeClass}`}
                    >
                      {readinessAccent.label}
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className={`text-3xl font-bold ${readinessAccent.valueClass}`}>
                      {summary?.latestReadinessScore ?? "—"}
                    </span>
                    {summary?.latestReadinessScore !== null &&
                      summary?.latestReadinessScore !== undefined && (
                        <span className="text-xs font-medium text-slate-400">/ 100</span>
                      )}
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-slate-500">
                    {summary?.latestBiometric
                      ? [
                          summary.latestBiometric.restingHeartRate !== null
                            ? `${summary.latestBiometric.restingHeartRate} bpm RHR`
                            : null,
                          summary.latestBiometric.sleepHours !== null
                            ? `${summary.latestBiometric.sleepHours}h sleep`
                            : null,
                          summary.latestBiometric.weightKg !== null
                            ? `${summary.latestBiometric.weightKg} kg`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" • ") || "Latest biometric check-in"
                      : "Record your first biometric snapshot below."}
                  </p>
                </article>

                {/* KPI 4: Active Training Plans */}
                <article
                  data-testid="kpi-active-plans"
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Active Plans
                    </span>
                    <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                      {plans.length} total
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-emerald-300">
                      {summary?.activePlanCount ?? 0}
                    </span>
                    <span className="text-xs font-medium text-slate-400">active</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Intra-schema linked progressions inside <code className="font-mono">fitness</code>.
                  </p>
                </article>
              </div>
            </section>

            {/* Quick Action Forms Grid (Plans, Workouts, Biometrics) */}
            <section aria-label="Quick Telemetry Forms" className="mb-8 grid gap-6 lg:grid-cols-3">
              {/* Form 1: Create Training Plan */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-sky-300">
                      POST /api/v1/fitness/plans
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-white">
                      Create Training Plan
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlanTitle("Lactate Threshold & Strength Microcycle");
                      setPlanGoal("Complete 3 threshold sessions + 2 strength lifts per week");
                      setPlanDifficulty("ADVANCED");
                      setPlanDurationWeeks("6");
                      setPlanIsActive(true);
                      setPlanFeedback(null);
                    }}
                    className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/20"
                  >
                    Prefill
                  </button>
                </div>

                <form onSubmit={handleCreatePlan} className="mt-4 space-y-3.5">
                  <div>
                    <label htmlFor="plan-title" className="block text-xs font-medium text-slate-300">
                      Plan Title
                    </label>
                    <input
                      id="plan-title"
                      type="text"
                      required
                      minLength={2}
                      maxLength={160}
                      value={planTitle}
                      onChange={(e) => setPlanTitle(e.target.value)}
                      placeholder="e.g., 8-Week Endurance & Strength Block"
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="plan-goal" className="block text-xs font-medium text-slate-300">
                      Primary Goal
                    </label>
                    <input
                      id="plan-goal"
                      type="text"
                      required
                      minLength={2}
                      maxLength={400}
                      value={planGoal}
                      onChange={(e) => setPlanGoal(e.target.value)}
                      placeholder="e.g., Sustain 250W threshold & improve mobility"
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="plan-difficulty"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Difficulty
                      </label>
                      <select
                        id="plan-difficulty"
                        value={planDifficulty}
                        onChange={(e) => setPlanDifficulty(e.target.value as TrainingDifficulty)}
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      >
                        {TRAINING_DIFFICULTIES.map((diff) => (
                          <option key={diff} value={diff}>
                            {diff}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="plan-weeks"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Duration (Weeks)
                      </label>
                      <input
                        id="plan-weeks"
                        type="number"
                        required
                        min={1}
                        max={104}
                        value={planDurationWeeks}
                        onChange={(e) => setPlanDurationWeeks(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={planIsActive}
                      onChange={(e) => setPlanIsActive(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-700 bg-slate-950 text-sky-500"
                    />
                    Mark plan as currently active
                  </label>

                  {planFeedback && (
                    <div
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        planFeedback.type === "success"
                          ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-200"
                          : "border-rose-500/30 bg-rose-950/40 text-rose-200"
                      }`}
                    >
                      {planFeedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={creatingPlan}
                    className="w-full rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
                  >
                    {creatingPlan ? "Saving Plan..." : "Create Training Plan"}
                  </button>
                </form>
              </div>

              {/* Form 2: Log Workout Session */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-emerald-300">
                      POST /api/v1/fitness/workouts
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-white">Log Workout Session</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkoutTitle("Tempo Threshold Run + Strides");
                      setWorkoutActivityType("RUNNING");
                      setWorkoutDurationMinutes("50");
                      setWorkoutCalories("510");
                      setWorkoutRpe("8");
                      setWorkoutNotes("6 km @ threshold pace followed by 6x100m neuromuscular strides.");
                      if (plans[0]) {
                        setWorkoutPlanId(plans[0].id);
                      }
                      setWorkoutFeedback(null);
                    }}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    Prefill
                  </button>
                </div>

                <form onSubmit={handleCreateWorkout} className="mt-4 space-y-3.5">
                  <div>
                    <label
                      htmlFor="workout-title"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Session Title
                    </label>
                    <input
                      id="workout-title"
                      type="text"
                      required
                      minLength={2}
                      maxLength={160}
                      value={workoutTitle}
                      onChange={(e) => setWorkoutTitle(e.target.value)}
                      placeholder="e.g., Compound Lower Body Strength"
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="workout-activity"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Activity Type
                      </label>
                      <select
                        id="workout-activity"
                        value={workoutActivityType}
                        onChange={(e) =>
                          setWorkoutActivityType(e.target.value as WorkoutActivityType)
                        }
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      >
                        {WORKOUT_ACTIVITY_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="workout-plan"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Training Plan (Optional)
                      </label>
                      <select
                        id="workout-plan"
                        value={workoutPlanId}
                        onChange={(e) => setWorkoutPlanId(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      >
                        <option value="">Standalone Session</option>
                        {plans.map((plan) => (
                          <option key={plan.id} value={plan.id}>
                            {plan.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="workout-duration"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Minutes
                      </label>
                      <input
                        id="workout-duration"
                        type="number"
                        required
                        min={1}
                        max={1440}
                        value={workoutDurationMinutes}
                        onChange={(e) => setWorkoutDurationMinutes(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="workout-calories"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Calories
                      </label>
                      <input
                        id="workout-calories"
                        type="number"
                        min={0}
                        max={15000}
                        value={workoutCalories}
                        onChange={(e) => setWorkoutCalories(e.target.value)}
                        placeholder="kcal"
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="workout-rpe"
                        className="block text-xs font-medium text-slate-300"
                      >
                        RPE (1-10)
                      </label>
                      <input
                        id="workout-rpe"
                        type="number"
                        min={1}
                        max={10}
                        value={workoutRpe}
                        onChange={(e) => setWorkoutRpe(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="workout-notes"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Session Notes (Optional)
                    </label>
                    <input
                      id="workout-notes"
                      type="text"
                      maxLength={2000}
                      value={workoutNotes}
                      onChange={(e) => setWorkoutNotes(e.target.value)}
                      placeholder="Key sets, wattages, splits, or recovery observations..."
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  {workoutFeedback && (
                    <div
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        workoutFeedback.type === "success"
                          ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-200"
                          : "border-rose-500/30 bg-rose-950/40 text-rose-200"
                      }`}
                    >
                      {workoutFeedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={creatingWorkout}
                    className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {creatingWorkout ? "Logging Session..." : "Log Workout Session"}
                  </button>
                </form>
              </div>

              {/* Form 3: Record Biometric Telemetry */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-indigo-300">
                      POST /api/v1/fitness/biometrics
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-white">Record Biometrics</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBioReadinessScore("90");
                      setBioWeightKg("72.4");
                      setBioRestingHr("50");
                      setBioSleepHours("8.1");
                      setBioFeedback(null);
                    }}
                    className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
                  >
                    Prefill
                  </button>
                </div>

                <form onSubmit={handleCreateBiometric} className="mt-4 space-y-3.5">
                  <div>
                    <label
                      htmlFor="bio-readiness"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Readiness Score (0 – 100)
                    </label>
                    <input
                      id="bio-readiness"
                      type="number"
                      required
                      min={0}
                      max={100}
                      value={bioReadinessScore}
                      onChange={(e) => setBioReadinessScore(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="bio-weight"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Weight (kg)
                      </label>
                      <input
                        id="bio-weight"
                        type="number"
                        step="0.1"
                        min={20}
                        max={400}
                        value={bioWeightKg}
                        onChange={(e) => setBioWeightKg(e.target.value)}
                        placeholder="e.g. 74.5"
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="bio-rhr" className="block text-xs font-medium text-slate-300">
                        RHR (bpm)
                      </label>
                      <input
                        id="bio-rhr"
                        type="number"
                        min={25}
                        max={240}
                        value={bioRestingHr}
                        onChange={(e) => setBioRestingHr(e.target.value)}
                        placeholder="e.g. 52"
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="bio-sleep"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Sleep (hrs)
                      </label>
                      <input
                        id="bio-sleep"
                        type="number"
                        step="0.1"
                        min={0}
                        max={24}
                        value={bioSleepHours}
                        onChange={(e) => setBioSleepHours(e.target.value)}
                        placeholder="e.g. 7.8"
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Daily physiological check-ins update your readiness KPI and persist strictly to{" "}
                    <code className="font-mono text-slate-400">fitness.BiometricLog</code>.
                  </p>

                  {bioFeedback && (
                    <div
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        bioFeedback.type === "success"
                          ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-200"
                          : "border-rose-500/30 bg-rose-950/40 text-rose-200"
                      }`}
                    >
                      {bioFeedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={creatingBio}
                    className="w-full rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-400 disabled:opacity-50"
                  >
                    {creatingBio ? "Recording Telemetry..." : "Record Biometric Log"}
                  </button>
                </form>
              </div>
            </section>

            {/* Telemetry Lists: Workouts + Training Plans + Biometrics */}
            <div className="grid gap-8 lg:grid-cols-12">
              {/* Left 7 Columns: Recent Workout Sessions */}
              <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-7">
                <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div>
                    <span className="font-mono text-[11px] text-emerald-300">
                      GET /api/v1/fitness/workouts
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-white">
                      Workout Session Telemetry ({workouts.length})
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    User-scoped ({profile.email})
                  </span>
                </div>

                {workouts.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                    No workout sessions logged yet. Use the form above to record your first session.
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {workouts.map((session) => (
                      <li
                        key={session.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/80 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                                {session.activityType}
                              </span>
                              <h3 className="text-sm font-semibold text-white">{session.title}</h3>
                            </div>
                            {session.planTitle && (
                              <div className="mt-1 font-mono text-[11px] text-sky-300">
                                Plan: {session.planTitle}
                              </div>
                            )}
                          </div>

                          <time
                            dateTime={session.performedAt}
                            className="font-mono text-[11px] text-slate-500"
                          >
                            {new Date(session.performedAt).toLocaleString()}
                          </time>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs text-slate-300">
                          <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1">
                            {session.durationMinutes} min
                          </span>
                          {session.caloriesBurned !== null && (
                            <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-indigo-300">
                              {session.caloriesBurned} kcal
                            </span>
                          )}
                          {session.perceivedExertion !== null && (
                            <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-amber-300">
                              RPE {session.perceivedExertion}/10
                            </span>
                          )}
                        </div>

                        {session.notes && (
                          <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                            {session.notes}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Right 5 Columns: Training Plans & Biometric History */}
              <div className="space-y-8 lg:col-span-5">
                {/* Training Plans List */}
                <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                  <div className="border-b border-slate-800/80 pb-4">
                    <span className="font-mono text-[11px] text-sky-300">
                      GET /api/v1/fitness/plans
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-white">
                      Training Plans ({plans.length})
                    </h2>
                  </div>

                  {plans.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-5 text-center text-xs text-slate-400">
                      No training plans created yet.
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {plans.map((plan) => (
                        <li
                          key={plan.id}
                          className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-xs font-bold text-white">{plan.title}</h3>
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                plan.isActive
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                  : "border-slate-700 bg-slate-800 text-slate-400"
                              }`}
                            >
                              {plan.isActive ? "ACTIVE" : "ARCHIVED"}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-400">{plan.goal}</p>
                          <div className="mt-2.5 flex flex-wrap gap-2 font-mono text-[11px] text-slate-400">
                            <span className="text-sky-300">{plan.difficulty}</span>
                            <span>•</span>
                            <span>{plan.durationWeeks} weeks</span>
                            <span>•</span>
                            <span>{plan.workoutCount ?? 0} session(s)</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Biometric History */}
                <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                  <div className="border-b border-slate-800/80 pb-4">
                    <span className="font-mono text-[11px] text-indigo-300">
                      GET /api/v1/fitness/biometrics
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-white">
                      Biometric Telemetry Log ({biometrics.length})
                    </h2>
                  </div>

                  {biometrics.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-5 text-center text-xs text-slate-400">
                      No biometric readings recorded yet.
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-2.5">
                      {biometrics.map((bio) => {
                        const accent = formatReadinessAccent(bio.readinessScore);
                        return (
                          <li
                            key={bio.id}
                            className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${accent.badgeClass}`}
                              >
                                Readiness {bio.readinessScore}/100
                              </span>
                              <time
                                dateTime={bio.recordedAt}
                                className="font-mono text-[11px] text-slate-500"
                              >
                                {new Date(bio.recordedAt).toLocaleDateString()}
                              </time>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-slate-300">
                              <span>
                                Weight:{" "}
                                <strong>
                                  {bio.weightKg !== null ? `${bio.weightKg} kg` : "—"}
                                </strong>
                              </span>
                              <span>
                                RHR:{" "}
                                <strong>
                                  {bio.restingHeartRate !== null
                                    ? `${bio.restingHeartRate} bpm`
                                    : "—"}
                                </strong>
                              </span>
                              <span>
                                Sleep:{" "}
                                <strong>
                                  {bio.sleepHours !== null ? `${bio.sleepHours} h` : "—"}
                                </strong>
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
