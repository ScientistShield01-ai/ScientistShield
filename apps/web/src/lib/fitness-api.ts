import {
  AdminCreateFitnessLessonRequestSchema,
  AdminCreateFitnessPathRequestSchema,
  AdminDeleteFitnessEntityApiResponseSchema,
  AdminUpdateFitnessLessonRequestSchema,
  AdminUpdateFitnessPathRequestSchema,
  ApiErrorResponseSchema,
  FitnessLessonDetailApiResponseSchema,
  FitnessLessonListApiResponseSchema,
  FitnessOverviewApiResponseSchema,
  FitnessPathDetailApiResponseSchema,
  FitnessPathListApiResponseSchema,
  FitnessPublicShowcaseApiResponseSchema,
  UpsertFitnessLessonProgressApiResponseSchema,
  UpsertFitnessLessonProgressRequestSchema,
  type AdminCreateFitnessLessonRequest,
  type AdminCreateFitnessPathRequest,
  type AdminDeleteFitnessEntityResponse,
  type AdminUpdateFitnessLessonRequest,
  type AdminUpdateFitnessPathRequest,
  type FitnessCatalogFilterQuery,
  type FitnessLessonDetail,
  type FitnessLessonListResponse,
  type FitnessOverviewResponse,
  type FitnessPathListResponse,
  type FitnessPathSummary,
  type FitnessPublicShowcaseResponse,
  type UpsertFitnessLessonProgressRequest,
  type UpsertFitnessLessonProgressResponse,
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
    `Fitness Studio API request failed with HTTP ${response.status}`,
    response.status,
    response.status === 403 ? "FORBIDDEN" : "HTTP_ERROR",
  );
}

function buildFilterQueryString(filters?: FitnessCatalogFilterQuery): string {
  if (!filters) {
    return "";
  }
  const params = new URLSearchParams();
  if (filters.discipline) params.set("discipline", filters.discipline);
  if (filters.discipline !== "CALISTHENICS") {
    if (filters.yogaSubModule) params.set("yogaSubModule", filters.yogaSubModule);
    if (filters.chakra) params.set("chakra", filters.chakra);
  }
  if (filters.style) params.set("style", filters.style);
  if (filters.difficulty) params.set("difficulty", filters.difficulty);
  if (filters.category) params.set("category", filters.category);
  if (filters.practiceGroup) params.set("practiceGroup", filters.practiceGroup);
  if (filters.stageNumber !== undefined) params.set("stageNumber", String(filters.stageNumber));
  if (filters.supervisionLevel) params.set("supervisionLevel", filters.supervisionLevel);
  if (filters.pathId) params.set("pathId", filters.pathId);
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

/**
 * Public unauthenticated showcase fetch (`GET /api/v1/fitness/public-showcase`).
 * Safe for both Next.js Server Components and Client Components.
 */
export async function fetchPublicFitnessShowcase(): Promise<FitnessPublicShowcaseResponse | null> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/api/v1/fitness/public-showcase`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4_500),
    });

    if (!response.ok) {
      return null;
    }

    const json: unknown = await response.json();
    const parsed = FitnessPublicShowcaseApiResponseSchema.safeParse(json);
    return parsed.success ? parsed.data.data : null;
  } catch {
    return null;
  }
}

/**
 * Executes an authenticated request strictly against `apps/api` (`/api/v1/fitness/*`).
 * Automatically rotates short-lived access tokens on 401 while preserving 403 entitlement/RBAC errors.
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

export async function fetchFitnessOverview(): Promise<FitnessOverviewResponse> {
  const response = await authorizedFitnessFetch("/api/v1/fitness/overview", {
    method: "GET",
  });
  const json: unknown = await response.json();
  return FitnessOverviewApiResponseSchema.parse(json).data;
}

export async function fetchFitnessPaths(
  filters?: FitnessCatalogFilterQuery,
): Promise<FitnessPathListResponse> {
  const qs = buildFilterQueryString(filters);
  const response = await authorizedFitnessFetch(`/api/v1/fitness/paths${qs}`, {
    method: "GET",
  });
  const json: unknown = await response.json();
  return FitnessPathListApiResponseSchema.parse(json).data;
}

export async function fetchFitnessPathDetail(idOrSlug: string): Promise<FitnessPathSummary> {
  const response = await authorizedFitnessFetch(
    `/api/v1/fitness/paths/${encodeURIComponent(idOrSlug)}`,
    {
      method: "GET",
    },
  );
  const json: unknown = await response.json();
  return FitnessPathDetailApiResponseSchema.parse(json).data;
}

export async function fetchFitnessLessons(
  filters?: FitnessCatalogFilterQuery,
): Promise<FitnessLessonListResponse> {
  const qs = buildFilterQueryString(filters);
  const response = await authorizedFitnessFetch(`/api/v1/fitness/lessons${qs}`, {
    method: "GET",
  });
  const json: unknown = await response.json();
  return FitnessLessonListApiResponseSchema.parse(json).data;
}

export async function fetchFitnessLessonDetail(idOrSlug: string): Promise<FitnessLessonDetail> {
  const response = await authorizedFitnessFetch(
    `/api/v1/fitness/lessons/${encodeURIComponent(idOrSlug)}`,
    {
      method: "GET",
    },
  );
  const json: unknown = await response.json();
  return FitnessLessonDetailApiResponseSchema.parse(json).data;
}

export async function upsertFitnessLessonProgress(
  lessonId: string,
  input: UpsertFitnessLessonProgressRequest,
): Promise<UpsertFitnessLessonProgressResponse> {
  const payload = UpsertFitnessLessonProgressRequestSchema.parse(input);
  const response = await authorizedFitnessFetch(
    `/api/v1/fitness/lessons/${encodeURIComponent(lessonId)}/progress`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  const json: unknown = await response.json();
  return UpsertFitnessLessonProgressApiResponseSchema.parse(json).data;
}

// ============================================================================
// Admin Content Studio Mutations (`@Roles('OWNER', 'ADMIN')`)
// ============================================================================

export async function adminCreateFitnessPath(
  input: AdminCreateFitnessPathRequest,
): Promise<FitnessPathSummary> {
  const payload = AdminCreateFitnessPathRequestSchema.parse(input);
  const response = await authorizedFitnessFetch("/api/v1/fitness/admin/paths", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return FitnessPathDetailApiResponseSchema.parse(json).data;
}

export async function adminUpdateFitnessPath(
  pathId: string,
  input: AdminUpdateFitnessPathRequest,
): Promise<FitnessPathSummary> {
  const payload = AdminUpdateFitnessPathRequestSchema.parse(input);
  const response = await authorizedFitnessFetch(
    `/api/v1/fitness/admin/paths/${encodeURIComponent(pathId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  const json: unknown = await response.json();
  return FitnessPathDetailApiResponseSchema.parse(json).data;
}

export async function adminDeleteFitnessPath(
  pathId: string,
): Promise<AdminDeleteFitnessEntityResponse> {
  const response = await authorizedFitnessFetch(
    `/api/v1/fitness/admin/paths/${encodeURIComponent(pathId)}`,
    {
      method: "DELETE",
    },
  );
  const json: unknown = await response.json();
  return AdminDeleteFitnessEntityApiResponseSchema.parse(json).data;
}

export async function adminCreateFitnessLesson(
  input: AdminCreateFitnessLessonRequest,
): Promise<FitnessLessonDetail> {
  const payload = AdminCreateFitnessLessonRequestSchema.parse(input);
  const response = await authorizedFitnessFetch("/api/v1/fitness/admin/lessons", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return FitnessLessonDetailApiResponseSchema.parse(json).data;
}

export async function adminUpdateFitnessLesson(
  lessonId: string,
  input: AdminUpdateFitnessLessonRequest,
): Promise<FitnessLessonDetail> {
  const payload = AdminUpdateFitnessLessonRequestSchema.parse(input);
  const response = await authorizedFitnessFetch(
    `/api/v1/fitness/admin/lessons/${encodeURIComponent(lessonId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  const json: unknown = await response.json();
  return FitnessLessonDetailApiResponseSchema.parse(json).data;
}

export async function adminDeleteFitnessLesson(
  lessonId: string,
): Promise<AdminDeleteFitnessEntityResponse> {
  const response = await authorizedFitnessFetch(
    `/api/v1/fitness/admin/lessons/${encodeURIComponent(lessonId)}`,
    {
      method: "DELETE",
    },
  );
  const json: unknown = await response.json();
  return AdminDeleteFitnessEntityApiResponseSchema.parse(json).data;
}
