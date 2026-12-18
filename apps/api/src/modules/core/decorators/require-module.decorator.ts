import { SetMetadata } from "@nestjs/common";
import type { SaasModuleKey } from "@repo/contracts";

export const REQUIRE_MODULE_KEY = "core:entitlements:requireModule";

/**
 * Requires an active user/tenant entitlement for the specified SaaS bounded-context module
 * (`'fitness' | 'programming' | 'ai' | 'robotics'`).
 */
export const RequireModule = (moduleKey: SaasModuleKey) =>
  SetMetadata(REQUIRE_MODULE_KEY, moduleKey);
