import { randomBytes, randomUUID } from "node:crypto";
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type {
  AuthTokensResponse,
  CurrentUserProfile,
  LoginRequest,
  LogoutRequest,
  LogoutResponse,
  RefreshTokenRequest,
  RegisterRequest,
  UserRole,
} from "@repo/contracts";
import { DatabaseService } from "../../../database/database.service";
import type { AuthenticatedRequestUser } from "../contracts/auth-principal";
import { EntitlementsService } from "./entitlements.service";
import { JwtTokenService } from "./jwt-token.service";
import { PasswordService } from "./password.service";

export interface ClientRequestMetadata {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly passwordService: PasswordService,
    private readonly jwtTokenService: JwtTokenService,
    private readonly entitlementsService: EntitlementsService,
  ) {}

  async register(
    input: RegisterRequest,
    metadata: ClientRequestMetadata = {},
  ): Promise<AuthTokensResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existingUser = await this.db.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException({
        code: "EMAIL_ALREADY_REGISTERED",
        message: "An account with this email address already exists",
      });
    }

    const passwordHash = await this.passwordService.hashPassword(input.password);
    const workspaceName =
      input.workspaceName?.trim() || `${input.displayName.trim()}'s Workspace`;
    const slug = await this.generateUniqueTenantSlug(workspaceName);
    const familyId = randomUUID();
    const generatedRefresh = this.jwtTokenService.generateRefreshToken();

    const createdUserId = await this.db.$transaction(async (tx) => {
      const ownerRole = await tx.role.upsert({
        where: { key: "OWNER" },
        update: {},
        create: {
          key: "OWNER",
          name: "Workspace Owner",
          description: "Full administrative, billing, and entitlement control over the tenant.",
        },
      });

      const tenant = await tx.tenant.create({
        data: {
          name: workspaceName,
          slug,
        },
      });

      await tx.subscription.create({
        data: {
          tenantId: tenant.id,
          plan: "FREE",
          status: "ACTIVE",
        },
      });

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          email: normalizedEmail,
          passwordHash,
          displayName: input.displayName.trim(),
          status: "ACTIVE",
          lastLoginAt: new Date(),
        },
      });

      await tx.userRoleAssignment.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          roleId: ownerRole.id,
        },
      });

      // Provision starter SaaS entitlements (fitness + programming enabled on Free tier;
      // ai + robotics locked until plan upgrade or admin grant)
      await tx.moduleEntitlement.createMany({
        data: [
          {
            tenantId: tenant.id,
            userId: null,
            scopeKey: "TENANT",
            moduleKey: "fitness",
            isEnabled: true,
            source: "SUBSCRIPTION",
          },
          {
            tenantId: tenant.id,
            userId: null,
            scopeKey: "TENANT",
            moduleKey: "programming",
            isEnabled: true,
            source: "SUBSCRIPTION",
          },
          {
            tenantId: tenant.id,
            userId: null,
            scopeKey: "TENANT",
            moduleKey: "ai",
            isEnabled: false,
            source: "SUBSCRIPTION",
          },
          {
            tenantId: tenant.id,
            userId: null,
            scopeKey: "TENANT",
            moduleKey: "robotics",
            isEnabled: false,
            source: "SUBSCRIPTION",
          },
        ],
      });

      await tx.refreshToken.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          tokenHash: generatedRefresh.tokenHash,
          familyId,
          expiresAt: generatedRefresh.expiresAt,
          ipAddress: metadata.ipAddress ?? null,
          userAgent: metadata.userAgent ?? null,
        },
      });

      return user.id;
    });

    const profile = await this.getCurrentUserProfile(createdUserId);
    const accessToken = this.jwtTokenService.signAccessToken({
      userId: profile.id,
      tenantId: profile.tenant.id,
      email: profile.email,
      role: profile.role,
      roles: profile.roles,
      sessionId: familyId,
    });

    return {
      accessToken,
      refreshToken: generatedRefresh.rawToken,
      tokenType: "Bearer",
      expiresIn: this.jwtTokenService.getAccessTokenTtlSeconds(),
      refreshExpiresAt: generatedRefresh.expiresAt.toISOString(),
      user: profile,
    };
  }

  async login(
    input: LoginRequest,
    metadata: ClientRequestMetadata = {},
  ): Promise<AuthTokensResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      await this.passwordService.verifyAgainstDummy(input.password);
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      });
    }

    const passwordMatches = await this.passwordService.verifyPassword(
      input.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      });
    }

    if (user.status !== "ACTIVE") {
      throw new ForbiddenException({
        code: "ACCOUNT_INACTIVE",
        message: `Account status is ${user.status.toLowerCase()} and cannot sign in`,
      });
    }

    const familyId = randomUUID();
    const generatedRefresh = this.jwtTokenService.generateRefreshToken();

    await this.db.$transaction([
      this.db.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
      this.db.refreshToken.create({
        data: {
          tenantId: user.tenantId,
          userId: user.id,
          tokenHash: generatedRefresh.tokenHash,
          familyId,
          expiresAt: generatedRefresh.expiresAt,
          ipAddress: metadata.ipAddress ?? null,
          userAgent: metadata.userAgent ?? null,
        },
      }),
    ]);

    const profile = await this.getCurrentUserProfile(user.id);
    const accessToken = this.jwtTokenService.signAccessToken({
      userId: profile.id,
      tenantId: profile.tenant.id,
      email: profile.email,
      role: profile.role,
      roles: profile.roles,
      sessionId: familyId,
    });

    return {
      accessToken,
      refreshToken: generatedRefresh.rawToken,
      tokenType: "Bearer",
      expiresIn: this.jwtTokenService.getAccessTokenTtlSeconds(),
      refreshExpiresAt: generatedRefresh.expiresAt.toISOString(),
      user: profile,
    };
  }

  async refresh(
    input: RefreshTokenRequest,
    metadata: ClientRequestMetadata = {},
  ): Promise<AuthTokensResponse> {
    const tokenHash = this.jwtTokenService.hashRefreshToken(input.refreshToken);
    const existingToken = await this.db.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            tenantId: true,
            status: true,
          },
        },
      },
    });

    if (!existingToken) {
      throw new UnauthorizedException({
        code: "INVALID_REFRESH_TOKEN",
        message: "Refresh token is invalid",
      });
    }

    const now = new Date();

    if (existingToken.revokedAt !== null) {
      // Reuse detection: if an already-rotated token is presented again, revoke the entire session family
      if (existingToken.replacedByTokenId !== null) {
        await this.db.refreshToken.updateMany({
          where: {
            familyId: existingToken.familyId,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
          },
        });

        throw new UnauthorizedException({
          code: "REFRESH_TOKEN_REUSED",
          message: "Refresh token reuse detected; session family has been revoked",
        });
      }

      throw new UnauthorizedException({
        code: "REFRESH_TOKEN_REVOKED",
        message: "Refresh token has been revoked",
      });
    }

    if (existingToken.expiresAt.getTime() <= now.getTime()) {
      await this.db.refreshToken.update({
        where: { id: existingToken.id },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException({
        code: "REFRESH_TOKEN_EXPIRED",
        message: "Refresh token has expired",
      });
    }

    if (existingToken.user.status !== "ACTIVE") {
      await this.db.refreshToken.updateMany({
        where: {
          familyId: existingToken.familyId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });
      throw new ForbiddenException({
        code: "ACCOUNT_INACTIVE",
        message: "User account is no longer active",
      });
    }

    const generatedRefresh = this.jwtTokenService.generateRefreshToken();

    await this.db.$transaction(async (tx) => {
      const replacement = await tx.refreshToken.create({
        data: {
          tenantId: existingToken.tenantId,
          userId: existingToken.userId,
          tokenHash: generatedRefresh.tokenHash,
          familyId: existingToken.familyId,
          expiresAt: generatedRefresh.expiresAt,
          ipAddress: metadata.ipAddress ?? existingToken.ipAddress,
          userAgent: metadata.userAgent ?? existingToken.userAgent,
        },
      });

      const revokeResult = await tx.refreshToken.updateMany({
        where: {
          id: existingToken.id,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
          replacedByTokenId: replacement.id,
        },
      });

      if (revokeResult.count !== 1) {
        throw new UnauthorizedException({
          code: "REFRESH_TOKEN_CONFLICT",
          message: "Refresh token was concurrently consumed",
        });
      }
    });

    const profile = await this.getCurrentUserProfile(existingToken.userId);
    const accessToken = this.jwtTokenService.signAccessToken({
      userId: profile.id,
      tenantId: profile.tenant.id,
      email: profile.email,
      role: profile.role,
      roles: profile.roles,
      sessionId: existingToken.familyId,
    });

    return {
      accessToken,
      refreshToken: generatedRefresh.rawToken,
      tokenType: "Bearer",
      expiresIn: this.jwtTokenService.getAccessTokenTtlSeconds(),
      refreshExpiresAt: generatedRefresh.expiresAt.toISOString(),
      user: profile,
    };
  }

  async logout(input: LogoutRequest, bearerToken?: string): Promise<LogoutResponse> {
    const now = new Date();
    let revokedCount = 0;

    if (input.refreshToken) {
      const tokenHash = this.jwtTokenService.hashRefreshToken(input.refreshToken);
      const record = await this.db.refreshToken.findUnique({
        where: { tokenHash },
        select: { familyId: true },
      });

      if (record) {
        const result = await this.db.refreshToken.updateMany({
          where: {
            familyId: record.familyId,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
          },
        });
        revokedCount += result.count;
      }
    }

    if (bearerToken) {
      const claims = this.jwtTokenService.tryVerifyAccessToken(bearerToken);
      if (claims?.sid) {
        const result = await this.db.refreshToken.updateMany({
          where: {
            familyId: claims.sid,
            userId: claims.sub,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
          },
        });
        revokedCount += result.count;
      }
    }

    return {
      revoked: revokedCount > 0,
    };
  }

  async authenticateAccessToken(token: string): Promise<AuthenticatedRequestUser> {
    const claims = this.jwtTokenService.verifyAccessToken(token);

    const user = await this.db.user.findUnique({
      where: { id: claims.sub },
      select: {
        id: true,
        tenantId: true,
        email: true,
        status: true,
        roleAssignments: {
          include: {
            role: {
              select: { key: true },
            },
          },
        },
      },
    });

    if (!user || user.tenantId !== claims.tid) {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Authenticated user record no longer exists",
      });
    }

    if (user.status !== "ACTIVE") {
      throw new ForbiddenException({
        code: "ACCOUNT_INACTIVE",
        message: "User account is not active",
      });
    }

    if (claims.sid) {
      const activeSessionToken = await this.db.refreshToken.findFirst({
        where: {
          familyId: claims.sid,
          userId: user.id,
          revokedAt: null,
          expiresAt: {
            gt: new Date(),
          },
        },
        select: { id: true },
      });

      if (!activeSessionToken) {
        throw new UnauthorizedException({
          code: "SESSION_REVOKED",
          message: "Session has been signed out or expired",
        });
      }
    }

    const assignedRoles = user.roleAssignments.map((assignment) => assignment.role.key as UserRole);
    const roles: UserRole[] = assignedRoles.length > 0 ? assignedRoles : [claims.role];
    const primaryRole = JwtTokenService.selectPrimaryRole(roles);

    return {
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: primaryRole,
      roles,
      ...(claims.sid ? { sessionId: claims.sid } : {}),
    };
  }

  async getCurrentUserProfile(userId: string): Promise<CurrentUserProfile> {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: {
        tenant: {
          select: {
            id: true,
            slug: true,
            name: true,
          },
        },
        roleAssignments: {
          include: {
            role: {
              select: {
                key: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: "USER_NOT_FOUND",
        message: "Authenticated user was not found",
      });
    }

    const assignedRoles = user.roleAssignments.map((assignment) => assignment.role.key as UserRole);
    const roles: UserRole[] = assignedRoles.length > 0 ? assignedRoles : ["MEMBER"];
    const primaryRole = JwtTokenService.selectPrimaryRole(roles);

    const [entitlements, subscription] = await Promise.all([
      this.entitlementsService.resolveUserEntitlements(user.tenantId, user.id),
      this.entitlementsService.getActiveSubscriptionSummary(user.tenantId),
    ]);

    const entitledModules = entitlements
      .filter((entitlement) => entitlement.enabled)
      .map((entitlement) => entitlement.moduleKey);

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      status: user.status,
      role: primaryRole,
      roles,
      tenant: {
        id: user.tenant.id,
        slug: user.tenant.slug,
        name: user.tenant.name,
      },
      subscription,
      entitlements,
      entitledModules,
      createdAt: user.createdAt.toISOString(),
    };
  }

  private async generateUniqueTenantSlug(workspaceName: string): Promise<string> {
    const base = workspaceName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "workspace";

    const existing = await this.db.tenant.findUnique({
      where: { slug: base },
      select: { id: true },
    });

    if (!existing) {
      return base;
    }

    const suffix = randomBytes(3).toString("hex");
    return `${base}-${suffix}`;
  }
}
