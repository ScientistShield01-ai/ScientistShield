import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { ComponentHealth } from "@repo/contracts";
import type { AppEnv } from "../../../config/env.schema";

export interface InternalAiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

/**
 * Internal service-to-service client for `apps/ai-service` (Python FastAPI).
 *
 * SECURITY BOUNDARY (AGENTS.md Rule 3):
 * - Private internal proxy owned by the `ai` bounded context.
 * - Authenticates every request using `X-Internal-Token` from `AI_SERVICE_INTERNAL_TOKEN`.
 * - Never expose raw upstream URLs or internal tokens to external callers.
 */
@Injectable()
export class AiProxyService {
  private readonly baseUrl: string;
  private readonly internalToken: string | undefined;

  constructor(private readonly configService: ConfigService<AppEnv, true>) {
    const configuredUrl = this.configService.get("AI_SERVICE_INTERNAL_URL", { infer: true });
    this.baseUrl = configuredUrl.replace(/\/+$/, "");
    this.internalToken = this.configService.get("AI_SERVICE_INTERNAL_TOKEN", { infer: true });
  }

  private buildHeaders(extraHeaders?: Record<string, string>, hasBody = false): Record<string, string> {
    if (!this.internalToken || this.internalToken.trim().length === 0) {
      throw new ServiceUnavailableException(
        "Internal AI service authentication token is not configured",
      );
    }

    return {
      Accept: "application/json",
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...extraHeaders,
      "X-Internal-Token": this.internalToken,
    };
  }

  private resolveUrl(path: string): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${this.baseUrl}${normalizedPath}`;
  }

  async request<T>(path: string, options: InternalAiRequestOptions = {}): Promise<T> {
    const { method = "GET", body, headers, timeoutMs = 10_000 } = options;
    const hasBody = body !== undefined;
    const requestHeaders = this.buildHeaders(headers, hasBody);

    let response: Response;
    try {
      response = await fetch(this.resolveUrl(path), {
        method,
        headers: requestHeaders,
        body: hasBody ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new ServiceUnavailableException("Internal AI service is unreachable");
    }

    if (response.status === 401 || response.status === 403) {
      throw new UnauthorizedException("Internal AI service rejected service token");
    }

    if (!response.ok) {
      throw new BadGatewayException(`Internal AI service responded with status ${response.status}`);
    }

    return (await response.json()) as T;
  }

  async stream(
    path: string,
    options: InternalAiRequestOptions = {},
  ): Promise<ReadableStream<Uint8Array>> {
    const { method = "POST", body, headers, timeoutMs = 60_000 } = options;
    const hasBody = body !== undefined;
    const requestHeaders = this.buildHeaders(
      {
        Accept: "text/event-stream",
        ...headers,
      },
      hasBody,
    );

    let response: Response;
    try {
      response = await fetch(this.resolveUrl(path), {
        method,
        headers: requestHeaders,
        body: hasBody ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new ServiceUnavailableException("Internal AI streaming service is unreachable");
    }

    if (!response.ok || !response.body) {
      throw new BadGatewayException(
        `Internal AI streaming request failed with status ${response.status}`,
      );
    }

    return response.body;
  }

  async checkHealth(): Promise<ComponentHealth> {
    if (!this.internalToken || this.internalToken.trim().length === 0) {
      return {
        status: "unconfigured",
        message: "AI_SERVICE_INTERNAL_TOKEN is not configured",
      };
    }

    const startedAt = performance.now();
    try {
      const response = await fetch(this.resolveUrl("/internal/ping"), {
        method: "GET",
        headers: {
          Accept: "application/json",
          "X-Internal-Token": this.internalToken,
        },
        signal: AbortSignal.timeout(1_500),
      });

      const latencyMs = Math.round(performance.now() - startedAt);

      if (response.ok) {
        return {
          status: "up",
          latencyMs,
        };
      }

      if (response.status === 401 || response.status === 403) {
        return {
          status: "degraded",
          latencyMs,
          message: "Internal token mismatch with ai-service",
        };
      }

      return {
        status: "degraded",
        latencyMs,
        message: `ai-service returned HTTP ${response.status}`,
      };
    } catch {
      return {
        status: "down",
        latencyMs: Math.round(performance.now() - startedAt),
        message: "Internal ai-service is offline",
      };
    }
  }
}
