import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  BiometricLogListResponse,
  BiometricLogSummary,
  FitnessDashboardSummary,
  ParsedCreateBiometricLogRequest,
  ParsedCreateTrainingPlanRequest,
  ParsedCreateWorkoutSessionRequest,
  TrainingPlanListResponse,
  TrainingPlanSummary,
  WorkoutSessionListResponse,
  WorkoutSessionSummary,
} from "@repo/contracts";
import type { BiometricLog, TrainingPlan, WorkoutSession } from "@repo/database";
import { DatabaseService } from "../../database/database.module";
import type { AuthenticatedRequestUser } from "../core";

const TRAILING_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const RECENT_SESSIONS_LIMIT = 5;
const MAX_LIST_ITEMS = 50;

type WorkoutSessionWithPlanTitle = WorkoutSession & {
  plan?: { title: string } | null;
};

type TrainingPlanWithCount = TrainingPlan & {
  _count?: { sessions: number };
};

/**
 * Domain service for the `fitness` bounded context.
 *
 * STRICT ARCHITECTURE BOUNDARIES (AGENTS.md Rules 1 & 2):
 * - Queries and mutates ONLY models in the `fitness` PostgreSQL schema
 *   (`TrainingPlan`, `WorkoutSession`, `BiometricLog`).
 * - Scopes every read and write strictly by opaque scalar `{ tenantId, userId }` UUIDs
 *   with zero cross-schema foreign keys or cross-schema joins.
 */
@Injectable()
export class FitnessService {
  constructor(private readonly db: DatabaseService) {}

  async getDashboardSummary(
    principal: AuthenticatedRequestUser,
  ): Promise<FitnessDashboardSummary> {
    return this.getDashboardSummaryForScope(principal.tenantId, principal.userId);
  }

  async getDashboardSummaryForScope(
    tenantId: string,
    userId: string,
  ): Promise<FitnessDashboardSummary> {
    const weekStart = new Date(Date.now() - TRAILING_WEEK_MS);

    const [weeklyAggregate, activePlanCount, latestBiometric, recentSessions] =
      await Promise.all([
        this.db.workoutSession.aggregate({
          where: {
            tenantId,
            userId,
            performedAt: { gte: weekStart },
          },
          _count: { _all: true },
          _sum: {
            durationMinutes: true,
            caloriesBurned: true,
          },
        }),
        this.db.trainingPlan.count({
          where: {
            tenantId,
            userId,
            isActive: true,
          },
        }),
        this.db.biometricLog.findFirst({
          where: {
            tenantId,
            userId,
          },
          orderBy: [{ recordedAt: "desc" }, { createdAt: "desc" }],
        }),
        this.db.workoutSession.findMany({
          where: {
            tenantId,
            userId,
          },
          include: {
            plan: {
              select: { title: true },
            },
          },
          orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }],
          take: RECENT_SESSIONS_LIMIT,
        }),
      ]);

    const mappedBiometric = latestBiometric ? this.mapBiometricLog(latestBiometric) : null;

    return {
      weeklyWorkoutCount: weeklyAggregate._count._all,
      weeklyDurationMinutes: weeklyAggregate._sum.durationMinutes ?? 0,
      weeklyCaloriesBurned: weeklyAggregate._sum.caloriesBurned ?? 0,
      activePlanCount,
      latestReadinessScore: mappedBiometric ? mappedBiometric.readinessScore : null,
      latestBiometric: mappedBiometric,
      recentSessions: recentSessions.map((session) => this.mapWorkoutSession(session)),
    };
  }

  async listTrainingPlans(
    principal: AuthenticatedRequestUser,
  ): Promise<TrainingPlanListResponse> {
    const rows = await this.db.trainingPlan.findMany({
      where: {
        tenantId: principal.tenantId,
        userId: principal.userId,
      },
      include: {
        _count: {
          select: { sessions: true },
        },
      },
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      take: MAX_LIST_ITEMS,
    });

    return {
      plans: rows.map((row) => this.mapTrainingPlan(row)),
    };
  }

  async createTrainingPlan(
    principal: AuthenticatedRequestUser,
    input: ParsedCreateTrainingPlanRequest,
  ): Promise<TrainingPlanSummary> {
    const created = await this.db.trainingPlan.create({
      data: {
        tenantId: principal.tenantId,
        userId: principal.userId,
        title: input.title,
        goal: input.goal,
        difficulty: input.difficulty,
        durationWeeks: input.durationWeeks,
        isActive: input.isActive,
      },
      include: {
        _count: {
          select: { sessions: true },
        },
      },
    });

    return this.mapTrainingPlan(created);
  }

  async listWorkoutSessions(
    principal: AuthenticatedRequestUser,
  ): Promise<WorkoutSessionListResponse> {
    const rows = await this.db.workoutSession.findMany({
      where: {
        tenantId: principal.tenantId,
        userId: principal.userId,
      },
      include: {
        plan: {
          select: { title: true },
        },
      },
      orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }],
      take: MAX_LIST_ITEMS,
    });

    return {
      workouts: rows.map((row) => this.mapWorkoutSession(row)),
    };
  }

  async createWorkoutSession(
    principal: AuthenticatedRequestUser,
    input: ParsedCreateWorkoutSessionRequest,
  ): Promise<WorkoutSessionSummary> {
    if (input.planId) {
      const ownedPlan = await this.db.trainingPlan.findFirst({
        where: {
          id: input.planId,
          tenantId: principal.tenantId,
          userId: principal.userId,
        },
        select: { id: true },
      });

      if (!ownedPlan) {
        throw new NotFoundException({
          code: "TRAINING_PLAN_NOT_FOUND",
          message: "Referenced training plan does not exist for the authenticated user and tenant",
        });
      }
    }

    const created = await this.db.workoutSession.create({
      data: {
        tenantId: principal.tenantId,
        userId: principal.userId,
        planId: input.planId ?? null,
        title: input.title,
        activityType: input.activityType,
        durationMinutes: input.durationMinutes,
        caloriesBurned: input.caloriesBurned ?? null,
        perceivedExertion: input.perceivedExertion ?? null,
        notes: input.notes && input.notes.length > 0 ? input.notes : null,
        performedAt: input.performedAt ? new Date(input.performedAt) : new Date(),
      },
      include: {
        plan: {
          select: { title: true },
        },
      },
    });

    return this.mapWorkoutSession(created);
  }

  async listBiometricLogs(
    principal: AuthenticatedRequestUser,
  ): Promise<BiometricLogListResponse> {
    const rows = await this.db.biometricLog.findMany({
      where: {
        tenantId: principal.tenantId,
        userId: principal.userId,
      },
      orderBy: [{ recordedAt: "desc" }, { createdAt: "desc" }],
      take: MAX_LIST_ITEMS,
    });

    return {
      biometrics: rows.map((row) => this.mapBiometricLog(row)),
    };
  }

  async createBiometricLog(
    principal: AuthenticatedRequestUser,
    input: ParsedCreateBiometricLogRequest,
  ): Promise<BiometricLogSummary> {
    const created = await this.db.biometricLog.create({
      data: {
        tenantId: principal.tenantId,
        userId: principal.userId,
        weightKg: input.weightKg ?? null,
        restingHeartRate: input.restingHeartRate ?? null,
        sleepHours: input.sleepHours ?? null,
        readinessScore: input.readinessScore,
        recordedAt: input.recordedAt ? new Date(input.recordedAt) : new Date(),
      },
    });

    return this.mapBiometricLog(created);
  }

  private mapTrainingPlan(plan: TrainingPlanWithCount): TrainingPlanSummary {
    return {
      id: plan.id,
      tenantId: plan.tenantId,
      userId: plan.userId,
      title: plan.title,
      goal: plan.goal,
      difficulty: plan.difficulty,
      durationWeeks: plan.durationWeeks,
      isActive: plan.isActive,
      workoutCount: plan._count?.sessions ?? 0,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
    };
  }

  private mapWorkoutSession(session: WorkoutSessionWithPlanTitle): WorkoutSessionSummary {
    return {
      id: session.id,
      tenantId: session.tenantId,
      userId: session.userId,
      planId: session.planId,
      planTitle: session.plan?.title ?? null,
      title: session.title,
      activityType: session.activityType,
      durationMinutes: session.durationMinutes,
      caloriesBurned: session.caloriesBurned,
      perceivedExertion: session.perceivedExertion,
      notes: session.notes,
      performedAt: session.performedAt.toISOString(),
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
    };
  }

  private mapBiometricLog(log: BiometricLog): BiometricLogSummary {
    return {
      id: log.id,
      tenantId: log.tenantId,
      userId: log.userId,
      weightKg: log.weightKg,
      restingHeartRate: log.restingHeartRate,
      sleepHours: log.sleepHours,
      readinessScore: log.readinessScore,
      recordedAt: log.recordedAt.toISOString(),
      createdAt: log.createdAt.toISOString(),
      updatedAt: log.updatedAt.toISOString(),
    };
  }
}
