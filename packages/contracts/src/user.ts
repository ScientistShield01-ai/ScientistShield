import { z } from "zod";

export const USER_ROLES = ["OWNER", "ADMIN", "MEMBER", "VIEWER"] as const;

export const UserRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const USER_STATUSES = ["ACTIVE", "INVITED", "SUSPENDED"] as const;

export const UserStatusSchema = z.enum(USER_STATUSES);
export type UserStatus = z.infer<typeof UserStatusSchema>;

export const TenantSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
});
export type TenantSummary = z.infer<typeof TenantSummarySchema>;

export const CoreUserSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string().min(1).nullable().optional(),
  role: UserRoleSchema,
  status: UserStatusSchema.default("ACTIVE"),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type CoreUser = z.infer<typeof CoreUserSchema>;

export const AuthenticatedPrincipalSchema = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  email: z.string().email(),
  role: UserRoleSchema,
});
export type AuthenticatedPrincipal = z.infer<typeof AuthenticatedPrincipalSchema>;
