import { Injectable } from "@nestjs/common";
import {
  SAAS_MODULES,
  type ModuleEntitlementSummary,
  type SaasModuleKey,
  type SubscriptionSummary,
} from "@repo/contracts";
import { DatabaseService } from "../../../database/database.service";

@Injectable()
export class EntitlementsService {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Resolves effective module entitlements across `fitness`, `programming`, `ai`, and `robotics`
   * strictly from `core.ModuleEntitlement`.
   *
   * Precedence rule:
   * 1. Active user-level row (`userId = targetUserId`) overrides tenant-level baseline.
   * 2. Active tenant-level row (`userId = null`) provides workspace default.
   * 3. Any row with `expiresAt <= now` is treated as expired (disabled).
   */
  async resolveUserEntitlements(
    tenantId: string,
    userId: string,
  ): Promise<ModuleEntitlementSummary[]> {
    const rows = await this.db.moduleEntitlement.findMany({
      where: {
        tenantId,
        OR: [{ userId: null }, { userId }],
      },
    });

    const now = new Date();
    const tenantMap = new Map<SaasModuleKey, (typeof rows)[number]>();
    const userMap = new Map<SaasModuleKey, (typeof rows)[number]>();

    for (const row of rows) {
      const key = row.moduleKey as SaasModuleKey;
      if (row.userId === userId) {
        userMap.set(key, row);
      } else if (row.userId === null) {
        tenantMap.set(key, row);
      }
    }

    return SAAS_MODULES.map((moduleKey): ModuleEntitlementSummary => {
      const userOverride = userMap.get(moduleKey);
      if (userOverride) {
        const isExpired =
          userOverride.expiresAt !== null && userOverride.expiresAt.getTime() <= now.getTime();
        return {
          moduleKey,
          enabled: userOverride.isEnabled && !isExpired,
          source: userOverride.source,
          scope: "USER",
          expiresAt: userOverride.expiresAt ? userOverride.expiresAt.toISOString() : null,
        };
      }

      const tenantDefault = tenantMap.get(moduleKey);
      if (tenantDefault) {
        const isExpired =
          tenantDefault.expiresAt !== null && tenantDefault.expiresAt.getTime() <= now.getTime();
        return {
          moduleKey,
          enabled: tenantDefault.isEnabled && !isExpired,
          source: tenantDefault.source,
          scope: "TENANT",
          expiresAt: tenantDefault.expiresAt ? tenantDefault.expiresAt.toISOString() : null,
        };
      }

      return {
        moduleKey,
        enabled: false,
        source: "NONE",
        scope: "DEFAULT",
        expiresAt: null,
      };
    });
  }

  async isModuleEntitled(
    tenantId: string,
    userId: string,
    moduleKey: SaasModuleKey,
  ): Promise<boolean> {
    const entitlements = await this.resolveUserEntitlements(tenantId, userId);
    const match = entitlements.find((item) => item.moduleKey === moduleKey);
    return Boolean(match?.enabled);
  }

  async getActiveSubscriptionSummary(tenantId: string): Promise<SubscriptionSummary | null> {
    const subscription = await this.db.subscription.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });

    if (!subscription) {
      return null;
    }

    return {
      plan: subscription.plan,
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd
        ? subscription.currentPeriodEnd.toISOString()
        : null,
    };
  }
}
