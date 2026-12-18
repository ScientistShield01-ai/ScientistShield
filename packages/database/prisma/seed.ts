import { scrypt as scryptCallback, type ScryptOptions } from "node:crypto";
import { PrismaClient } from "@prisma/client";

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keylen, options, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

// Deterministic IDs so repeated `pnpm db:seed` runs are strictly idempotent
const DEMO_TENANT_ID = "00000000-0000-4000-8000-000000000001";
const DEMO_SUBSCRIPTION_ID = "00000000-0000-4000-8000-000000000010";
const DEMO_ADMIN_USER_ID = "00000000-0000-4000-8000-000000000101";
const DEMO_MEMBER_USER_ID = "00000000-0000-4000-8000-000000000102";

const ROLE_IDS = {
  OWNER: "00000000-0000-4000-8000-000000000201",
  ADMIN: "00000000-0000-4000-8000-000000000202",
  MEMBER: "00000000-0000-4000-8000-000000000203",
  VIEWER: "00000000-0000-4000-8000-000000000204",
} as const;

export const DEMO_ADMIN_EMAIL = "admin@scientistshield.local";
export const DEMO_ADMIN_PASSWORD = "AdminPassword123!";
export const DEMO_MEMBER_EMAIL = "member@scientistshield.local";
export const DEMO_MEMBER_PASSWORD = "MemberPassword123!";

async function hashPasswordDeterministic(password: string, deterministicSaltLabel: string): Promise<string> {
  const salt = Buffer.from(deterministicSaltLabel.padEnd(16, "0").slice(0, 16), "utf8");
  const normalized = password.normalize("NFKC");
  const derivedKey = await scryptAsync(normalized, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 32 * 1024 * 1024,
  });

  return `$scrypt$n=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    console.log("Seeding `core` schema (roles, demo tenant, subscription, users, module entitlements)...");

    // 1. Seed canonical RBAC roles
    const rolesCatalog = [
      {
        id: ROLE_IDS.OWNER,
        key: "OWNER" as const,
        name: "Workspace Owner",
        description: "Full administrative, billing, and entitlement control over the tenant.",
      },
      {
        id: ROLE_IDS.ADMIN,
        key: "ADMIN" as const,
        name: "Administrator",
        description: "Manage users, roles, and module entitlements across the tenant.",
      },
      {
        id: ROLE_IDS.MEMBER,
        key: "MEMBER" as const,
        name: "Member",
        description: "Standard workspace member accessing entitled SaaS domain modules.",
      },
      {
        id: ROLE_IDS.VIEWER,
        key: "VIEWER" as const,
        name: "Viewer",
        description: "Read-only observer within entitled SaaS domain modules.",
      },
    ];

    for (const roleDef of rolesCatalog) {
      await prisma.role.upsert({
        where: { key: roleDef.key },
        update: {
          name: roleDef.name,
          description: roleDef.description,
        },
        create: roleDef,
      });
    }

    // 2. Seed deterministic demo tenant
    const tenant = await prisma.tenant.upsert({
      where: { slug: "scientist-shield-labs" },
      update: {
        name: "ScientistShield Labs",
      },
      create: {
        id: DEMO_TENANT_ID,
        slug: "scientist-shield-labs",
        name: "ScientistShield Labs",
      },
    });

    // 3. Seed deterministic active PRO subscription for demo tenant
    const periodStart = new Date("2026-01-01T00:00:00.000Z");
    const periodEnd = new Date("2027-12-31T23:59:59.000Z");

    await prisma.subscription.upsert({
      where: { id: DEMO_SUBSCRIPTION_ID },
      update: {
        tenantId: tenant.id,
        plan: "PRO",
        status: "ACTIVE",
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
      create: {
        id: DEMO_SUBSCRIPTION_ID,
        tenantId: tenant.id,
        plan: "PRO",
        status: "ACTIVE",
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
    });

    // 4. Seed Demo Admin & Demo Member accounts
    const [adminPasswordHash, memberPasswordHash] = await Promise.all([
      hashPasswordDeterministic(DEMO_ADMIN_PASSWORD, "ss-seed-admin-01"),
      hashPasswordDeterministic(DEMO_MEMBER_PASSWORD, "ss-seed-membr-02"),
    ]);

    const adminRole = await prisma.role.findUniqueOrThrow({ where: { key: "ADMIN" } });
    const memberRole = await prisma.role.findUniqueOrThrow({ where: { key: "MEMBER" } });

    const adminUser = await prisma.user.upsert({
      where: { email: DEMO_ADMIN_EMAIL },
      update: {
        tenantId: tenant.id,
        passwordHash: adminPasswordHash,
        displayName: "Dr. Elena Vance",
        status: "ACTIVE",
      },
      create: {
        id: DEMO_ADMIN_USER_ID,
        tenantId: tenant.id,
        email: DEMO_ADMIN_EMAIL,
        passwordHash: adminPasswordHash,
        displayName: "Dr. Elena Vance",
        status: "ACTIVE",
      },
    });

    const memberUser = await prisma.user.upsert({
      where: { email: DEMO_MEMBER_EMAIL },
      update: {
        tenantId: tenant.id,
        passwordHash: memberPasswordHash,
        displayName: "Marcus Chen",
        status: "ACTIVE",
      },
      create: {
        id: DEMO_MEMBER_USER_ID,
        tenantId: tenant.id,
        email: DEMO_MEMBER_EMAIL,
        passwordHash: memberPasswordHash,
        displayName: "Marcus Chen",
        status: "ACTIVE",
      },
    });

    // 5. Assign RBAC roles deterministically
    await prisma.userRoleAssignment.upsert({
      where: {
        userId_roleId: {
          userId: adminUser.id,
          roleId: adminRole.id,
        },
      },
      update: {
        tenantId: tenant.id,
      },
      create: {
        tenantId: tenant.id,
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    });

    await prisma.userRoleAssignment.upsert({
      where: {
        userId_roleId: {
          userId: memberUser.id,
          roleId: memberRole.id,
        },
      },
      update: {
        tenantId: tenant.id,
      },
      create: {
        tenantId: tenant.id,
        userId: memberUser.id,
        roleId: memberRole.id,
      },
    });

    // 6. Seed Module Entitlements:
    //    - Tenant baseline (`scopeKey: "TENANT"`): fitness=true, programming=true, ai=false, robotics=false
    //    - Admin user grants (`scopeKey: "USER:<adminId>"`): ai=true, robotics=true (so Admin has all 4 modules)
    //    - Member inherits tenant baseline (2 unlocked: fitness & programming; 2 locked: ai & robotics)
    const tenantBaselineEntitlements = [
      { moduleKey: "fitness" as const, isEnabled: true, source: "SUBSCRIPTION" as const },
      { moduleKey: "programming" as const, isEnabled: true, source: "SUBSCRIPTION" as const },
      { moduleKey: "ai" as const, isEnabled: false, source: "SUBSCRIPTION" as const },
      { moduleKey: "robotics" as const, isEnabled: false, source: "SUBSCRIPTION" as const },
    ];

    for (const item of tenantBaselineEntitlements) {
      await prisma.moduleEntitlement.upsert({
        where: {
          tenantId_moduleKey_scopeKey: {
            tenantId: tenant.id,
            moduleKey: item.moduleKey,
            scopeKey: "TENANT",
          },
        },
        update: {
          userId: null,
          isEnabled: item.isEnabled,
          source: item.source,
          expiresAt: null,
        },
        create: {
          tenantId: tenant.id,
          userId: null,
          scopeKey: "TENANT",
          moduleKey: item.moduleKey,
          isEnabled: item.isEnabled,
          source: item.source,
          expiresAt: null,
        },
      });
    }

    const adminUserGrants = [
      { moduleKey: "ai" as const, isEnabled: true, source: "ADMIN_GRANT" as const },
      { moduleKey: "robotics" as const, isEnabled: true, source: "ADMIN_GRANT" as const },
    ];

    const adminScopeKey = `USER:${adminUser.id}`;
    for (const grant of adminUserGrants) {
      await prisma.moduleEntitlement.upsert({
        where: {
          tenantId_moduleKey_scopeKey: {
            tenantId: tenant.id,
            moduleKey: grant.moduleKey,
            scopeKey: adminScopeKey,
          },
        },
        update: {
          userId: adminUser.id,
          isEnabled: grant.isEnabled,
          source: grant.source,
          expiresAt: null,
        },
        create: {
          tenantId: tenant.id,
          userId: adminUser.id,
          scopeKey: adminScopeKey,
          moduleKey: grant.moduleKey,
          isEnabled: grant.isEnabled,
          source: grant.source,
          expiresAt: null,
        },
      });
    }

    console.log("Seed completed successfully:");
    console.log(`  Tenant: ${tenant.name} (${tenant.slug})`);
    console.log(
      `  Admin : ${DEMO_ADMIN_EMAIL} / ${DEMO_ADMIN_PASSWORD} [ADMIN — unlocked: fitness, programming, ai, robotics]`,
    );
    console.log(
      `  Member: ${DEMO_MEMBER_EMAIL} / ${DEMO_MEMBER_PASSWORD} [MEMBER — unlocked: fitness, programming | locked: ai, robotics]`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error("Database seed failed:", error);
  process.exit(1);
});
