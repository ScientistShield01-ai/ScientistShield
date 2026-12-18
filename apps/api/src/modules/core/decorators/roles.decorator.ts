import { SetMetadata } from "@nestjs/common";
import type { UserRole } from "@repo/contracts";

export const ROLES_KEY = "core:auth:roles";

/**
 * Restricts route access to principals holding at least one of the specified RBAC roles.
 */
export const Roles = (...roles: [UserRole, ...UserRole[]]) => SetMetadata(ROLES_KEY, roles);
