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
  if (typeof window !== "undefined") {
    // In the browser, always use same-origin relative paths (`/api/v1/*`) proxied by Next.js rewrites.
    // This eliminates cross-origin failures and hardcoded bridge-IP timeouts across localhost / LAN hosts.
    return "";
  }
  const raw =
    process.env.INTERNAL_API_URL ??
    process.env.API_INTERNAL_URL ??
    "http://127.0.0.1:3001";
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
