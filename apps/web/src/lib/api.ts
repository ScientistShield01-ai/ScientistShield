import {
  HealthCheckPayload,
  HealthCheckResponseSchema,
} from "@repo/contracts";

export interface HealthFetchResult {
  reachable: boolean;
  endpoint: string;
  httpStatus?: number;
  payload?: HealthCheckPayload;
  errorMessage?: string;
  checkedAt: string;
}

export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL ?? "http://192.168.240.1:3000";
  return raw.replace(/\/+$/, "");
}

/**
 * Fetches `/api/v1/health` from `apps/api` and validates the payload against
 * `@repo/contracts` (`HealthCheckResponseSchema`).
 *
 * ARCHITECTURE RULE (AGENTS.md Rule 3):
 * `apps/web` communicates exclusively with `apps/api` and never calls
 * `apps/ai-service` or `@repo/database` directly.
 */
export async function fetchSystemHealth(): Promise<HealthFetchResult> {
  const endpoint = `${getApiBaseUrl()}/api/v1/health`;
  const checkedAt = new Date().toISOString();

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });

    const json: unknown = await response.json();
    const parsed = HealthCheckResponseSchema.safeParse(json);

    if (!parsed.success) {
      return {
        reachable: true,
        endpoint,
        httpStatus: response.status,
        errorMessage: "Received malformed health payload that failed contract validation.",
        checkedAt,
      };
    }

    return {
      reachable: true,
      endpoint,
      httpStatus: response.status,
      payload: parsed.data.data,
      checkedAt,
    };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Unable to connect to NestJS API gateway";
    return {
      reachable: false,
      endpoint,
      errorMessage: reason,
      checkedAt,
    };
  }
}
