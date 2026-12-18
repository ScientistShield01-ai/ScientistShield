import { Injectable } from "@nestjs/common";
import type {
  CurrentUserProfile,
  ModuleEntitlementSummary,
  SaasModuleKey,
  UserRole,
} from "@repo/contracts";
import { AuthService } from "./auth/auth.service";
import { EntitlementsService } from "./auth/entitlements.service";
import type { AuthenticatedRequestUser } from "./contracts/auth-principal";

/**
 * Public cross-module contract for the `core` bounded context (`core` PostgreSQL schema).
 * Other NestJS modules (`fitness`, `programming`, `ai`, `robotics`) MUST interact with `core`
 * exclusively through this exported facade, exported guards/decorators, or domain events
 * (AGENTS.md Rule 2).
 */
@Injectable()
export class CoreFacade {
  readonly schema = "core" as const;

  constructor(
    private readonly authService: AuthService,
    private readonly entitlementsService: EntitlementsService,
  ) {}

  async verifyAccessToken(token: string): Promise<AuthenticatedRequestUser> {
    return this.authService.authenticateAccessToken(token);
  }

  hasAnyRole(principal: AuthenticatedRequestUser, requiredRoles: readonly UserRole[]): boolean {
    if (requiredRoles.length === 0) {
      return true;
    }
    return requiredRoles.some(
      (required) => principal.role === required || principal.roles.includes(required),
    );
  }

  async isModuleEntitled(
    tenantId: string,
    userId: string,
    moduleKey: SaasModuleKey,
  ): Promise<boolean> {
    return this.entitlementsService.isModuleEntitled(tenantId, userId, moduleKey);
  }

  async getUserEntitlements(
    tenantId: string,
    userId: string,
  ): Promise<ModuleEntitlementSummary[]> {
    return this.entitlementsService.resolveUserEntitlements(tenantId, userId);
  }

  async getCurrentUserProfile(userId: string): Promise<CurrentUserProfile> {
    return this.authService.getCurrentUserProfile(userId);
  }
}
