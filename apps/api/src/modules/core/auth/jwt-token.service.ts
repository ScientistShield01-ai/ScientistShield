import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserRoleSchema, type UserRole } from "@repo/contracts";
import { z } from "zod";
import type { AppEnv } from "../../../config/env.schema";
import type { AuthenticatedRequestUser } from "../contracts/auth-principal";

const JwtHeaderSchema = z.object({
  alg: z.literal("HS256"),
  typ: z.literal("JWT"),
});

const AccessTokenClaimsSchema = z.object({
  sub: z.string().uuid(),
  tid: z.string().uuid(),
  email: z.string().email(),
  role: UserRoleSchema,
  roles: z.array(UserRoleSchema).min(1),
  sid: z.string().uuid().optional(),
  jti: z.string().uuid(),
  iss: z.string().min(1),
  aud: z.string().min(1),
  iat: z.number().int(),
  exp: z.number().int(),
});

export type AccessTokenClaims = z.infer<typeof AccessTokenClaimsSchema>;

export interface GeneratedRefreshToken {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
}

@Injectable()
export class JwtTokenService {
  private readonly secret: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlDays: number;
  private readonly issuer: string;
  private readonly audience: string;

  constructor(private readonly configService: ConfigService<AppEnv, true>) {
    this.secret = this.configService.get("JWT_ACCESS_SECRET", { infer: true });
    this.accessTtlSeconds = this.configService.get("JWT_ACCESS_TTL_SECONDS", { infer: true });
    this.refreshTtlDays = this.configService.get("JWT_REFRESH_TTL_DAYS", { infer: true });
    this.issuer = this.configService.get("JWT_ISSUER", { infer: true });
    this.audience = this.configService.get("JWT_AUDIENCE", { infer: true });
  }

  getAccessTokenTtlSeconds(): number {
    return this.accessTtlSeconds;
  }

  signAccessToken(principal: AuthenticatedRequestUser): string {
    const nowSeconds = Math.floor(Date.now() / 1000);
    const header = { alg: "HS256" as const, typ: "JWT" as const };
    const payload: AccessTokenClaims = {
      sub: principal.userId,
      tid: principal.tenantId,
      email: principal.email,
      role: principal.role,
      roles: principal.roles,
      ...(principal.sessionId ? { sid: principal.sessionId } : {}),
      jti: randomUUID(),
      iss: this.issuer,
      aud: this.audience,
      iat: nowSeconds,
      exp: nowSeconds + this.accessTtlSeconds,
    };

    const encodedHeader = Buffer.from(JSON.stringify(header), "utf8").toString("base64url");
    const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const signature = this.computeSignature(signingInput);

    return `${signingInput}.${signature}`;
  }

  verifyAccessToken(token: string): AccessTokenClaims {
    const segments = token.split(".");
    if (segments.length !== 3) {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Malformed access token",
      });
    }

    const [encodedHeader, encodedPayload, providedSignature] = segments as [string, string, string];
    if (!encodedHeader || !encodedPayload || !providedSignature) {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Malformed access token",
      });
    }

    let rawHeader: unknown;
    try {
      rawHeader = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8"));
    } catch {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Invalid token header",
      });
    }

    const parsedHeader = JwtHeaderSchema.safeParse(rawHeader);
    if (!parsedHeader.success) {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Unsupported JWT algorithm or header",
      });
    }

    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const expectedSignature = this.computeSignature(signingInput);

    const actualSigBuf = Buffer.from(providedSignature, "utf8");
    const expectedSigBuf = Buffer.from(expectedSignature, "utf8");
    if (
      actualSigBuf.length !== expectedSigBuf.length ||
      !timingSafeEqual(actualSigBuf, expectedSigBuf)
    ) {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Invalid token signature",
      });
    }

    let rawPayload: unknown;
    try {
      rawPayload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    } catch {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Invalid token payload",
      });
    }

    const parsedClaims = AccessTokenClaimsSchema.safeParse(rawPayload);
    if (!parsedClaims.success) {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Invalid token claims",
      });
    }

    const claims = parsedClaims.data;
    if (claims.iss !== this.issuer || claims.aud !== this.audience) {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Token issuer or audience mismatch",
      });
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (claims.exp <= nowSeconds) {
      throw new UnauthorizedException({
        code: "ACCESS_TOKEN_EXPIRED",
        message: "Access token has expired",
      });
    }

    return claims;
  }

  tryVerifyAccessToken(token: string): AccessTokenClaims | null {
    try {
      return this.verifyAccessToken(token);
    } catch {
      return null;
    }
  }

  generateRefreshToken(): GeneratedRefreshToken {
    const rawToken = `rt_${randomBytes(48).toString("base64url")}`;
    const tokenHash = this.hashRefreshToken(rawToken);
    const expiresAt = new Date(Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000);

    return {
      rawToken,
      tokenHash,
      expiresAt,
    };
  }

  hashRefreshToken(rawToken: string): string {
    return createHash("sha256").update(rawToken, "utf8").digest("hex");
  }

  static selectPrimaryRole(roles: readonly UserRole[]): UserRole {
    const priority: readonly UserRole[] = ["OWNER", "ADMIN", "MEMBER", "VIEWER"];
    for (const candidate of priority) {
      if (roles.includes(candidate)) {
        return candidate;
      }
    }
    return "MEMBER";
  }

  private computeSignature(signingInput: string): string {
    return createHmac("sha256", this.secret).update(signingInput, "utf8").digest("base64url");
  }
}
