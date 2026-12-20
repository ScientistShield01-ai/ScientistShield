import { z } from "zod";
import { createApiSuccessResponseSchema } from "./api";

export const TRAINING_DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "ELITE"] as const;
export const TrainingDifficultySchema = z.enum(TRAINING_DIFFICULTIES);
export type TrainingDifficulty = z.infer<typeof TrainingDifficultySchema>;

export const WORKOUT_ACTIVITY_TYPES = [
  "STRENGTH",
  "CARDIO",
  "HIIT",
  "MOBILITY",
  "RUNNING",
  "CYCLING",
  "SWIMMING",
  "RECOVERY",
] as const;
export const WorkoutActivityTypeSchema = z.enum(WORKOUT_ACTIVITY_TYPES);
export type WorkoutActivityType = z.infer<typeof WorkoutActivityTypeSchema>;

export const CreateTrainingPlanRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Training plan title must be at least 2 characters")
    .max(160, "Training plan title must be at most 160 characters"),
  goal: z
    .string()
    .trim()
    .min(2, "Goal must be at least 2 characters")
    .max(400, "Goal must be at most 400 characters"),
  difficulty: TrainingDifficultySchema.default("INTERMEDIATE"),
  durationWeeks: z.coerce
    .number()
    .int()
    .min(1, "Duration must be at least 1 week")
    .max(104, "Duration must be at most 104 weeks"),
  isActive: z.boolean().default(true),
});
export type CreateTrainingPlanRequest = z.input<typeof CreateTrainingPlanRequestSchema>;
export type ParsedCreateTrainingPlanRequest = z.output<typeof CreateTrainingPlanRequestSchema>;

export const TrainingPlanSummarySchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string().min(1),
  goal: z.string().min(1),
  difficulty: TrainingDifficultySchema,
  durationWeeks: z.number().int().positive(),
  isActive: z.boolean(),
  workoutCount: z.number().int().nonnegative().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type TrainingPlanSummary = z.infer<typeof TrainingPlanSummarySchema>;

export const TrainingPlanListResponseSchema = z.object({
  plans: z.array(TrainingPlanSummarySchema),
});
export type TrainingPlanListResponse = z.infer<typeof TrainingPlanListResponseSchema>;

export const CreateWorkoutSessionRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Workout title must be at least 2 characters")
    .max(160, "Workout title must be at most 160 characters"),
  activityType: WorkoutActivityTypeSchema.default("STRENGTH"),
  planId: z.string().uuid().nullable().optional(),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(1, "Workout duration must be at least 1 minute")
    .max(1440, "Workout duration cannot exceed 1,440 minutes"),
  caloriesBurned: z.coerce
    .number()
    .int()
    .min(0, "Calories burned cannot be negative")
    .max(15_000, "Calories burned cannot exceed 15,000")
    .nullable()
    .optional(),
  perceivedExertion: z.coerce
    .number()
    .int()
    .min(1, "Perceived exertion (RPE) must be between 1 and 10")
    .max(10, "Perceived exertion (RPE) must be between 1 and 10")
    .nullable()
    .optional(),
  notes: z
    .string()
    .trim()
    .max(2_000, "Notes must be at most 2,000 characters")
    .nullable()
    .optional(),
  performedAt: z.string().datetime().optional(),
});
export type CreateWorkoutSessionRequest = z.input<typeof CreateWorkoutSessionRequestSchema>;
export type ParsedCreateWorkoutSessionRequest = z.output<typeof CreateWorkoutSessionRequestSchema>;

export const WorkoutSessionSummarySchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  userId: z.string().uuid(),
  planId: z.string().uuid().nullable(),
  planTitle: z.string().nullable().optional(),
  title: z.string().min(1),
  activityType: WorkoutActivityTypeSchema,
  durationMinutes: z.number().int().positive(),
  caloriesBurned: z.number().int().nonnegative().nullable(),
  perceivedExertion: z.number().int().min(1).max(10).nullable(),
  notes: z.string().nullable(),
  performedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkoutSessionSummary = z.infer<typeof WorkoutSessionSummarySchema>;

export const WorkoutSessionListResponseSchema = z.object({
  workouts: z.array(WorkoutSessionSummarySchema),
});
export type WorkoutSessionListResponse = z.infer<typeof WorkoutSessionListResponseSchema>;

export const CreateBiometricLogRequestSchema = z.object({
  weightKg: z.coerce
    .number()
    .min(20, "Weight must be at least 20 kg")
    .max(400, "Weight must be at most 400 kg")
    .nullable()
    .optional(),
  restingHeartRate: z.coerce
    .number()
    .int()
    .min(25, "Resting heart rate must be at least 25 bpm")
    .max(240, "Resting heart rate must be at most 240 bpm")
    .nullable()
    .optional(),
  sleepHours: z.coerce
    .number()
    .min(0, "Sleep hours cannot be negative")
    .max(24, "Sleep hours cannot exceed 24")
    .nullable()
    .optional(),
  readinessScore: z.coerce
    .number()
    .int()
    .min(0, "Readiness score must be between 0 and 100")
    .max(100, "Readiness score must be between 0 and 100"),
  recordedAt: z.string().datetime().optional(),
});
export type CreateBiometricLogRequest = z.input<typeof CreateBiometricLogRequestSchema>;
export type ParsedCreateBiometricLogRequest = z.output<typeof CreateBiometricLogRequestSchema>;

export const BiometricLogSummarySchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  userId: z.string().uuid(),
  weightKg: z.number().nullable(),
  restingHeartRate: z.number().int().nullable(),
  sleepHours: z.number().nullable(),
  readinessScore: z.number().int().min(0).max(100),
  recordedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type BiometricLogSummary = z.infer<typeof BiometricLogSummarySchema>;

export const BiometricLogListResponseSchema = z.object({
  biometrics: z.array(BiometricLogSummarySchema),
});
export type BiometricLogListResponse = z.infer<typeof BiometricLogListResponseSchema>;

export const FitnessDashboardSummarySchema = z.object({
  weeklyWorkoutCount: z.number().int().nonnegative(),
  weeklyDurationMinutes: z.number().int().nonnegative(),
  weeklyCaloriesBurned: z.number().int().nonnegative(),
  activePlanCount: z.number().int().nonnegative(),
  latestReadinessScore: z.number().int().min(0).max(100).nullable(),
  latestBiometric: BiometricLogSummarySchema.nullable(),
  recentSessions: z.array(WorkoutSessionSummarySchema),
});
export type FitnessDashboardSummary = z.infer<typeof FitnessDashboardSummarySchema>;

export const CreateTrainingPlanApiResponseSchema = createApiSuccessResponseSchema(
  TrainingPlanSummarySchema,
);
export type CreateTrainingPlanApiResponse = z.infer<typeof CreateTrainingPlanApiResponseSchema>;

export const TrainingPlanListApiResponseSchema = createApiSuccessResponseSchema(
  TrainingPlanListResponseSchema,
);
export type TrainingPlanListApiResponse = z.infer<typeof TrainingPlanListApiResponseSchema>;

export const CreateWorkoutSessionApiResponseSchema = createApiSuccessResponseSchema(
  WorkoutSessionSummarySchema,
);
export type CreateWorkoutSessionApiResponse = z.infer<
  typeof CreateWorkoutSessionApiResponseSchema
>;

export const WorkoutSessionListApiResponseSchema = createApiSuccessResponseSchema(
  WorkoutSessionListResponseSchema,
);
export type WorkoutSessionListApiResponse = z.infer<typeof WorkoutSessionListApiResponseSchema>;

export const CreateBiometricLogApiResponseSchema = createApiSuccessResponseSchema(
  BiometricLogSummarySchema,
);
export type CreateBiometricLogApiResponse = z.infer<typeof CreateBiometricLogApiResponseSchema>;

export const BiometricLogListApiResponseSchema = createApiSuccessResponseSchema(
  BiometricLogListResponseSchema,
);
export type BiometricLogListApiResponse = z.infer<typeof BiometricLogListApiResponseSchema>;

export const FitnessDashboardSummaryApiResponseSchema = createApiSuccessResponseSchema(
  FitnessDashboardSummarySchema,
);
export type FitnessDashboardSummaryApiResponse = z.infer<
  typeof FitnessDashboardSummaryApiResponseSchema
>;
