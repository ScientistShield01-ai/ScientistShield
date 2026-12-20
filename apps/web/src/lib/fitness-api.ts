import {
  ApiErrorResponseSchema,
  BiometricLogListApiResponseSchema,
  CreateBiometricLogApiResponseSchema,
  CreateBiometricLogRequestSchema,
  CreateTrainingPlanApiResponseSchema,
  CreateTrainingPlanRequestSchema,
  CreateWorkoutSessionApiResponseSchema,
  CreateWorkoutSessionRequestSchema,
  FitnessDashboardSummaryApiResponseSchema,
  TrainingPlanListApiResponseSchema,
  WorkoutSessionListApiResponseSchema,
  type BiometricLogListResponse,
  type BiometricLogSummary,
  type CreateBiometricLogRequest,
  type CreateTrainingPlanRequest,
  type CreateWorkoutSessionRequest,
  type FitnessDashboardSummary,
  type TrainingPlanListResponse,
  type TrainingPlanSummary,
  type WorkoutSessionListResponse,
  type WorkoutSessionSummary,
} from "@repo/contracts";
import { getApiBaseUrl } from "./api";
import {
  AuthApiClientError,
  clearStoredSession,
  readStoredSession,
  refreshWithApi,
} from "./auth-api";

async function parseFitnessApiError(response: Response): Promise<AuthApiClientError> {
  try {
    const json: unknown = await response.json();
    const parsed = ApiErrorResponseSchema.safeParse(json);
    if (parsed.success) {
      return new AuthApiClientError(
        parsed.data.error.message,
        response.status,
        parsed.data.error.code,
        parsed.data.error.details,
      );
    }
  } catch {
    // Fall through to generic HTTP status error
  }

  return new AuthApiClientError(
    `Fitness API request failed with HTTP ${response.status}`,
    response.status,
    response.status === 403 ? "FORBIDDEN" : "HTTP_ERROR",
  );
}

/**
 * Executes an authenticated request strictly against `apps/api` (`/api/v1/fitness/*`).
 * Automatically rotates short-lived access tokens on 401 while preserving 403 entitlement errors.
 */
async function authorizedFitnessFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const stored = readStoredSession();
  if (!stored) {
    throw new AuthApiClientError("Authentication required", 401, "UNAUTHORIZED");
  }

  const execute = (accessToken: string) =>
    fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers ?? {}),
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

  let response = await execute(stored.accessToken);

  if (response.status === 401 && stored.refreshToken) {
    try {
      const rotated = await refreshWithApi(stored.refreshToken);
      response = await execute(rotated.accessToken);
    } catch {
      clearStoredSession();
      throw new AuthApiClientError("Session expired. Please sign in again.", 401, "UNAUTHORIZED");
    }
  }

  if (!response.ok) {
    throw await parseFitnessApiError(response);
  }

  return response;
}

export async function fetchFitnessSummary(): Promise<FitnessDashboardSummary> {
  const response = await authorizedFitnessFetch("/api/v1/fitness/summary", {
    method: "GET",
  });
  const json: unknown = await response.json();
  return FitnessDashboardSummaryApiResponseSchema.parse(json).data;
}

export async function fetchTrainingPlans(): Promise<TrainingPlanListResponse> {
  const response = await authorizedFitnessFetch("/api/v1/fitness/plans", {
    method: "GET",
  });
  const json: unknown = await response.json();
  return TrainingPlanListApiResponseSchema.parse(json).data;
}

export async function createTrainingPlan(
  input: CreateTrainingPlanRequest,
): Promise<TrainingPlanSummary> {
  const payload = CreateTrainingPlanRequestSchema.parse(input);
  const response = await authorizedFitnessFetch("/api/v1/fitness/plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return CreateTrainingPlanApiResponseSchema.parse(json).data;
}

export async function fetchWorkoutSessions(): Promise<WorkoutSessionListResponse> {
  const response = await authorizedFitnessFetch("/api/v1/fitness/workouts", {
    method: "GET",
  });
  const json: unknown = await response.json();
  return WorkoutSessionListApiResponseSchema.parse(json).data;
}

export async function createWorkoutSession(
  input: CreateWorkoutSessionRequest,
): Promise<WorkoutSessionSummary> {
  const payload = CreateWorkoutSessionRequestSchema.parse(input);
  const response = await authorizedFitnessFetch("/api/v1/fitness/workouts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return CreateWorkoutSessionApiResponseSchema.parse(json).data;
}

export async function fetchBiometricLogs(): Promise<BiometricLogListResponse> {
  const response = await authorizedFitnessFetch("/api/v1/fitness/biometrics", {
    method: "GET",
  });
  const json: unknown = await response.json();
  return BiometricLogListApiResponseSchema.parse(json).data;
}

export async function createBiometricLog(
  input: CreateBiometricLogRequest,
): Promise<BiometricLogSummary> {
  const payload = CreateBiometricLogRequestSchema.parse(input);
  const response = await authorizedFitnessFetch("/api/v1/fitness/biometrics", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return CreateBiometricLogApiResponseSchema.parse(json).data;
}
