import {
  ApiErrorResponseSchema,
  AuthTokensApiResponseSchema,
  CurrentUserApiResponseSchema,
  LoginRequestSchema,
  LogoutApiResponseSchema,
  RegisterRequestSchema,
  type ApiErrorDetail,
  type AuthTokensResponse,
  type CurrentUserProfile,
  type LoginRequest,
  type RegisterRequest,
} from "@repo/contracts";
import { getApiBaseUrl } from "./api";

const STORAGE_KEY = "scientist_shield.auth.v1";

export interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: string;
}

export class AuthApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(message: string, status: number, code: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = "AuthApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function readStoredSession(): StoredAuthSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (
      typeof parsed.accessToken === "string" &&
      parsed.accessToken.length > 0 &&
      typeof parsed.refreshToken === "string" &&
      parsed.refreshToken.length > 0 &&
      typeof parsed.refreshExpiresAt === "string"
    ) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        refreshExpiresAt: parsed.refreshExpiresAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeStoredSession(tokens: AuthTokensResponse): StoredAuthSession {
  const session: StoredAuthSession = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    refreshExpiresAt: tokens.refreshExpiresAt,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }
  return session;
}

export function clearStoredSession(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

async function parseErrorResponse(response: Response): Promise<AuthApiClientError> {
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
    // Fall through to generic status error
  }

  return new AuthApiClientError(
    `Request failed with HTTP ${response.status}`,
    response.status,
    "HTTP_ERROR",
  );
}

export async function registerWithApi(input: RegisterRequest): Promise<AuthTokensResponse> {
  const payload = RegisterRequestSchema.parse(input);
  const response = await fetch(`${getApiBaseUrl()}/api/v1/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const json: unknown = await response.json();
  const validated = AuthTokensApiResponseSchema.parse(json);
  writeStoredSession(validated.data);
  return validated.data;
}

export async function loginWithApi(input: LoginRequest): Promise<AuthTokensResponse> {
  const payload = LoginRequestSchema.parse(input);
  const response = await fetch(`${getApiBaseUrl()}/api/v1/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const json: unknown = await response.json();
  const validated = AuthTokensApiResponseSchema.parse(json);
  writeStoredSession(validated.data);
  return validated.data;
}

export async function refreshWithApi(refreshToken: string): Promise<AuthTokensResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const json: unknown = await response.json();
  const validated = AuthTokensApiResponseSchema.parse(json);
  writeStoredSession(validated.data);
  return validated.data;
}

export async function fetchCurrentUserWithApi(accessToken: string): Promise<CurrentUserProfile> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/auth/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const json: unknown = await response.json();
  const validated = CurrentUserApiResponseSchema.parse(json);
  return validated.data;
}

export async function logoutWithApi(): Promise<void> {
  const session = readStoredSession();
  try {
    if (session) {
      const response = await fetch(`${getApiBaseUrl()}/api/v1/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });

      if (response.ok) {
        const json: unknown = await response.json();
        LogoutApiResponseSchema.safeParse(json);
      }
    }
  } finally {
    clearStoredSession();
  }
}

/**
 * Loads the authenticated user's profile via `GET /api/v1/auth/me`, automatically
 * rotating tokens via `POST /api/v1/auth/refresh` if the short-lived access token expired.
 */
export async function resolveAuthenticatedSession(): Promise<{
  profile: CurrentUserProfile;
  session: StoredAuthSession;
} | null> {
  const stored = readStoredSession();
  if (!stored) {
    return null;
  }

  try {
    const profile = await fetchCurrentUserWithApi(stored.accessToken);
    return { profile, session: stored };
  } catch (error) {
    if (error instanceof AuthApiClientError && error.status === 401 && stored.refreshToken) {
      try {
        const rotated = await refreshWithApi(stored.refreshToken);
        const updatedSession = readStoredSession() ?? {
          accessToken: rotated.accessToken,
          refreshToken: rotated.refreshToken,
          refreshExpiresAt: rotated.refreshExpiresAt,
        };
        return {
          profile: rotated.user,
          session: updatedSession,
        };
      } catch {
        clearStoredSession();
        return null;
      }
    }

    if (error instanceof AuthApiClientError && (error.status === 401 || error.status === 403)) {
      clearStoredSession();
      return null;
    }

    throw error;
  }
}
