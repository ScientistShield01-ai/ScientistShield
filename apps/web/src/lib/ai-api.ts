import {
  AiChatApiResponseSchema,
  AiChatRequestSchema,
  ApiErrorResponseSchema,
  IngestDocumentApiResponseSchema,
  IngestDocumentRequestSchema,
  KnowledgeDocumentListApiResponseSchema,
  SemanticSearchApiResponseSchema,
  SemanticSearchRequestSchema,
  type AiChatRequest,
  type AiChatResponse,
  type IngestDocumentRequest,
  type KnowledgeDocumentListResponse,
  type KnowledgeDocumentSummary,
  type SemanticSearchRequest,
  type SemanticSearchResponse,
} from "@repo/contracts";
import { getApiBaseUrl } from "./api";
import {
  AuthApiClientError,
  clearStoredSession,
  readStoredSession,
  refreshWithApi,
} from "./auth-api";

async function parseAiApiError(response: Response): Promise<AuthApiClientError> {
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
    `AI gateway request failed with HTTP ${response.status}`,
    response.status,
    response.status === 403 ? "FORBIDDEN" : "HTTP_ERROR",
  );
}

/**
 * Executes an authenticated request strictly against `apps/api` (`/api/v1/ai/*`).
 *
 * ARCHITECTURE RULE (AGENTS.md Rule 3):
 * `apps/web` communicates exclusively with `apps/api` and NEVER calls `apps/ai-service`.
 * Automatically rotates short-lived access tokens on 401 while preserving 403 entitlement errors.
 */
async function authorizedAiFetch(path: string, init: RequestInit = {}): Promise<Response> {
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
    throw await parseAiApiError(response);
  }

  return response;
}

export async function fetchKnowledgeDocuments(): Promise<KnowledgeDocumentListResponse> {
  const response = await authorizedAiFetch("/api/v1/ai/documents", {
    method: "GET",
  });
  const json: unknown = await response.json();
  return KnowledgeDocumentListApiResponseSchema.parse(json).data;
}

export async function ingestKnowledgeDocument(
  input: IngestDocumentRequest,
): Promise<KnowledgeDocumentSummary> {
  const payload = IngestDocumentRequestSchema.parse(input);
  const response = await authorizedAiFetch("/api/v1/ai/documents", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return IngestDocumentApiResponseSchema.parse(json).data;
}

export async function searchKnowledgeBase(
  input: SemanticSearchRequest,
): Promise<SemanticSearchResponse> {
  const payload = SemanticSearchRequestSchema.parse(input);
  const response = await authorizedAiFetch("/api/v1/ai/search", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return SemanticSearchApiResponseSchema.parse(json).data;
}

export async function sendAiChatMessage(input: AiChatRequest): Promise<AiChatResponse> {
  const payload = AiChatRequestSchema.parse(input);
  const response = await authorizedAiFetch("/api/v1/ai/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const json: unknown = await response.json();
  return AiChatApiResponseSchema.parse(json).data;
}
