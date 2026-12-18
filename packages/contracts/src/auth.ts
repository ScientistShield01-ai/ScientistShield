import { z } from "zod";
import { createApiSuccessResponseSchema } from "./api";
import { TenantSummarySchema, UserRoleSchema, UserStatusSchema } from "./user";

export const SAAS_MODULES = ["fitness", "programming", "ai", "robotics"] as const;
export const SaasModuleKeySchema = z.enum(SAAS_MODULES);
export type SaasModuleKey = z.infer<typeof SaasModuleKeySchema>;

export const ENTITLEMENT_SOURCES = [
  "SUBSCRIPTION",
  "ADMIN_GRANT",
  "TRIAL",
  "ADDON",
  "NONE",
] as const;
export const EntitlementSourceSchema = z.enum(ENTITLEMENT_SOURCES);
export type EntitlementSource = z.infer<typeof EntitlementSourceSchema>;

export const ENTITLEMENT_SCOPES = ["TENANT", "USER", "DEFAULT"] as const;
export const EntitlementScopeSchema = z.enum(ENTITLEMENT_SCOPES);
export type EntitlementScope = z.infer<typeof EntitlementScopeSchema>;

export const SUBSCRIPTION_PLANS = ["FREE", "PRO", "ENTERPRISE"] as const;
export const SubscriptionPlanSchema = z.enum(SUBSCRIPTION_PLANS);
export type SubscriptionPlan = z.infer<typeof SubscriptionPlanSchema>;

export const SUBSCRIPTION_STATUSES = ["TRIALING", "ACTIVE", "PAST_DUE", "CANCELED"] as const;
export const SubscriptionStatusSchema = z.enum(SUBSCRIPTION_STATUSES);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter")
  .regex(/[a-z]/, "Password must include at least one lowercase letter")
  .regex(/[0-9]/, "Password must include at least one number");

export const RegisterRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: PasswordSchema,
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(80, "Display name must be at most 80 characters"),
  workspaceName: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters")
    .max(80, "Workspace name must be at most 80 characters")
    .optional(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(128, "Password is too long"),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

export const LogoutRequestSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});
export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

export const ModuleEntitlementSummarySchema = z.object({
  moduleKey: SaasModuleKeySchema,
  enabled: z.boolean(),
  source: EntitlementSourceSchema,
  scope: EntitlementScopeSchema,
  expiresAt: z.string().datetime().nullable(),
});
export type ModuleEntitlementSummary = z.infer<typeof ModuleEntitlementSummarySchema>;

export const SubscriptionSummarySchema = z.object({
  plan: SubscriptionPlanSchema,
  status: SubscriptionStatusSchema,
  currentPeriodEnd: z.string().datetime().nullable(),
});
export type SubscriptionSummary = z.infer<typeof SubscriptionSummarySchema>;

export const CurrentUserProfileSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string(),
  status: UserStatusSchema,
  role: UserRoleSchema,
  roles: z.array(UserRoleSchema).min(1),
  tenant: TenantSummarySchema,
  subscription: SubscriptionSummarySchema.nullable(),
  entitlements: z.array(ModuleEntitlementSummarySchema),
  entitledModules: z.array(SaasModuleKeySchema),
  createdAt: z.string().datetime(),
});
export type CurrentUserProfile = z.infer<typeof CurrentUserProfileSchema>;

export const AuthTokensResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal("Bearer"),
  expiresIn: z.number().int().positive(),
  refreshExpiresAt: z.string().datetime(),
  user: CurrentUserProfileSchema,
});
export type AuthTokensResponse = z.infer<typeof AuthTokensResponseSchema>;

export const LogoutResponseSchema = z.object({
  revoked: z.boolean(),
});
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;

export const AuthTokensApiResponseSchema = createApiSuccessResponseSchema(AuthTokensResponseSchema);
export type AuthTokensApiResponse = z.infer<typeof AuthTokensApiResponseSchema>;

export const CurrentUserApiResponseSchema = createApiSuccessResponseSchema(CurrentUserProfileSchema);
export type CurrentUserApiResponse = z.infer<typeof CurrentUserApiResponseSchema>;

export const LogoutApiResponseSchema = createApiSuccessResponseSchema(LogoutResponseSchema);
export type LogoutApiResponse = z.infer<typeof LogoutApiResponseSchema>;
