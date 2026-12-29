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

const FITNESS_PATH_IDS = {
  YOGA_ASANA_BEGINNER: "00000000-0000-4000-8000-000000004001",
  YOGA_ASANA_INTERMEDIATE: "00000000-0000-4000-8000-000000004002",
  YOGA_ASANA_ADVANCED: "00000000-0000-4000-8000-000000004003",
  YOGA_PRANAYAMA: "00000000-0000-4000-8000-000000004004",
  YOGA_BANDHA: "00000000-0000-4000-8000-000000004005",
  YOGA_MUDRA: "00000000-0000-4000-8000-000000004006",
  YOGA_MEDITATION: "00000000-0000-4000-8000-000000004007",
  CALISTHENICS_SKILL_TREE: "00000000-0000-4000-8000-000000002002",
} as const;

const FITNESS_LESSON_IDS = {
  // YOGA -> ASANA -> BEGINNER (8 steps)
  S1_STEP1_PM1: "00000000-0000-4000-8000-000000003101",
  S1_STEP2_EYE_YOGA: "00000000-0000-4000-8000-000000003102",
  S1_STEP3_SHAVASANA: "00000000-0000-4000-8000-000000003103",
  S2_STEP1_PM2: "00000000-0000-4000-8000-000000003201",
  S2_STEP2_PM3_SHAKTI_BANDHA: "00000000-0000-4000-8000-000000003202",
  S2_STEP3_VAJRASANA_GROUP: "00000000-0000-4000-8000-000000003203",
  S2_STEP4_STANDING_ASANAS: "00000000-0000-4000-8000-000000003204",
  S2_STEP5_NAMASKARAS: "00000000-0000-4000-8000-000000003205",

  // YOGA -> ASANA -> INTERMEDIATE (6 steps)
  S4_STEP1_PADMASANA_LEVERS: "00000000-0000-4000-8000-000000003401",
  S4_STEP2_SPINAL_TWISTS: "00000000-0000-4000-8000-000000003402",
  S4_STEP3_VIPAREETA_KARANI: "00000000-0000-4000-8000-000000003403",
  S4_STEP4_SARVANGASANA_HALASANA: "00000000-0000-4000-8000-000000003404",
  S4_STEP5_SALAMBA_SIRSHASANA: "00000000-0000-4000-8000-000000003405",
  S4_STEP6_BAKASANA_SANTOLANASANA: "00000000-0000-4000-8000-000000003406",

  // YOGA -> ASANA -> ADVANCED (2 steps)
  S6_STEP1_CHAKRASANA_HANUMANASANA: "00000000-0000-4000-8000-000000003601",
  S6_STEP2_MAYURASANA_VRISCHIKASANA: "00000000-0000-4000-8000-000000003602",

  // YOGA -> PRANAYAMA (5 steps)
  S1_STEP4_YOGIC_BREATH: "00000000-0000-4000-8000-000000003104",
  S3_STEP1_NADI_SHODHANA_1_2: "00000000-0000-4000-8000-000000003301",
  S3_STEP2_SHEETALI_BHRAMARI: "00000000-0000-4000-8000-000000003302",
  S3_STEP3_UJJAYI_1: "00000000-0000-4000-8000-000000003303",
  S5_STEP4_KUMBHAKA_PRANAYAMA: "00000000-0000-4000-8000-000000003504",

  // YOGA -> BANDHA (3 steps)
  S5_STEP1_JALANDHARA_MOOLA: "00000000-0000-4000-8000-000000003501",
  S5_STEP2_UDDIYANA_AGNISARA: "00000000-0000-4000-8000-000000003502",
  S5_STEP3_MAHA_BANDHA: "00000000-0000-4000-8000-000000003503",

  // YOGA -> MUDRA (4 steps)
  S2_STEP6_MEDITATION_SEATS: "00000000-0000-4000-8000-000000003206",
  S3_STEP5_PRATYAHARA_MUDRAS: "00000000-0000-4000-8000-000000003305",
  S5_STEP5_MANA_KAYA_MUDRAS: "00000000-0000-4000-8000-000000003505",
  S6_STEP3_MAHA_MUDRA_SEALS: "00000000-0000-4000-8000-000000003603",

  // YOGA -> MEDITATION (4 steps)
  S3_STEP4_TRATAKA_JALA_NETI: "00000000-0000-4000-8000-000000003304",
  MED_STEP2_PRATYAHARA_STILLNESS: "00000000-0000-4000-8000-000000003701",
  MED_STEP3_SOHAM_CHAKRA_DHYANA: "00000000-0000-4000-8000-000000003702",
  S6_STEP4_SHATKARMA_THEORY: "00000000-0000-4000-8000-000000003604",

  // CALISTHENICS (`yogaSubModule: null`) (4 steps)
  CALI_STEP_1_HOLLOW: "00000000-0000-4000-8000-000000002201",
  CALI_STEP_2_PIKE: "00000000-0000-4000-8000-000000002202",
  CALI_STEP_3_WALL_HS: "00000000-0000-4000-8000-000000002203",
  CALI_STEP_4_FREE_HS: "00000000-0000-4000-8000-000000002204",
} as const;

export const DEMO_ADMIN_EMAIL = "admin@scientistshield.local";
export const DEMO_ADMIN_PASSWORD = "AdminPassword123!";
export const DEMO_MEMBER_EMAIL = "member@scientistshield.local";
export const DEMO_MEMBER_PASSWORD = "MemberPassword123!";

type SeedReaderSection = {
  heading: string;
  body: string;
  cues?: string[];
};

type RubricChapterInput = {
  technique: string;
  cues?: string[];
  breathing: string;
  roundsCounterpose: string;
  awareness: string;
  benefitsContra: string;
};

function buildEnglishRubric(input: RubricChapterInput): SeedReaderSection[] {
  return [
    {
      heading: "1. Posture & Technique",
      body: input.technique,
      ...(input.cues && input.cues.length > 0 ? { cues: input.cues } : {}),
    },
    {
      heading: "2. Breathing Synchronization",
      body: input.breathing,
    },
    {
      heading: "3. Duration, Rounds & Counterpose",
      body: input.roundsCounterpose,
    },
    {
      heading: "4. Physical & Spiritual Awareness",
      body: input.awareness,
    },
    {
      heading: "5. Contra-indications & Benefits",
      body: input.benefitsContra,
    },
  ];
}

function buildHindiRubric(input: RubricChapterInput): SeedReaderSection[] {
  return [
    {
      heading: "1. आसन एवं अभ्यास विधि (Posture & Technique)",
      body: input.technique,
      ...(input.cues && input.cues.length > 0 ? { cues: input.cues } : {}),
    },
    {
      heading: "2. श्वसन समन्वय (Breathing Synchronization)",
      body: input.breathing,
    },
    {
      heading: "3. अवधि, आवृत्ति एवं प्रति-आसन (Duration, Rounds & Counterpose)",
      body: input.roundsCounterpose,
    },
    {
      heading: "4. शारीरिक एवं आध्यात्मिक सजगता (Physical & Chakra Awareness)",
      body: input.awareness,
    },
    {
      heading: "5. सावधानियाँ एवं लाभ (Contra-indications & Benefits)",
      body: input.benefitsContra,
    },
  ];
}

async function hashPasswordDeterministic(
  password: string,
  deterministicSaltLabel: string,
): Promise<string> {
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

interface SeedLessonDefinition {
  id: string;
  pathId: string;
  primaryPrerequisiteId: string | null;
  requiresMasteryOfPrerequisite: boolean;
  stepOrder: number;
  slug: string;
  discipline: "YOGA" | "CALISTHENICS";
  yogaSubModule: "ASANA" | "PRANAYAMA" | "BANDHA" | "MUDRA" | "MEDITATION" | null;
  style: string;
  category: string;
  practiceGroup: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  supervisionLevel: "SELF_PRACTICE" | "CAUTION_REQUIRED" | "IN_PERSON_GURU_ONLY";
  durationMinutes: number;
  sanskritOrAltName: string;
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
  youtubeVideoId: string;
  targetMusclesPrimary: string[];
  targetMusclesSecondary: string[];
  targetOrgans: string[];
  targetChakras: string[];
  contraindicationsEn: string[];
  contraindicationsHi: string[];
  counterposeSlug: string | null;
  complementarySlugs: string[];
  readerSectionsEn: SeedReaderSection[];
  readerSectionsHi: SeedReaderSection[];
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    console.log(
      "Seeding `core` schema (roles, demo tenant, subscription, users, module entitlements)...",
    );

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

    // 6. Seed Module Entitlements (`fitness` internal slug retained for `@RequireModule('fitness')`)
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

    // 7. Seed `fitness` schema — Hierarchical Sub-Modules:
    //    - YOGA -> ASANA (BEGINNER, INTERMEDIATE, ADVANCED), PRANAYAMA, BANDHA, MUDRA, MEDITATION
    //    - CALISTHENICS (`yogaSubModule: null`)
    console.log(
      "Seeding `fitness` schema (Hierarchical Yoga Branches + Peer Calisthenics Skill Tree)...",
    );

    const activeGlobalPathIds = Object.values(FITNESS_PATH_IDS);
    const activeGlobalLessonIds = Object.values(FITNESS_LESSON_IDS);

    // Prune retired global (`tenantId: null`) seed rows so repeated seeds remain clean & strictly ordered
    await prisma.fitnessLesson.deleteMany({
      where: {
        tenantId: null,
        id: { notIn: activeGlobalLessonIds },
      },
    });
    await prisma.fitnessPath.deleteMany({
      where: {
        tenantId: null,
        id: { notIn: activeGlobalPathIds },
      },
    });

    const globalPathsSeed = [
      {
        id: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        tenantId: null,
        stageNumber: 1,
        prerequisitePathId: null,
        slug: "yoga-asana-beginner-pawanmuktasana-relaxation-standing-namaskaras",
        discipline: "YOGA" as const,
        yogaSubModule: "ASANA" as const,
        style: "Classical Hatha",
        difficulty: "BEGINNER" as const,
        titleEn:
          "Asana Beginner: Pawanmuktasana (Parts 1–3), Relaxation, Vajrasana, Standing & Namaskaras",
        titleHi:
          "आसन प्रारंभिक: पवनमुक्तासन (भाग 1–3), विश्राम, वज्रासन, खड़े आसन एवं सूर्य-चंद्र नमस्कार",
        descriptionEn:
          "Awaken peripheral joints and ocular calm, establish conscious Shavasana relaxation, kindle digestive and pelvic prana through Pawanmuktasana Parts 1–3, and ground Vajrasana, standing postures, and Surya/Chandra Namaskara.",
        descriptionHi:
          "पवनमुक्तासन भाग 1–3 से संधि व उदर-श्रोणि प्राण जागरण, नेत्र व्यायाम, शवासन विश्राम, वज्रासन, खड़े आसन और सूर्य-चंद्र नमस्कार की संपूर्ण प्रारंभिक आसन आधारशिला।",
        pedagogicalFocusEn:
          "Anti-rheumatic joint lubrication, visceral peristalsis, neuromuscular unlocking (Shakti Bandha), three-plane spinal grounding, and solar-lunar dynamic flow.",
        pedagogicalFocusHi:
          "संधि स्नेहन, जठराग्नि संवर्धन, शक्ति बंध ग्रंथि उन्मोचन और सूर्य-चंद्र गत्यात्मक समन्वय।",
        coverImageUrl: null,
        estimatedWeeks: 6,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:01:00.000Z"),
      },
      {
        id: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        tenantId: null,
        stageNumber: 2,
        prerequisitePathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        slug: "yoga-asana-intermediate-levers-twists-inversions-balances",
        discipline: "YOGA" as const,
        yogaSubModule: "ASANA" as const,
        style: "Classical Hatha",
        difficulty: "INTERMEDIATE" as const,
        titleEn:
          "Asana Intermediate: Padmasana Levers, Twists, Inversions (Sarvangasana to Sirshasana) & Balances",
        titleHi:
          "आसन मध्यम: पद्मासन मेरु लीवर, मत्स्येंद्र वक्रता, विपरीत आसन (सर्वांगासन से शीर्षासन) एवं संतुलन",
        descriptionEn:
          "Master classical forward/backward spinal levers, rotational twists, progressive inversions from Vipareeta Karani and Sarvangasana to prerequisite-gated Salamba Sirshasana, and Hatha arm balances.",
        descriptionHi:
          "भुजंगासन-पश्चिमोत्तानासन मेरु लीवर, अर्ध मत्स्येंद्रासन वक्रता, विपरीतकरणी व सर्वांगासन से सालम्ब शीर्षासन तक सुरक्षित आरोहण तथा बकासन-संतोलनासन।",
        pedagogicalFocusEn:
          "Balanced extension/flexion pairing, intervertebral rotation, venous/endocrine inversion adaptation, and wrist-core arm-balance mechanics.",
        pedagogicalFocusHi:
          "अग्र-पश्च मेरु संतुलन, अंतःकशेरुकी घूर्णन, सर्वांगासन के बाद ही शीर्षासन का सुरक्षित नियम तथा हस्त-संतुलन स्थिरता।",
        coverImageUrl: null,
        estimatedWeeks: 8,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:02:00.000Z"),
      },
      {
        id: FITNESS_PATH_IDS.YOGA_ASANA_ADVANCED,
        tenantId: null,
        stageNumber: 3,
        prerequisitePathId: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        slug: "yoga-asana-advanced-full-spinal-mastery-arm-inversion-levers",
        discipline: "YOGA" as const,
        yogaSubModule: "ASANA" as const,
        style: "Classical Hatha",
        difficulty: "ADVANCED" as const,
        titleEn:
          "Asana Advanced: Full Spinal Mastery & Arm/Inversion Levers (Chakrasana to Mayurasana & Vrischikasana)",
        titleHi:
          "आसन उच्च: पूर्ण मेरु विस्तार एवं उच्च बाहु/विपरीत लीवर (चक्रासन से मयूरासन व वृश्चिकासन)",
        descriptionEn:
          "Culminate physical Hatha posture mastery through full-arc Chakrasana, Poorna Dhanurasana, Hanumanasana sagittal splits, L-sit Brahmacharyasana, Peacock Mayurasana, Astavakrasana, and forearm Vrischikasana.",
        descriptionHi:
          "चक्रासन, पूर्ण धनुरासन एवं हनुमानासन के पूर्ण विस्तार से लेकर ब्रह्मचर्यासन, मयूरासन, अष्टावक्रासन एवं वृश्चिकासन की उच्च आसन सिद्धि।",
        pedagogicalFocusEn:
          "Full-range thoracic spinal extension, sagittal pelvic symmetry, and prerequisite-gated straight/bent-arm high-leverage balances.",
        pedagogicalFocusHi:
          "पूर्ण वक्षीय मेरु विस्तार, सममित श्रोणि लचीलापन तथा बकासन-आधारित उच्च बाहु एवं अग्रबाहु संतुलन।",
        coverImageUrl: null,
        estimatedWeeks: 10,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:03:00.000Z"),
      },
      {
        id: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        tenantId: null,
        stageNumber: 4,
        prerequisitePathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        slug: "yoga-pranayama-breath-mechanics-nadi-shodhana-kumbhaka",
        discipline: "YOGA" as const,
        yogaSubModule: "PRANAYAMA" as const,
        style: "Classical & Tantric Pranayama",
        difficulty: "INTERMEDIATE" as const,
        titleEn:
          "Pranayama: Breath Mechanics, Nadi Shodhana, Cooling/Acoustic Breaths & Kumbhaka",
        titleHi:
          "प्राणायाम: श्वसन यांत्रिकी, नाड़ी शोधन, शीतल/नाद प्राणायाम एवं बंध-आधारित कुंभक",
        descriptionEn:
          "Unify three-lobe Full Yogic Breathing, purify Ida and Pingala nadis via zero-retention Nadi Shodhana, pacify autonomic heat via Sheetali/Bhramari/Ujjayi, and unlock Maha-Bandha-gated Kumbhaka, Bhastrika, and Kapalbhati.",
        descriptionHi:
          "पूर्ण योगिक श्वसन से आरंभ कर कुंभक-रहित नाड़ी शोधन, शीतली-भ्रामरी व उज्जायी प्रशमन तथा महाबंध सिद्धि के पश्चात सहित कुंभक, भस्त्रिका एवं कपालभाति।",
        pedagogicalFocusEn:
          "Diaphragmatic-thoracic-clavicular wave integration, Nadi purification, vagal acoustic resonance, and cross-branch Maha-Bandha-protected Kumbhaka retention.",
        pedagogicalFocusHi:
          "त्रि-स्तरीय श्वसन तरंग, इड़ा-पिंगला समता, ध्वनि प्रशमन और महाबंध द्वारा सुरक्षित अंतर्कुंभक/बहिर्कुंभक।",
        coverImageUrl: null,
        estimatedWeeks: 8,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:04:00.000Z"),
      },
      {
        id: FITNESS_PATH_IDS.YOGA_BANDHA,
        tenantId: null,
        stageNumber: 5,
        prerequisitePathId: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        slug: "yoga-bandha-jalandhara-moola-uddiyana-maha-bandha",
        discipline: "YOGA" as const,
        yogaSubModule: "BANDHA" as const,
        style: "Hatha & Tantric Bandha",
        difficulty: "INTERMEDIATE" as const,
        titleEn: "Bandha: Jalandhara, Moola, Uddiyana & Maha Bandha",
        titleHi: "बंध: जालंधर, मूल, उड्डीयान एवं महाबंध",
        descriptionEn:
          "Isolate Jalandhara throat seal, Moola perineal root contraction, and empty-stomach Uddiyana thoracic vacuum individually before uniting all three in Maha Bandha—the master lock that unlocks Kumbhaka and Maha Mudra.",
        descriptionHi:
          "जालंधर, मूल व खाली पेट उड्डीयान बंध की पृथक दक्षता के पश्चात महाबंध (त्रय बंध) की सिद्धि—जो प्राणायाम में कुंभक और मुद्रा शाखा में महामुद्रा का द्वार खोलती है।",
        pedagogicalFocusEn:
          "Carotid baroreceptor protection, sub-atmospheric diaphragmatic vacuum, Brahma/Vishnu/Rudra Granthi release, and cross-branch prerequisite mastery.",
        pedagogicalFocusHi:
          "रक्तचाप संवेदक सुरक्षा, वक्षीय निर्वात नियंत्रण, त्रि-ग्रंथि भेदन एवं कुंभक-महामुद्रा हेतु अनिवार्य पूर्व-सिद्धि।",
        coverImageUrl: null,
        estimatedWeeks: 6,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:05:00.000Z"),
      },
      {
        id: FITNESS_PATH_IDS.YOGA_MUDRA,
        tenantId: null,
        stageNumber: 6,
        prerequisitePathId: FITNESS_PATH_IDS.YOGA_BANDHA,
        slug: "yoga-mudra-hasta-pratyahara-gate-mana-kaya-maha-mudras",
        discipline: "YOGA" as const,
        yogaSubModule: "MUDRA" as const,
        style: "Hatha & Tantric Mudra",
        difficulty: "INTERMEDIATE" as const,
        titleEn: "Mudra: Hasta, Pratyahara Gate, Mana, Kaya & Maha Mudras",
        titleHi: "मुद्रा: हस्त, प्रत्याहार द्वार, मन, काया एवं महामुद्राएँ",
        descriptionEn:
          "Establish steady Dhyana seats with Chin/Jnana Hasta Mudras, seal sensory gates in Hridaya & Shanmukhi Mudra, direct subtle currents via Shambhavi/Khechari/Prana Mudra, and culminate in Maha-Bandha-gated Maha Mudra, Bheda & Vedha.",
        descriptionHi:
          "ध्यान आसनों के साथ चिन्-ज्ञान हस्त मुद्राएँ, हृदय व षण्मुखी प्रत्याहार मुद्रा, शाम्भवी-खेचरी-प्राण मुद्रा तथा महाबंध-आधारित महामुद्रा, महाभेद व महावेध।",
        pedagogicalFocusEn:
          "Peripheral pranic circuit sealing, cranial sensory withdrawal, neuromuscular drishti/palate locks, and integrated Sushumna seals.",
        pedagogicalFocusHi:
          "बाह्य प्राण क्षरण रोकना, इंद्रिय प्रत्याहार, भ्रूमध्य-खेचरी संयम और सुषुम्ना प्राण उत्थान।",
        coverImageUrl: null,
        estimatedWeeks: 8,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:06:00.000Z"),
      },
      {
        id: FITNESS_PATH_IDS.YOGA_MEDITATION,
        tenantId: null,
        stageNumber: 7,
        prerequisitePathId: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        slug: "yoga-meditation-trataka-pratyahara-soham-chakra-dhyana",
        discipline: "YOGA" as const,
        yogaSubModule: "MEDITATION" as const,
        style: "Raja & Tantric Dhyana",
        difficulty: "INTERMEDIATE" as const,
        titleEn: "Meditation: Trataka, Pratyahara Stillness, Soham & Chakra Dhyana",
        titleHi: "ध्यान: त्राटक, प्रत्याहार स्थिरता, सोहम् एवं चक्र ध्यान",
        descriptionEn:
          "Cultivate one-pointed Ekagrata through Bahiranga/Antaranga Trataka, immovable Kayasthairya & Antar Mouna witness silence, Soham Ajapa Japa along the psychic passage, and 7-Chakra Sushumna Dhyana—plus Classical Shatkarma Reference Study.",
        descriptionHi:
          "ज्योति त्राटक, कायस्थैर्य व अंतर्मौन साक्षी स्थिरता, सोहम् अजपा जप और सप्त-चक्र सुषुम्ना ध्यान—साथ ही प्रत्यक्ष गुरु-निर्देशित शास्त्रीय षट्कर्म का सुरक्षित सैद्धांतिक अध्ययन।",
        pedagogicalFocusEn:
          "Ocular-to-Ajna Dharana, non-reactive Antar Mouna witness awareness, spontaneous Soham breath mantra, Chakra visualization, and read-only Shatkarma literacy.",
        pedagogicalFocusHi:
          "त्राटक धारणा, निर्विचार साक्षी भाव, सोहम् प्राण जप, चक्र ध्यान तथा षट्कर्म का सुरक्षित सैद्धांतिक विवेचन।",
        coverImageUrl: null,
        estimatedWeeks: 8,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:07:00.000Z"),
      },
      {
        id: FITNESS_PATH_IDS.CALISTHENICS_SKILL_TREE,
        tenantId: null,
        stageNumber: 8,
        prerequisitePathId: null,
        slug: "calisthenics-skill-tree-scapular-foundation-to-handstand",
        discipline: "CALISTHENICS" as const,
        yogaSubModule: null,
        style: "Bodyweight Skill",
        difficulty: "INTERMEDIATE" as const,
        titleEn: "Calisthenics Skill Tree: Scapular Foundation to Freestanding Handstand",
        titleHi: "कैलिस्थेनिक्स कौशल वृक्ष: स्कैपुला आधार से फ्रीस्टैंडिंग हैंडस्टैंड तक",
        descriptionEn:
          "Independent peer bodyweight skill curriculum: straight-arm scapular protraction, hollow-body core bracing, elevated overhead pike pressing, chest-to-wall stacking, and freestanding fingertip balance—with optional cross-discipline Hatha bridges.",
        descriptionHi:
          "स्वतंत्र शारीरिक-भार कौशल वृक्ष: स्कैपुलर नियंत्रण, हॉलो बॉडी कोर तनाव, एलिवेटेड पाइक पुश-अप्स और चेस्ट-टू-वॉल संरेखण से स्वतंत्र हैंडस्टैंड तक।",
        pedagogicalFocusEn:
          "Straight-arm scapular elevation, posterior pelvic tilt under load, vertical overhead pushing mechanics, and cambered fingertip proprioception.",
        pedagogicalFocusHi:
          "सीधी भुजाओं से स्कैपुला उत्थान, हॉलो-बॉडी संरेखण, ऊर्ध्वाधर पुशिंग शक्ति और उंगलियों के सूक्ष्म दबाव से मुक्त संतुलन।",
        coverImageUrl: null,
        estimatedWeeks: 8,
        isPublished: true,
        createdAt: new Date("2026-01-01T00:08:00.000Z"),
      },
    ];

    for (const pathItem of globalPathsSeed) {
      await prisma.fitnessPath.upsert({
        where: { id: pathItem.id },
        update: {
          tenantId: pathItem.tenantId,
          stageNumber: pathItem.stageNumber,
          prerequisitePathId: pathItem.prerequisitePathId,
          slug: pathItem.slug,
          discipline: pathItem.discipline,
          yogaSubModule: pathItem.yogaSubModule,
          style: pathItem.style,
          difficulty: pathItem.difficulty,
          titleEn: pathItem.titleEn,
          titleHi: pathItem.titleHi,
          descriptionEn: pathItem.descriptionEn,
          descriptionHi: pathItem.descriptionHi,
          pedagogicalFocusEn: pathItem.pedagogicalFocusEn,
          pedagogicalFocusHi: pathItem.pedagogicalFocusHi,
          coverImageUrl: pathItem.coverImageUrl,
          estimatedWeeks: pathItem.estimatedWeeks,
          isPublished: pathItem.isPublished,
          createdAt: pathItem.createdAt,
        },
        create: pathItem,
      });
    }

    const globalLessonsSeed: SeedLessonDefinition[] = [
      // ======================================================================
      // STAGE 1: SUBTLE BODY, PAWANMUKTASANA PART 1 & RELAXATION (4 Steps)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: null,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "prarambhik-sthiti-pawanmuktasana-part-1-joint-awakening",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Mobility & Joints",
        practiceGroup: "Pawanmuktasana Part 1: Anti-Rheumatic",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 20,
        sanskritOrAltName: "प्रारंभिक स्थिति एवं पवनमुक्तासन भाग-1 • Padanguli Naman to Greeva Sanchalana",
        titleEn: "Prarambhik Sthiti & Pawanmuktasana Part 1 (Anti-Rheumatic Joint Awakening)",
        titleHi: "प्रारंभिक स्थिति एवं पवनमुक्तासन भाग-1 (संधि जागरण श्रृंखला)",
        subtitleEn:
          "Systematically mobilize every peripheral joint from toes, ankles, knees, and hips up to fingers, wrists, shoulders, and cervical spine.",
        subtitleHi:
          "पादांगुलि नमन से ग्रीवा संचालन तक शरीर के प्रत्येक जोड़ की सूक्ष्म जकड़न और वात अवरोध को शांत जागरूकता से मुक्त करें।",
        youtubeVideoId: "4sr_QmmSFcM",
        targetMusclesPrimary: ["calves", "quads", "hip_flexors", "shoulders", "forearms_wrists"],
        targetMusclesSecondary: ["neck_traps", "upper_back", "lower_back", "arms"],
        targetOrgans: ["brain_nervous", "heart_circulation", "spine_chakra"],
        targetChakras: ["mooladhara", "vishuddhi", "ida_nadi", "pingala_nadi"],
        contraindicationsEn: [
          "Avoid full circular neck rolling in severe cervical spondylosis; practice gentle half-arcs only.",
          "Do not force knee or hip rotations past acute post-surgical range Limits.",
        ],
        contraindicationsHi: [
          "तीव्र सर्वाइकल स्पॉन्डिलाइटिस में गर्दन को पूरा गोल न घुमाएँ; केवल धीमे अर्ध-चाप करें।",
          "हाल ही में हुई घुटने या कूल्हे की सर्जरी में किसी भी जोड़ को दर्द की सीमा से आगे न मोड़ें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["scapular-pushups-and-hollow-body-hold"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Sit tall in Prarambhik Sthiti (base seated position) with legs extended comfortably ahead and palms resting lightly behind the hips so the spine remains effortlessly upright without lower-back strain. Progress upward in strict anatomical sequence: Padanguli Naman (toe flexion/extension), Goolf Naman and Chakra (ankle flexion and rotations), Janu Naman and Chakra (knee hinge and circular tracking), Ardha Titali and Poorna Titali (half and full butterfly hip release), followed by Mushtika Bandhana, Manibandha Chakra,Kehuni Naman, Skandha Chakra (shoulder socket circles), and unhurried Greeva Sanchalana (four-phase neck movements).",
          cues: [
            "Keep the rest of the body completely relaxed while isolating one joint pair at a time.",
            "Move smoothly through the full pain-free arc rather than rushing mechanically.",
            "Support the lower back against a cushion or wall if hamstrings pull the pelvis backward.",
          ],
          breathing:
            "Coordinate breath deliberately with every joint arc: inhale as a joint opens, extends, or lifts upward; exhale slowly through the nose as a joint flexes, folds inward, or lowers toward the earth.",
          roundsCounterpose:
            "Perform 8 to 10 slow, mindful repetitions in each direction per joint group. Pause for three quiet breaths in Prarambhik Sthiti between lower-body and upper-body sequences, and conclude in Shavasana.",
          awareness:
            "Direct full mental attention to the tactile sensation of warmth, synovial lubrication, and subtle pranic flow inside the active joint capsule, gradually awakening Mooladhara grounding and Vishuddhi cervical ease.",
          benefitsContra:
            "Dissolves rheumatic stiffness, improves peripheral venous circulation, and trains meditative body-breath coordination required for advanced asanas. Skip deep backward neck drop if experiencing vertigo or cervical disc compression.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "प्रारंभिक स्थिति में दोनों पैरों को सामने फैलाकर बैठें और हथेलियों को कूल्हों के थोड़ा पीछे ज़मीन पर टिकाएँ ताकि रीढ़ बिना तनाव के सहज सीधी रहे। नीचे से ऊपर के क्रम में अभ्यास करें: पादांगुलि नमन, गुल्फ नमन व गुल्फ चक्र, जानु नमन, अर्ध तितली व पूर्ण तितली आसन, तत्पश्चात मुष्टिका बंधन, मणिबंध चक्र, केहुनी नमन, स्कंध चक्र और अंत में अत्यंत धीमी गति से ग्रीवा संचालन।",
          cues: [
            "जिस जोड़ का अभ्यास हो रहा हो केवल उसी को गतिशील रखें, शेष शरीर को शिथिल छोड़ दें।",
            "यांत्रिक जल्दबाज़ी के बजाय प्रत्येक कोण को पूर्ण सजगता से अनुभव करें।",
          ],
          breathing:
            "जोड़ के विस्तार या ऊपर उठने पर धीमा पूरक (श्वास भीतर) करें और संकुचन या नीचे आने पर शांत रेचक (श्वास बाहर) करें।",
          roundsCounterpose:
            "प्रत्येक संधि अभ्यास की 8 से 10 शांत आवृत्तियाँ दोनों दिशाओं में करें। अभ्यास के अंत में 3–5 मिनट शवासन में विश्राम करें।",
          awareness:
            "सक्रिय जोड़ की संधि-गुहा में बढ़ती सौम्य ऊष्मा, लचीलेपन और सूक्ष्म प्राण प्रवाह पर मन एकाग्र रखें।",
          benefitsContra:
            "संधिवात, जकड़न और सुस्ती को दूर कर रक्त व प्राण संचार को सुचारु बनाता है। चक्कर आने या तीव्र ग्रीवा दर्द में गर्दन को पीछे अधिक न झुकाएँ।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S1_STEP2_EYE_YOGA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 2,
        slug: "yogic-eye-exercises-palming-and-drishti-prep",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Ocular & Neural Calm",
        practiceGroup: "Eye Exercises",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 12,
        sanskritOrAltName: "योगिक नेत्र व्यायाम • Palming, Directional Viewing & Preliminary Nasikagra Drishti",
        titleEn: "Yogic Eye Exercises (Palming, Directional Viewing & Nasikagra Prep)",
        titleHi: "योगिक नेत्र व्यायाम (पामिंग, दिशात्मक दृष्टि एवं प्रारंभिक नासिकाग्र अभ्यास)",
        subtitleEn:
          "Relieve digital ocular strain, balance extraocular muscles, and cultivate steady optic-nerve stillness for Trataka and Mudras.",
        subtitleHi:
          "हथेलियों की ऊष्मा (पामिंग) और नियंत्रित दृष्टि संचालन द्वारा आँखों की थकान दूर करें तथा त्राटक व ध्यान मुद्राओं की नींव रखें।",
        youtubeVideoId: "qbe6G0LqT2o",
        targetMusclesPrimary: ["neck_traps"],
        targetMusclesSecondary: ["upper_back", "shoulders"],
        targetOrgans: ["brain_nervous", "adrenal_endocrine"],
        targetChakras: ["ajna", "ida_nadi"],
        contraindicationsEn: [
          "Remove spectacles and rigid contact lenses before beginning ocular exercises.",
          "Discontinue Nasikagra convergence immediately if glaucoma, retinal detachment, or acute migraine is present.",
        ],
        contraindicationsHi: [
          "अभ्यास से पूर्व चश्मा या कॉन्टैक्ट लेंस उतार दें।",
          "ग्लूकोमा, रेटिना विकार या तीव्र माइग्रेन होने पर नासिकाग्र दृष्टि एवं तीव्र नेत्र घूर्णन न करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["trataka-and-jala-neti-hygiene-guide"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Sit comfortably with head and cervical spine strictly still—only the eyes move. Rub both palms briskly until warm and cup them gently over closed eyelids without pressing the eyeballs (Palming). Follow with sideways viewing, up-and-down viewing, diagonal viewing, slow clockwise/counter-clockwise rotational viewing, near-to-distant accommodation shifts (thumb tip to horizon), and brief preliminary Nasikagra Drishti (softly converging gaze toward the nose tip for three seconds at a time).",
          cues: [
            "Keep facial muscles, forehead, and jaw completely soft throughout every ocular sweep.",
            "Seal every individual eye exercise with 20 seconds of warm Palming in darkness.",
          ],
          breathing:
            "Inhale smoothly as the gaze travels away from center or toward the distant horizon; exhale softly as the gaze returns to center or focuses near.",
          roundsCounterpose:
            "Complete 6 to 8 repetitions per directional plane, interspersing Palming after each set, and finish by splashing cool water gently over closed lids or resting in Shavasana.",
          awareness:
            "Observe the soothing darkness behind closed lids during Palming, sensing optic nerve tension melting backward into Ajna Chakra at the midbrain.",
          benefitsContra:
            "Alleviates ciliary muscle fatigue from screens, sharpens visual accommodation, and prepares steady Drishti for balancing poses and Trataka. Avoid extreme ocular range with active retinal pathology.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "सिर और गर्दन को पूर्णतः स्थिर रखते हुए आरामदायक ध्यान आसन में बैठें। दोनों हथेलियों को रगड़कर गर्म करें और बिना आँखों की पुतलियों को दबाए बंद पलकों पर कोमलता से रखें (पामिंग)। इसके बाद क्रमशः दाएँ-बाएँ, ऊपर-नीचे, तिरछी दृष्टि, धीमा वृत्ताकार नेत्र संचालन, दूर-पास दृष्टि समायोजन और संक्षिप्त प्रारंभिक नासिकाग्र दृष्टि का अभ्यास करें।",
          cues: [
            "भौंहों और जबड़े को बिल्कुल ढीला रखें; केवल नेत्र गोलक सहज गति करें।",
            "प्रत्येक अभ्यास के बीच 20 सेकंड पामिंग का अंधकार विश्राम अवश्य लें।",
          ],
          breathing:
            "दृष्टि को केंद्र से बाहर या दूर ले जाते समय पूरक करें और केंद्र या समीप लाते समय शांत रेचक करें।",
          roundsCounterpose:
            "प्रत्येक दिशा में 6 से 8 आवृत्तियाँ करें और अंत में लंबी पामिंग व शवासन से नेत्र तंत्रिकाओं को विश्राम दें।",
          awareness:
            "बंद पलकों के पीछे शांत अंधकार और आज्ञा चक्र (भ्रूमध्य के पीछे) में नेत्र तंत्रिकाओं के गहरे विश्राम का अनुभव करें।",
          benefitsContra:
            "स्क्रीन जनित नेत्र थकान को मिटाता है और एकाग्रता व त्राटक की क्षमता विकसित करता है। ग्लूकोमा या रेटिना की समस्या में तीव्र नेत्र खिंचाव न करें।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S1_STEP3_SHAVASANA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 3,
        slug: "shavasana-matsya-kridasana-relaxation",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Restorative & Relaxation",
        practiceGroup: "Relaxation Asanas",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 15,
        sanskritOrAltName: "शवासन एवं मत्स्य क्रीड़ासन • Conscious Neuromuscular Relaxation",
        titleEn: "Shavasana & Matsya Kridasana (Conscious Neuromuscular Relaxation)",
        titleHi: "शवासन एवं मत्स्य क्रीड़ासन (चेतन नाड़ी-पेशी विश्राम)",
        subtitleEn:
          "Master wakeful supine stillness and side-lying recovery—the universal counterpose that integrates pranic shifts after inversions and active sequences.",
        subtitleHi:
          "जाग्रत सजगता के साथ पूर्ण शारीरिक शिथिलता—समस्त विपरीत आसनों और सक्रिय अभ्यासों के बाद प्राण संतुलन का अनिवार्य विश्राम।",
        youtubeVideoId: "Mc-38vuwE1Y",
        targetMusclesPrimary: ["lower_back", "neck_traps"],
        targetMusclesSecondary: ["shoulders", "hip_flexors", "core"],
        targetOrgans: ["brain_nervous", "heart_circulation", "adrenal_endocrine"],
        targetChakras: ["anahata", "ajna", "ida_nadi"],
        contraindicationsEn: [
          "During late pregnancy or acute lumbar sciatica, substitute Matsya Kridasana (side-lying Flapping Fish Pose) instead of lying flat supine.",
        ],
        contraindicationsHi: [
          "गर्भावस्था के अंतिम महीनों या तीव्र साइटिका कमर दर्द में सीधे पीठ के बल लेटने के बजाय करवट लेकर मत्स्य क्रीड़ासन में विश्राम करें।",
        ],
        counterposeSlug: null,
        complementarySlugs: ["full-yogic-breathing-integration"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "In Shavasana, lie supine with feet hip-width apart falling naturally outward, arms resting 15 centimeters from the sides with palms turned upward, and chin slightly tucked so the cervical spine lengthens evenly. For Matsya Kridasana (Flapping Fish Pose), lie comfortably on one side, interlace fingers as a pillow under the cheek, keep the bottom leg straight, and draw the bent upper knee forward onto the mat or bolster to decompress the腰-sacral nerve roots.",
          cues: [
            "Ensure complete bilateral symmetry from heels through pelvis to crown before settling.",
            "Remain lucidly awake—Shavasana is conscious pratyahara, not sleep.",
          ],
          breathing:
            "Allow breathing to become effortless, slow, and abdominal. Count backward mentally from 27 down to 1 with each rise and fall of the navel; restart gently at 27 if the mind wanders.",
          roundsCounterpose:
            "Hold for 5 to 12 minutes at the close of asana practice, or 1 to 2 minutes between demanding spinal levers and inversions.",
          awareness:
            "Rotate awareness systematically from right big toe through every limb and organ up to the crown, feeling tension dissolve into Anahata and Ajna stillness.",
          benefitsContra:
            "Lowers sympathetic cortisol tone, normalizes blood pressure, and consolidates neuromuscular learning. Use Matsya Kridasana whenever supine lying compresses the vena cava or lower back.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "शवासन के लिए पीठ के बल सीधे लेटें, दोनों पैरों में लगभग डेढ़ फुट का अंतर रखकर पंजों को सहज बाहर ढलकने दें, हथेलियाँ आकाश की ओर खुली रखते हुए भुजाओं को शरीर से थोड़ा दूर रखें और गर्दन को बिल्कुल सीधा मध्य में टिकाएँ। मत्स्य क्रीड़ासन में एक करवट लेटकर हाथों का तकिया बनाएँ, नीचे का पैर सीधा रखें और ऊपर के घुटने को मोड़कर सामने मैट पर टिकाएँ।",
          cues: [
            "शरीर को हिलाए बिना सजग साक्षी बने रहें—शवासन निद्रा नहीं, जाग्रत विश्राम है।",
            "कमर दर्द या गर्भावस्था में मत्स्य क्रीड़ासन अत्यंत सुखद विकल्प है।",
          ],
          breathing:
            "श्वास को पूरी तरह स्वाभाविक और उदरीय रहने दें। नाभि के प्रत्येक उभार व विश्राम के साथ मन ही मन 27 से 1 तक उल्टी गिनती करें।",
          roundsCounterpose:
            "आसन सत्र के अंत में 5 से 12 मिनट तथा कठिन आसनों या शीर्षासन के बाद 1 से 2 मिनट अभ्यास करें।",
          awareness:
            "दाएँ पैर के अंगूठे से सिर के शिखर तक क्रमशः प्रत्येक अंग को मानसिक रूप से शिथिल करते हुए अनाहत और आज्ञा चक्र की शांति में ठहरें।",
          benefitsContra:
            "उच्च रक्तचाप, अनिद्रा, मानसिक थकान और एड्रेनल तनाव को गहराई से शांत करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S1_STEP4_YOGIC_BREATH,
        pathId: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP3_SHAVASANA,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "full-yogic-breathing-integration",
        discipline: "YOGA",
        yogaSubModule: "PRANAYAMA",
        style: "Classical Hatha",
        category: "Breathwork",
        practiceGroup: "Pre-Pranayama Breathing",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 15,
        sanskritOrAltName: "पूर्ण योगिक श्वसन • Abdominal, Thoracic & Clavicular Integration",
        titleEn: "Natural to Full Yogic Breathing (Abdominal, Thoracic & Clavicular Integration)",
        titleHi: "स्वाभाविक से पूर्ण योगिक श्वसन (उदरीय, वक्षीय एवं जत्रुक समन्वय)",
        subtitleEn:
          "Retrain diaphragmatic mechanics and unite all three pulmonary zones into one seamless pranic wave—the mandatory foundation for Stage 3 Pranayama.",
        subtitleHi:
          "डायाफ्राम, पसलियों और ऊपरी फेफड़ों को एक अखंड तरंग में जोड़कर प्राणायाम साधना के लिए आवश्यक श्वसन दक्षता विकसित करें।",
        youtubeVideoId: "SorZpHuL8gg",
        targetMusclesPrimary: ["core", "chest"],
        targetMusclesSecondary: ["upper_back", "lower_back", "neck_traps"],
        targetOrgans: ["lungs_respiratory", "heart_circulation", "brain_nervous", "adrenal_endocrine"],
        targetChakras: ["manipura", "anahata", "ida_nadi", "pingala_nadi"],
        contraindicationsEn: [
          "Never strain or over-inflate the lungs to the point of dizziness or neck muscle tension.",
          "Zero breath retention (Kumbhaka) at this foundational stage.",
        ],
        contraindicationsHi: [
          "फेफड़ों में बलपूर्वक अत्यधिक हवा भरकर गर्दन में तनाव या चक्कर की स्थिति न आने दें।",
          "इस प्रारंभिक चरण में श्वास को भीतर या बाहर बिल्कुल न रोकें (कुंभक वर्जित)।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["nadi-shodhana-pranayama-techniques-1-and-2"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Begin lying in Shavasana (with knees optionally bent) placing the right palm over the navel and left palm over the center of the ribcage, then transition to an upright cross-legged seat once the mechanics feel effortless. First isolate Abdominal Breathing (diaphragm descends, navel rises softly without rib flare), next isolate Thoracic Breathing (lateral ribs expand outward like an accordion), and finally sense Clavicular expansion at the very crest of inhalation before uniting all three into one unbroken wave.",
          cues: [
            "Inhale smoothly from bottom to top: Abdomen → Ribcage → Upper Chest.",
            "Exhale smoothly from top to bottom or relax chest and draw the navel gently inward last.",
            "Keep shoulders and facial muscles completely passive.",
          ],
          breathing:
            "Establish an unhurried 1:1 rhythm (e.g., 5-second seamless three-part inhalation, 5-second complete exhalation) strictly through the nostrils with zero retention.",
          roundsCounterpose:
            "Practice 10 to 15 conscious rounds daily, then release all control and observe natural spontaneous breathing for two minutes.",
          awareness:
            "Follow the wave-like expansion of prana rising from Manipura at the navel through Anahata in the heart center, and its quiet settling on every exhalation.",
          benefitsContra:
            "Utilizes full alveolar lung capacity, oxygenates blood efficiently, and corrects shallow chest breathing caused by chronic stress. Never force hyperventilation.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "प्रारंभ में शवासन में लेटकर दाईं हथेली नाभि पर और बाईं हथेली वक्ष पर रखें; अभ्यास सहज होने पर सीधे बैठकर करें। पहले केवल उदरीय (डायाफ्रामिक) श्वसन, फिर वक्षीय (पसलियों का पार्श्व विस्तार) और अंत में जत्रुक (ऊपरी फेफड़ों का हल्का उभार) को अलग-अलग अनुभव करें। तत्पश्चात तीनों को एक अखंड, शांत लहर के रूप में जोड़ें।",
          cues: [
            "पूरक का क्रम: पहले उदर फूले → फिर पसलियाँ फैलें → अंत में ऊपरी वक्ष भरे।",
            "रेचक करते समय कंधों को ढीला रखते हुए अंत में नाभि को कोमलता से भीतर जाने दें।",
          ],
          breathing:
            "बिना किसी झटके या कुंभक (रोक) के 5 सेकंड पूरक और 5 सेकंड रेचक की सम और ध्वनिहीन लय रखें।",
          roundsCounterpose:
            "प्रतिदिन 10 से 15 शांत चक्र करें और अंत में दो मिनट स्वाभाविक श्वास के साक्षी बनें।",
          awareness:
            "मणिपूर (नाभि) से अनाहत (हृदय) तक उठती प्राण तरंग और प्रश्वास के साथ गहरे आंतरिक विश्राम का बोध करें।",
          benefitsContra:
            "फेफड़ों की पूर्ण क्षमता को जागृत कर तनावजनित उथली श्वास को सुधारता है तथा नाड़ी शोधन प्राणायाम का मार्ग प्रशस्त करता है।",
        }),
      },

      // ======================================================================
      // STAGE 2: CORE PRANA (PM 2 & 3), SEATED STABILITY & NAMASKARAS (6 Steps)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.S2_STEP1_PM2,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 4,
        slug: "pawanmuktasana-part-2-digestive-abdominal-group",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Spine & Core",
        practiceGroup: "Pawanmuktasana Part 2: Digestive",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 22,
        sanskritOrAltName: "पवनमुक्तासन भाग-2 • Padotthanasana, Supta Pawanmuktasana & Naukasana",
        titleEn: "Pawanmuktasana Part 2 (Digestive & Abdominal Group)",
        titleHi: "पवनमुक्तासन भाग-2 (पाचन एवं उदर शक्ति समूह)",
        subtitleEn:
          "Strengthen deep abdominal wall, stimulate digestive peristalsis, and release trapped apana vayu through progressive leg raises, knee-to-chest folds, and Naukasana.",
        subtitleHi:
          "उत्तानपादासन, सुप्त पवनमुक्तासन और नौकासन के क्रमिक अभ्यास से जठराग्नि को प्रदीप्त करें तथा कमर-कोर को सुदृढ़ बनाएँ।",
        youtubeVideoId: "4rYmpmROfeE",
        targetMusclesPrimary: ["core", "hip_flexors"],
        targetMusclesSecondary: ["quads", "lower_back", "neck_traps"],
        targetOrgans: ["digestive", "adrenal_endocrine", "spine_chakra"],
        targetChakras: ["manipura", "swadhisthana"],
        contraindicationsEn: [
          "Avoid double-leg raises if you have lumbar disc herniation, sciatica, or abdominal hernia; use single-leg variations with lower back pressed flat.",
          "Do not lift the head toward the knees in Supta Pawanmuktasana with cervical spondylosis or high blood pressure.",
        ],
        contraindicationsHi: [
          "स्लिप डिस्क, साइटिका या हर्निया होने पर दोनों पैर एक साथ ऊपर न उठाएँ; केवल एक-एक पैर से कमर टिकाकर अभ्यास करें।",
          "उच्च रक्तचाप या गर्दन दर्द में सुप्त पवनमुक्तासन में सिर को ऊपर न उठाएँ।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["scapular-pushups-and-hollow-body-hold"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Lie supine on a firm mat with lumbar spine anchored smoothly. Practice single-leg Padotthanasana (raised leg arcs to 90 degrees without lifting the opposite hip), Padachakrasana (controlled hip-socket leg circles), Supta Pawanmuktasana (hugging one then both knees snugly to the chest while bringing nose gently toward knees), Jhulan Lurhakanasana (gentle spinal rocking on a padded mat), and Naukasana (balancing on sit-bones/sacrum with straight legs and torso lifted 15–20 centimeters off the floor).",
          cues: [
            "Keep the lower back pressed into the mat throughout every leg lift and descent.",
            "Never hold your breath while straining the neck; let deep transverse core do the lifting.",
          ],
          breathing:
            "Inhale while raising straight legs in Padotthanasana and exhale slowly while lowering; in Supta Pawanmuktasana, exhale completely as thighs compress the abdomen and nose rises toward knees.",
          roundsCounterpose:
            "Perform 5 to 8 controlled rounds of single-leg variations and 3 to 5 rounds of Supta Pawanmuktasana and Naukasana, resting in Shavasana whenever abdominal fatigue appears.",
          awareness:
            "Focus on visceral massage across the ascending/descending colon and steady heat awakening at Manipura Chakra behind the navel.",
          benefitsContra:
            "Relieves sluggish digestion, bloating, and lower-back weakness caused by hypotonic abdominals. Strictly avoid after abdominal surgery, hernia, or during pregnancy.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "पीठ के बल लेटकर कमर को मैट पर स्थिर टिकाएँ। क्रमशः एक-एक पैर से पादोत्तानासन, पादचक्रासन, सुप्त पवनमुक्तासन (घुटनों को वक्ष से लगाकर नासिका को घुटनों के पास लाना), झूलन लुढ़कनासन और अंत में नौकासन (नितंबों पर संतुलन बनाते हुए पैर व धड़ को ज़मीन से हल्का ऊपर उठाना) का अभ्यास करें।",
          cues: [
            "पैर उठाते व नीचे लाते समय निचली कमर को मैट से उठने न दें।",
            "गर्दन में तनाव हो तो सुप्त पवनमुक्तासन में सिर मैट पर ही टिकाए रखें।",
          ],
          breathing:
            "पादोत्तानासन में पैर उठाते समय पूरक और नीचे लाते समय धीमा रेचक करें; सुप्त पवनमुक्तासन में घुटनों को पेट पर दबाते समय पूर्ण रेचक करें।",
          roundsCounterpose:
            "प्रत्येक अभ्यास की 3 से 5 नियंत्रित आवृत्तियाँ करें और बीच-बीच में उदरीय श्वसन के साथ शवासन में विश्राम लें।",
          awareness:
            "आँतों पर पड़ने वाले सौम्य दबाव और नाभि केंद्र (मणिपूर चक्र) में जागृत होती जठराग्नि पर ध्यान टिकाएँ।",
          benefitsContra:
            "अपच, गैस, कब्ज़ और उदर की शिथिलता को दूर कर कोर को मज़बूत बनाता है। हर्निया, गर्भावस्था या तीव्र कमर दर्द में दोनों पैर एक साथ न उठाएँ।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S2_STEP2_PM3_SHAKTI_BANDHA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S2_STEP1_PM2,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 5,
        slug: "pawanmuktasana-part-3-shakti-bandha-asanas",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Pelvic & Energy Release",
        practiceGroup: "Pawanmuktasana Part 3: Shakti Bandha",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 22,
        sanskritOrAltName: "शक्ति बंध आसन (पवनमुक्तासन भाग-3) • Chakki Chalanasana, Nauka Sanchalanasana & Kashtha Takshanasana",
        titleEn: "Pawanmuktasana Part 3 — Shakti Bandha Asanas (Energy Block Release)",
        titleHi: "पवनमुक्तासन भाग-3 — शक्ति बंध आसन (ऊर्जा अवरोध मुक्ति श्रृंखला)",
        subtitleEn:
          "Dissolve neuromuscular knots in the pelvic floor, hips, solar plexus, and shoulder girdle through rhythmic churning, rowing, rope-pulling, and wood-chopping kriyas.",
        subtitleHi:
          "रज्जु कर्षण, चक्की चालन, नौका संचालन और काष्ठ तक्षणासन द्वारा श्रोणि व मेरुदंड की जकड़न खोलकर प्राण प्रवाह को मुक्त करें।",
        youtubeVideoId: "UvGt83Yt6bA",
        targetMusclesPrimary: ["hip_flexors", "hamstrings", "core", "shoulders", "lower_back"],
        targetMusclesSecondary: ["upper_back", "arms", "glutes", "forearms_wrists"],
        targetOrgans: ["digestive", "adrenal_endocrine", "lungs_respiratory", "spine_chakra"],
        targetChakras: ["mooladhara", "swadhisthana", "manipura", "anahata"],
        contraindicationsEn: [
          "Avoid deep forward hinging or vigorous Kashtha Takshanasana with acute lumbar disc prolapse, severe knee osteoarthritis, or hernia.",
          "Practice gentle modified range during later stages of pregnancy only under qualified prenatal guidance.",
        ],
        contraindicationsHi: [
          "स्लिप डिस्क, हर्निया या घुटनों के तीव्र दर्द में गहरे आगे झुकने और काष्ठ तक्षणासन का अभ्यास न करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["meditation-asanas-and-hasta-mudras"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Begin seated for Rajju Karshanasana (alternately reaching high to pull an imaginary vertical rope with straight spine), Gatyatmak Meru Vakrasana (dynamic seated wide-leg twist), Chakki Chalanasana (wide-legged mill-churning circles hinging strictly from the hip sockets with elbows locked straight), and Nauka Sanchalanasana (full-range boat-rowing motion). Transition into a stable deep squat (Malasana) for Kashtha Takshanasana (raising clasped hands overhead and releasing downward with an expressive 'Ha!' sound) and Vayu Nishkasana.",
          cues: [
            "In Chakki Chalanasana, keep elbows straight and hinge from the pelvis rather than rounding the thoracic spine.",
            "Place a rolled blanket under your heels in Kashtha Takshanasana if ankle dorsiflexion is tight.",
          ],
          breathing:
            "Inhale as the torso leans back or arms rise overhead; exhale fully—audible 'Ha!' in Kashtha Takshanasana—as you sweep forward or chop downward.",
          roundsCounterpose:
            "Complete 5 to 10 smooth cycles clockwise and counter-clockwise in churning and rowing, followed by 5 wood-chopping releases and brief rest in Shavasana.",
          awareness:
            "Sense stagnant pelvic and emotional tension unlocking across Swadhisthana, Manipura, and Anahata, preparing the hips for effortless cross-legged meditation.",
          benefitsContra:
            "Tones pelvic and urogenital nerves, relieves sciatic stiffness preventatively, opens tight adductors, and vents pent-up thoracic frustration. Avoid deep squat impact with meniscus tears.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "सीधे बैठकर रज्जु कर्षणासन (काल्पनिक रस्सी खींचना), गत्यात्मक मेरु वक्रासन, चक्की चालनासन (पैर फैलाकर कोहनियाँ सीधी रखते हुए कूल्हों के जोड़ से बड़ा वृत्त बनाना) और नौका संचालनासन का अभ्यास करें। इसके बाद मलासन में बैठकर काष्ठ तक्षणासन (हाथ ऊपर उठाकर 'हा' ध्वनि के साथ लकड़ी काटने की गति) और वायु निष्कासन करें।",
          cues: [
            "चक्की चालन में कोहनियाँ बिल्कुल सीधी रखें और पीठ मोड़ने के बजाय श्रोणि से झुकें।",
            "मलासन में एड़ियाँ उठती हों तो एड़ियों के नीचे मुड़ा हुआ तौलिया रखें।",
          ],
          breathing:
            "पीछे जाते या भुजाएँ ऊपर उठाते समय गहरा पूरक करें और आगे झुकते समय पूर्ण रेचक (काष्ठ तक्षणासन में मुँह से 'हा' ध्वनि) करें।",
          roundsCounterpose:
            "प्रत्येक दिशा में 5 से 10 आवृत्तियाँ करें और अंत में शवासन में विश्राम लें।",
          awareness:
            "स्वाधिष्ठान, मणिपूर और अनाहत चक्रों की ग्रंथियों के खुलने तथा श्रोणि में सहज हल्केपन का अनुभव करें।",
          benefitsContra:
            "श्रोणि अंगों को सशक्त करता है, भावनात्मक जकड़न मिटाता है और पद्मासन-सिद्धासन के लिए कूल्हों को तैयार करता है। तीव्र कमर या घुटने के दर्द में वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S2_STEP3_VAJRASANA_GROUP,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 6,
        slug: "vajrasana-group-foundations-marjari-shashank-ushtrasana",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Spine & Digestion",
        practiceGroup: "Vajrasana Group",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 20,
        sanskritOrAltName: "वज्रासन समूह • Vajrasana, Marjari-asana, Shashank Bhujangasana & Ushtrasana",
        titleEn: "Vajrasana Group Foundations (Marjari-asana, Shashank Bhujangasana & Ushtrasana)",
        titleHi: "वज्रासन समूह आधार (मार्जारी आसन, शशांक-भुजंगासन एवं उष्ट्रासन)",
        subtitleEn:
          "Establish the diamond kneeling seat and mobilize every spinal vertebra through cat-cow waves, striking cobra glides, and chest-opening camel posture.",
        subtitleHi:
          "वज्रासन की पाचन-वर्धक स्थिरता स्थापित करें तथा मार्जारी आसन, शशांक-भुजंगासन और उष्ट्रासन से संपूर्ण मेरुदंड को लचीला बनाएँ।",
        youtubeVideoId: "NqAK55h9eGg",
        targetMusclesPrimary: ["lower_back", "upper_back", "chest", "quads"],
        targetMusclesSecondary: ["shoulders", "core", "hip_flexors", "glutes"],
        targetOrgans: ["digestive", "thyroid", "lungs_respiratory", "spine_chakra"],
        targetChakras: ["manipura", "anahata", "vishuddhi", "sushumna_nadi"],
        contraindicationsEn: [
          "Pad knees or ankles with folded blankets in Vajrasana if you have patellar sensitivity; avoid deep kneeling after knee ligament injury.",
          "Modify Ushtrasana with palms supporting the sacrum if you have lumbar spondylolisthesis or vertigo.",
        ],
        contraindicationsHi: [
          "घुटनों या टखनों में दर्द होने पर वज्रासन में कंबल का सहारा लें; गंभीर घुटने की चोट में वज्रासन न करें।",
          "चक्कर आने या कमर विकार में पूर्ण उष्ट्रासन के बजाय हथेलियों को कमर पर टिकाकर सौम्य विस्तार करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["padmasana-forward-backward-spinal-levers"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Kneel in Vajrasana with big toes touching and heels slightly parted cradling the sit-bones, spine rising vertically. Move onto hands and knees for Marjari-asana (rippling vertebra by vertebra from tailbone to crown). Settle back into Shashankasana (Hare/Child's fold) and glide the chest low along the mat forward into Bhujangasana before pressing back smoothly (Shashank Bhujangasana). Finish kneeling tall for Ushtrasana, pressing hips forward over knees while lifting the sternum skyward and reaching palms lightly to heels (or sacrum).",
          cues: [
            "In Ushtrasana, keep thighs strictly perpendicular to the floor by engaging glutes gently.",
            "Initiate Marjari-asana from the pelvis, letting the cervical spine follow last.",
          ],
          breathing:
            "Inhale during spinal extension (Marjari arch, gliding up into Bhujangasana, opening chest in Ushtrasana); exhale completely when rounding the back or folding into Shashankasana.",
          roundsCounterpose:
            "Hold Vajrasana for 2–5 minutes (uniquely beneficial even after meals); practice 6–8 slow waves of Marjari-asana and Shashank Bhujangasana, hold Ushtrasana for 5 breaths, and counterpose immediately in Shashankasana.",
          awareness:
            "Track prana undulating smoothly along Sushumna Nadi during spinal waves, culminating in expansive heart and throat opening at Anahata and Vishuddhi in Ushtrasana.",
          benefitsContra:
            "Redirects pelvic blood flow to digestive organs (Vajra Nadi), reverses rounded desk posture, and expands anterior ribcage mobility. Avoid full Ushtrasana with severe neck or lumbar pathology.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "घुटने मोड़कर पैर के अंगूठे मिलाते हुए एड़ियों के मध्य वज्रासन में सीधा बैठें। तत्पश्चात चौपाया स्थिति में आकर मार्जारी आसन की क्रमिक मेरु तरंग करें, शशांकासन से छाती को मैट के समीप सरकाते हुए शशांक-भुजंगासन करें, और अंत में घुटनों पर खड़े होकर कूल्हों को आगे स्थिर रखते हुए वक्ष खोलकर उष्ट्रासन का अभ्यास करें।",
          cues: [
            "उष्ट्रासन में जंघाएँ फर्श से 90 डिग्री लंबवत रहें; कमर पर झटका न दें।",
            "उष्ट्रासन के तुरंत बाद शशांकासन (प्रति-आसन) में 5 श्वास विश्राम अवश्य करें।",
          ],
          breathing:
            "रीढ़ का विस्तार करते व छाती खोलते समय गहरा पूरक करें और पीठ गोल करते या शशांकासन में झुकते समय पूर्ण रेचक करें।",
          roundsCounterpose:
            "वज्रासन 2–5 मिनट (भोजन के बाद भी उपयुक्त), मार्जारी व शशांक-भुजंगासन 6–8 चक्र, उष्ट्रासन 5 शांत श्वास और प्रति-आसन शशांकासन।",
          awareness:
            "सुषुम्ना नाड़ी के समानांतर मेरु तरंग तथा उष्ट्रासन में अनाहत व विशुद्धि चक्र के व्यापक विस्तार पर ध्यान टिकाएँ।",
          benefitsContra:
            "वज्र नाड़ी को सक्रिय कर पाचन सुधारता है और झुके कंधों व पीठ की जकड़न मिटाता है। घुटने की गंभीर चोट में वज्रासन वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S2_STEP4_STANDING_ASANAS,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 7,
        slug: "standing-asanas-tadasana-tiryak-kati-chakrasana-trikonasana",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Standing & Lateral Spine",
        practiceGroup: "Standing Asanas",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 20,
        sanskritOrAltName: "खड़े होकर किए जाने वाले आसन • Tadasana, Tiryak Tadasana, Kati Chakrasana & Trikonasana",
        titleEn: "Standing Asanas (Tadasana, Tiryak Tadasana, Kati Chakrasana & Trikonasana)",
        titleHi: "स्थिर खड़े आसन (ताड़ासन, तिर्यक ताड़ासन, कटि चक्रासन एवं त्रिकोणासन)",
        subtitleEn:
          "Decompress the spine in three planes—axial traction, lateral side-bending, dynamic waist rotation, and grounded triangle geometry.",
        subtitleHi:
          "ताड़ासन के ऊर्ध्व खिंचाव, तिर्यक पार्श्व झुकाव, कटि चक्रासन और त्रिकोणासन द्वारा मेरुदंड को तीनों तलों में सुदृढ़ व संतुलित करें।",
        youtubeVideoId: "S6gB0QHbWFE",
        targetMusclesPrimary: ["calves", "quads", "hamstrings", "core", "lower_back"],
        targetMusclesSecondary: ["shoulders", "glutes", "upper_back"],
        targetOrgans: ["digestive", "spine_chakra", "lungs_respiratory", "brain_nervous"],
        targetChakras: ["mooladhara", "manipura", "anahata"],
        contraindicationsEn: [
          "Keep heels grounded during Tadasana if experiencing vertigo or orthostatic hypotension.",
          "In Trikonasana, keep a micro-bend in the front knee and gaze forward or downward if cervical strain occurs.",
        ],
        contraindicationsHi: [
          "चक्कर आने या निम्न रक्तचाप में ताड़ासन के दौरान एड़ियाँ ज़मीन पर ही टिकाए रखें।",
          "त्रिकोणासन में आगे के घुटने को अत्यधिक पीछे लॉक न करें और गर्दन दर्द होने पर ऊपर देखने के बजाय सामने देखें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["surya-and-chandra-namaskara-flows"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Stand with feet hip-width apart for Tadasana: interlace fingers overhead, turn palms skyward, inhale while rising evenly onto the balls of the feet, and lengthen the entire spinal column. With feet wider than shoulders, sway laterally in one flat coronal plane for Tiryak Tadasana, then wrap arms smoothly around the waist with pelvis steady for Kati Chakrasana. Finally, step three feet wide, turn the lead foot out 90 degrees, and hinge laterally over the front leg into Trikonasana without collapsing the lower ribcage.",
          cues: [
            "Imagine sliding between two panes of glass in Tiryak Tadasana and Trikonasana—never collapse the chest forward.",
            "Fix your gaze (Drishti) on one stationary point ahead during Tadasana heel raises.",
          ],
          breathing:
            "Inhale when lengthening upward to center; exhale steadily as you bend laterally in Tiryak Tadasana/Trikonasana or twist to look over the back shoulder in Kati Chakrasana.",
          roundsCounterpose:
            "Perform 6–8 dynamic rounds each of Tadasana, Tiryak Tadasana, and Kati Chakrasana, followed by 5 slow breaths per side in static Trikonasana; rest briefly in neutral Samasthiti.",
          awareness:
            "Feel earthen stability rooting through the soles (Mooladhara) while lateral intercostal spaces open cleanly around Manipura and Anahata.",
          benefitsContra:
            "Relieves spinal compression, stimulates intestinal peristalsis (classic Shankhaprakshalana movement trio), and builds neuromuscular balance. Modify stance width with acute sciatica.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "ताड़ासन में उंगलियाँ गूँथकर हथेलियाँ आकाश की ओर पलटें और पंजों के बल उठते हुए पूरे शरीर को ऊपर तानें। पैरों में कंधों से अधिक अंतर रखकर तिर्यक ताड़ासन में पार्श्व झुकाव करें और कटि चक्रासन में कमर से पीछे मुड़ें। अंत में तीन फुट का अंतर रखकर अग्र पंजा 90 डिग्री बाहर मोड़ें और छाती को समतल रखते हुए त्रिकोणासन में स्थिर हों।",
          cues: [
            "तिर्यक ताड़ासन व त्रिकोणासन में धड़ आगे न झुके—दोनों कंधे एक ही समतल रेखा में रहें।",
            "ताड़ासन में सामने एक स्थिर बिंदु पर दृष्टि टिकाने से संतुलन अडिग रहता है।",
          ],
          breathing:
            "ऊपर खिंचाव और मध्य में आते समय पूरक करें; बगल में झुकते या पीछे मुड़ते समय रेचक करें।",
          roundsCounterpose:
            "ताड़ासन, तिर्यक ताड़ासन व कटि चक्रासन के 6–8 चक्र करें और त्रिकोणासन में दोनों ओर 5–5 शांत श्वास रुकें।",
          awareness:
            "पंजों में मूलाधार की स्थिरता और पसलियों व कमर के पार्श्व विस्तार में मणिपूर-अनाहत की जागृति अनुभव करें।",
          benefitsContra:
            "रीढ़ के कशेरुकों का दबाव हटाता है, आँतों की गतिशीलता बढ़ाता है और शारीरिक संतुलन निखारता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S2_STEP5_NAMASKARAS,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_BEGINNER,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S2_STEP4_STANDING_ASANAS,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 8,
        slug: "surya-and-chandra-namaskara-flows",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Dynamic Pranic Flow",
        practiceGroup: "Surya & Chandra Namaskara",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 25,
        sanskritOrAltName: "सूर्य नमस्कार एवं चंद्र नमस्कार • 12-Step Solar & 14-Step Lunar Flows",
        titleEn: "Surya Namaskara & Chandra Namaskara (12-Step Solar & 14-Step Lunar Flows)",
        titleHi: "सूर्य नमस्कार एवं चंद्र नमस्कार (12-चरणीय सौर एवं 14-चरणीय चंद्र प्रवाह)",
        subtitleEn:
          "Harmonize Pingala vitality and Ida receptivity through the classical 12-posture Surya Namaskara and 14-posture Chandra Namaskara with Ardha Chandrasana.",
        subtitleHi:
          "पिंगला ऊर्जा के जागरण हेतु 12-पद सूर्य नमस्कार और इड़ा शीतलता हेतु अर्ध चंद्रासन युक्त 14-पद चंद्र नमस्कार का श्वास-समन्वित अभ्यास।",
        youtubeVideoId: "G53X3goOuOg",
        targetMusclesPrimary: ["shoulders", "core", "hamstrings", "hip_flexors", "upper_back"],
        targetMusclesSecondary: ["chest", "arms", "quads", "calves", "lower_back"],
        targetOrgans: ["heart_circulation", "lungs_respiratory", "adrenal_endocrine", "spine_chakra"],
        targetChakras: ["anahata", "vishuddhi", "manipura", "swadhisthana", "ajna", "pingala_nadi", "ida_nadi"],
        contraindicationsEn: [
          "Avoid rapid solar rounds with uncontrolled hypertension, cardiac arrhythmia, hernia, or acute fever.",
          "Bend knees generously in Padahastasana and step gently into Ashwa Sanchalanasana if lumbar discs are sensitive.",
        ],
        contraindicationsHi: [
          "अनियंत्रित उच्च रक्तचाप, हृदय रोग, हर्निया या ज्वर की स्थिति में तीव्र सूर्य नमस्कार न करें।",
          "कमर दर्द होने पर पादहस्तासन में घुटने हल्के मोड़कर रखें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["standing-asanas-tadasana-tiryak-kati-chakrasana-trikonasana"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Flow seamlessly through the 12 classical postures of Surya Namaskara: Pranamasana → Hasta Utthanasana → Padahastasana → Ashwa Sanchalanasana (right leg back, then left on the second half-round to complete one full cycle of 24 movements) → Parvatasana → Ashtanga Namaskara (knees, chest, and chin touching earth while hips stay lightly elevated) → Bhujangasana → Parvatasana → Ashwa Sanchalanasana → Padahastasana → Hasta Utthanasana → Pranamasana. For the 14-step Chandra Namaskara, insert Ardha Chandrasana (crescent chest-opening arch from the kneeling lunge) after both Ashwa Sanchalanasana positions at an unhurried, cooling evening tempo.",
          cues: [
            "One complete round consists of two 12-step halves—leading first with the right leg, then with the left.",
            "In Ashtanga Namaskara, keep elbows tucked close to the ribs rather than splayed outward.",
          ],
          breathing:
            "Synchronize every transition: exhale in Pranamasana, inhale in Hasta Utthanasana, exhale in Padahastasana, inhale in Ashwa Sanchalanasana, exhale in Parvatasana, suspend breath naturally (gentle Bahir suspension) in Ashtanga Namaskara, inhale into Bhujangasana, and mirror on return. In Chandra Namaskara, inhale into Ardha Chandrasana.",
          roundsCounterpose:
            "Practice 3 to 6 complete rounds of Surya Namaskara at sunrise for metabolic vigor, or 3 slow rounds of Chandra Namaskara in the evening, always resting 3–5 minutes afterward in Shavasana until heart rate normalizes.",
          awareness:
            "Rotate chakra awareness sequentially at each posture (Anahata → Vishuddhi → Swadhisthana → Ajna → Vishuddhi → Manipura → Swadhisthana), balancing Pingala solar drive with Ida lunar calm.",
          benefitsContra:
            "Integrates cardiovascular conditioning, endocrine regulation, and full-body joint mobility in one seamless sadhana. Pace slowly or omit if hypertensive.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "12 शास्त्रीय स्थितियों में प्रवाहित हों: प्रणामासन → हस्तोत्तानासन → पादहस्तासन → अश्व संचालनासन → पर्वतासन → अष्टांग नमस्कार (घुटने, वक्ष व ठोड़ी मैट पर, कूल्हे हल्के ऊपर) → भुजंगासन → पर्वतासन → अश्व संचालनासन → पादहस्तासन → हस्तोत्तानासन → प्रणामासन। दाएँ और बाएँ दोनों पैरों के अर्ध-चक्र मिलकर एक पूर्ण चक्र (24 पद) बनाते हैं। 14-पदीय चंद्र नमस्कार में दोनों अश्व संचालनासन के पश्चात अर्ध चंद्रासन जोड़ते हुए शांत, शीतल लय में अभ्यास करें।",
          cues: [
            "अष्टांग नमस्कार में कोहनियाँ पसलियों के पास सटाकर रखें।",
            "प्रातःकाल सूर्य नमस्कार (पिंगला जागरण) और सायंकाल धीमा चंद्र नमस्कार (इड़ा संतुलन) उत्तम है।",
          ],
          breathing:
            "पीछे झुकने व छाती खुलने की स्थितियों में पूरक, आगे झुकने व पर्वतासन में रेचक तथा अष्टांग नमस्कार में सहज बहिर्ठहराव रखें।",
          roundsCounterpose:
            "3 से 6 पूर्ण चक्र अपनी क्षमतानुसार करें और अंत में हृदय व श्वास गति सामान्य होने तक शवासन में अनिवार्य विश्राम लें।",
          awareness:
            "प्रत्येक आसन के साथ अनाहत, विशुद्धि, स्वाधिष्ठान, आज्ञा और मणिपूर चक्रों के क्रमिक जागरण पर सजगता टिकाएँ।",
          benefitsContra:
            "संपूर्ण पेशी-कंकाल, अंतःस्रावी एवं श्वसन तंत्र को एक साथ ऊर्जावान और संतुलित करता है। उच्च रक्तचाप व हृदय रोग में तीव्र गति वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S2_STEP6_MEDITATION_SEATS,
        pathId: FITNESS_PATH_IDS.YOGA_MUDRA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S2_STEP2_PM3_SHAKTI_BANDHA,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "meditation-asanas-and-hasta-mudras",
        discipline: "YOGA",
        yogaSubModule: "MUDRA",
        style: "Classical Hatha",
        category: "Meditation Posture & Mudra",
        practiceGroup: "Meditation Asanas & Hasta Mudras",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 18,
        sanskritOrAltName: "ध्यान आसन एवं हस्त मुद्राएँ • Sukhasana, Siddhasana/Siddha Yoni, Padmasana with Chin & Jnana Mudra",
        titleEn: "Meditation Asanas & Hasta Mudras (Sukhasana, Siddhasana & Padmasana)",
        titleHi: "ध्यान आसन एवं हस्त मुद्राएँ (सुखासन, सिद्धासन/सिद्ध योनि एवं पद्मासन — चिन् व ज्ञान मुद्रा)",
        subtitleEn:
          "Build a tripod-locked, effortless meditation base and seal peripheral prana circuits through Chin, Jnana, Chinmaya, Adi, and Bhairava Hasta Mudras.",
        subtitleHi:
          "प्राणायाम व ध्यान के लिए मेरुदंड को बिना प्रयास सीधा रखने वाले ध्यान आसन तथा चिन्, ज्ञान व भैरव हस्त मुद्राओं से प्राण परिपथ स्थापित करें।",
        youtubeVideoId: "QclFBkwNG_k",
        targetMusclesPrimary: ["hip_flexors", "lower_back"],
        targetMusclesSecondary: ["core", "upper_back", "glutes"],
        targetOrgans: ["brain_nervous", "spine_chakra", "lungs_respiratory"],
        targetChakras: ["mooladhara", "ajna", "sushumna_nadi"],
        contraindicationsEn: [
          "Never wrench the ankle into Padmasana by twisting the knee joint; rotation must originate 100% from external hip openness.",
          "Elevate sit-bones on a firm folded blanket in Sukhasana or Ardha Padmasana if knees float higher than hips or sciatica is present.",
        ],
        contraindicationsHi: [
          "पद्मासन में पैर चढ़ाने के लिए घुटने के जोड़ पर कभी ज़बरदस्ती मरोड़ न डालें; घुमाव केवल कूल्हे की संधि से होना चाहिए।",
          "घुटने कूल्हों से ऊपर उठ रहे हों या साइटिका हो तो कुशन पर सुखासन या वज्रासन में बैठें।",
        ],
        counterposeSlug: "prarambhik-sthiti-pawanmuktasana-part-1-joint-awakening",
        complementarySlugs: ["nadi-shodhana-pranayama-techniques-1-and-2"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Progress gradually from cushioned Sukhasana or Ardha Padmasana to Siddhasana / Siddha Yoni Asana (placing the bottom heel softly against the perineal Mooladhara trigger point and resting the upper ankle directly above without bone-on-bone discomfort so both knees ground onto the mat in a wide tripod) and classical Padmasana (each foot nestled high in the opposite hip crease). Rest the wrists over the knees in Chin Mudra (palms up, index tip touching thumb base/tip) or Jnana Mudra (palms down for grounding), or cradle hands in the lap in Bhairava/Dhyana Mudra.",
          cues: [
            "Sit on the front third of a firm folded blanket if your lumbar spine rounds backward.",
            "Keep elbows softly relaxed so shoulders neither hunch nor pull the ribcage tense.",
          ],
          breathing:
            "Observe how Chin/Jnana Mudra subtly directs breath into the lower pulmonary lobes, while Chinmaya and Adi Mudras illuminate mid-thoracic and upper clavicular awareness.",
          roundsCounterpose:
            "Begin with 5–10 minutes of immobile stillness and build gradually toward 20–30 minutes; alternate leg crossings between sessions and release knees gently with Janu Naman afterward.",
          awareness:
            "Sense the stable equilateral triangle formed by the two knees and perineum (Mooladhara), allowing Sushumna Nadi to rise weightlessly to Ajna.",
          benefitsContra:
            "Creates neuro-postural steadiness ('Sthiram Sukham Asanam') and prevents pranic dissipation through the hands during Pranayama and Dhyana. Avoid Padmasana with knee meniscus injury.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "कुशन पर सुखासन या अर्ध पद्मासन से क्रमिक रूप से सिद्धासन/सिद्ध योनि आसन (निचली एड़ी को मूलाधार बिंदु से सटाकर दूसरी एड़ी उसके ऊपर और दोनों घुटने मैट पर स्थिर) तथा पद्मासन का अभ्यास करें। घुटनों पर हाथों को चिन् मुद्रा (हथेली ऊपर) या ज्ञान मुद्रा (हथेली नीचे, तर्जनी व अंगूठे का संयोग) अथवा गोद में भैरव/ध्यान मुद्रा में रखें।",
          cues: [
            "यदि कमर पीछे झुक रही हो तो नितंबों के नीचे दृढ़ मुड़ा हुआ कंबल रखें ताकि घुटने कूल्हों से नीचे टिकें।",
            "प्रतिदिन पैरों के क्रॉस (दायाँ/बायाँ ऊपर) को बदलकर संतुलित अभ्यास करें।",
          ],
          breathing:
            "चिन् और ज्ञान मुद्रा के साथ धीमी, शांत और गहरी नासिका श्वास का प्रवाह स्वतः निचले फेफड़ों में स्थिर होता है।",
          roundsCounterpose:
            "5–10 मिनट से आरंभ कर धीरे-धीरे 20–30 मिनट की निश्चल बैठक विकसित करें; उठने से पूर्व पैरों को फैलाकर गुल्फ व जानु संचालन करें।",
          awareness:
            "दोनों घुटनों व मूलाधार के स्थिर त्रिकोण से सुषुम्ना अक्ष के सहज ऊर्ध्व संरेखण और आज्ञा चक्र की शांत एकाग्रता का अनुभव करें।",
          benefitsContra:
            "'स्थिरं सुखमासनम्' की प्राप्ति कराता है और हस्त मुद्राओं द्वारा प्राण के बाह्य क्षरण को रोकता है। घुटने की चोट में पद्मासन वर्जित।",
        }),
      },

      // ======================================================================
      // STAGE 3: PRANIC PURIFICATION, TRANQUILIZING BREATH & PRATYAHARA (5 Steps)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.S3_STEP1_NADI_SHODHANA_1_2,
        pathId: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP4_YOGIC_BREATH,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 2,
        slug: "nadi-shodhana-pranayama-techniques-1-and-2",
        discipline: "YOGA",
        yogaSubModule: "PRANAYAMA",
        style: "Pranayama",
        category: "Breathwork",
        practiceGroup: "Pranayama (Tranquilizing & Balancing)",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 15,
        sanskritOrAltName: "नाड़ी शोधन प्राणायाम (प्रविधि 1 व 2) • Nasagra Mudra Balancing, Zero Retention",
        titleEn: "Nadi Shodhana Pranayama — Techniques 1 & 2 (Zero Retention Balancing)",
        titleHi: "नाड़ी शोधन प्राणायाम — प्रविधि 1 एवं 2 (नासाग्र मुद्रा सहित कुंभक-रहित संतुलन)",
        subtitleEn:
          "Purify Ida and Pingala nadis through preparatory single-nostril awareness and classic 1:1 → 1:2 alternate-nostril breathing with zero breath retention.",
        subtitleHi:
          "कुंभक से पूर्व नासाग्र मुद्रा द्वारा इड़ा और पिंगला नाड़ियों को सम और निर्मल बनाने वाला शास्त्रीय प्रारंभिक नाड़ी शोधन।",
        youtubeVideoId: "qygsIJ-0x40",
        targetMusclesPrimary: ["core", "lower_back"],
        targetMusclesSecondary: ["hip_flexors", "upper_back"],
        targetOrgans: ["lungs_respiratory", "brain_nervous", "heart_circulation", "adrenal_endocrine"],
        targetChakras: ["ajna", "ida_nadi", "pingala_nadi", "sushumna_nadi"],
        contraindicationsEn: [
          "Do not practice if nasal passages are acutely congested by cold or sinusitis (clear gently with Jala Neti once acute infection subsides).",
          "Strictly zero breath retention (Kumbhaka) in Stage 3; lengthen exhalation smoothly without gasping.",
        ],
        contraindicationsHi: [
          "तीव्र सर्दी-जुकाम या बंद नाक होने पर बलपूर्वक अभ्यास न करें।",
          "चरण 3 में श्वास को बिल्कुल न रोकें (कुंभक पूर्णतः वर्जित); श्वास सर्वथा ध्वनिहीन और सहज रहे।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["full-yogic-breathing-integration", "kumbhaka-pranayama-nadi-shodhana-bhastrika-kapalbhati"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Sit tall in Siddhasana, Padmasana, or cushioned Sukhasana with the left hand in Chin/Jnana Mudra. Form Nasagra Mudra with the right hand (resting index and middle fingertips lightly at Bhrumadhya or folded into the palm as Vishnu Mudra, thumb controlling the right nostril, ring finger controlling the left). Technique 1 (Preparatory): breathe 5 calm cycles purely through the left nostril, then 5 cycles purely through the right. Technique 2 (Alternate Nostril): inhale left → exhale right → inhale right → exhale left as one complete round, applying feather-light pressure without pushing the nasal septum sideways.",
          cues: [
            "Always begin your first inhalation and conclude your final exhalation through the left (Ida) nostril.",
            "Keep the breath completely silent—if you hear friction, slow down and soften.",
          ],
          breathing:
            "Master an effortless 1:1 count first (e.g., 4:4 up to 6:6 seconds). Once completely comfortable over weeks of practice, gently transition to a tranquilizing 1:2 ratio (e.g., 4-second inhale, 8-second silky exhale) with zero Kumbhaka.",
          roundsCounterpose:
            "Practice 5 to 10 complete rounds every morning or before meditation, then lower the right hand and sit silently observing spontaneous dual-nostril flow for two minutes.",
          awareness:
            "Sense cool lunar prana ascending Ida Nadi on left inhalations and warm solar prana ascending Pingala Nadi on right inhalations, converging harmoniously at Ajna Chakra.",
          benefitsContra:
            "Balances cerebral hemisphere activity, elevates heart-rate variability (HRV), lowers anxiety, and prepares the nervous system for Stage 5 Kumbhaka. Never strain the breath ratio.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "स्थिर ध्यान आसन में बैठकर बायाँ हाथ चिन् या ज्ञान मुद्रा में रखें और दाएँ हाथ से नासाग्र मुद्रा बनाएँ (अंगूठे से दायाँ नथुना व अनामिका से बायाँ नथुना कोमलता से नियंत्रित करें)। प्रविधि 1 में 5 श्वास केवल बाएँ नथुने से और 5 श्वास केवल दाएँ नथुने से लें-छोड़ें। प्रविधि 2 में बाएँ से पूरक → दाएँ से रेचक → दाएँ से पूरक → बाएँ से रेचक कर एक पूर्ण चक्र संपन्न करें।",
          cues: [
            "प्रथम पूरक और अंतिम रेचक सदैव बाएँ (इड़ा) नथुने से ही करें।",
            "नाक की मध्य हड्डी को तिरछा न दबाएँ और श्वास को रेशम जैसी शांत व ध्वनिहीन रखें।",
          ],
          breathing:
            "आरंभ में 1:1 (जैसे 5 सेकंड पूरक : 5 सेकंड रेचक) का सम अनुपात सिद्ध करें; सहज होने पर बिना श्वास रोके 1:2 (4 सेकंड पूरक : 8 सेकंड रेचक) पर आएँ।",
          roundsCounterpose:
            "प्रतिदिन 5 से 10 पूर्ण चक्र करें और अभ्यास के बाद दोनों हाथ घुटनों पर रखकर दो मिनट शांत साक्षी भाव में बैठें।",
          awareness:
            "बाएँ श्वसन में शीतल इड़ा प्रवाह और दाएँ श्वसन में उष्ण पिंगला प्रवाह के आज्ञा चक्र पर संतुलित संगम का अनुभव करें।",
          benefitsContra:
            "मस्तिष्क के दोनों गोलार्धों को संतुलित कर मानसिक बेचैनी मिटाता है और चरण 5 के कुंभक अभ्यास हेतु नाड़ियों को शुद्ध करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S3_STEP2_SHEETALI_BHRAMARI,
        pathId: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S3_STEP1_NADI_SHODHANA_1_2,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 3,
        slug: "sheetali-sheetkari-and-bhramari-pranayama",
        discipline: "YOGA",
        yogaSubModule: "PRANAYAMA",
        style: "Pranayama",
        category: "Breathwork",
        practiceGroup: "Pranayama (Tranquilizing & Balancing)",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 16,
        sanskritOrAltName: "शीतली, शीतकारी एवं भ्रामरी प्राणायाम • Cooling & Acoustic Nervous System Pacification",
        titleEn: "Sheetali, Sheetkari & Bhramari Pranayama (Cooling & Acoustic Pacification)",
        titleHi: "शीतली, शीतकारी एवं भ्रामरी प्राणायाम (शीतलन एवं नाद-प्रशांतक श्वसन)",
        subtitleEn:
          "Cool excess pitta and sympathetic heat through rolled-tongue/dental inhalation, then bathe the cranium in soothing humming-bee vagal resonance.",
        subtitleHi:
          "शीतली व शीतकारी से शरीर की अतिरिक्त उष्णता शांत करें और भ्रामरी के मधुर गुंजन से मस्तिष्क व हृदय में गहरी प्रशांति जगाएँ।",
        youtubeVideoId: "Cv8FzSDDrK0",
        targetMusclesPrimary: ["core"],
        targetMusclesSecondary: ["lower_back", "neck_traps"],
        targetOrgans: ["brain_nervous", "lungs_respiratory", "heart_circulation", "adrenal_endocrine"],
        targetChakras: ["ajna", "vishuddhi", "anahata", "ida_nadi"],
        contraindicationsEn: [
          "Avoid Sheetali and Sheetkari in freezing winter weather, polluted dusty air, chronic low blood pressure, asthma, or acute tonsillitis.",
          "Practice Bhramari seated upright—never lying supine—and avoid plugging ears forcefully if an active ear infection exists.",
        ],
        contraindicationsHi: [
          "शीत ऋतु की ठंडी हवा, प्रदूषित वातावरण, निम्न रक्तचाप, दमा या टॉन्सिल की सूजन में शीतली व शीतकारी न करें।",
          "कान के संक्रमण में कान बंद कर भ्रामरी न करें और भ्रामरी सदैव सीधे बैठकर ही करें।",
        ],
        counterposeSlug: "meditation-asanas-and-hasta-mudras",
        complementarySlugs: ["hridaya-yoni-and-shanmukhi-pratyahara-mudras"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "In Sheetali, extend the tongue slightly and roll its lateral edges into a narrow tube; draw air smoothly across the moist tongue, close the mouth, and exhale quietly through both nostrils. If genetics prevent tongue-rolling, practice Sheetkari by lightly bringing upper and lower teeth together, parting the lips, and inhaling with a soft cooling 'see' stream before exhaling nasally. Conclude with Bhramari: gently press the ear tragus flaps closed with index fingers or thumbs, keep teeth slightly parted behind closed lips, inhale nasally, and exhale with a continuous, velvety humming-bee resonance inside the skull.",
          cues: [
            "Keep the jaw un-clenched (teeth slightly separated) during Bhramari so acoustic vibration resonates freely through the cranial sinuses.",
            "Do not strain the hum; let it remain melodious, medium-pitched, and effortless.",
          ],
          breathing:
            "Zero breath retention: slow 4–5 second evaporative oral inhalation in Sheetali/Sheetkari followed by smooth nasal exhalation; in Bhramari, nasal inhale followed by a long 8–10 second humming nasal exhale.",
          roundsCounterpose:
            "Practice 9 rounds of Sheetali or Sheetkari (especially after dynamic heat-building asanas or in warm weather) followed by 7 to 9 rounds of Bhramari, resting afterward in silent inner listening (Nada research).",
          awareness:
            "Feel cooling Ida prana refreshing Vishuddhi and lowering hypothalamic heat in Sheetali, then sense subtle sonic micro-vibrations massaging Ajna and the pineal-pituitary region in Bhramari.",
          benefitsContra:
            "Reduces hypertension, insomnia, pitta acidity, and mental agitation while stimulating nitric oxide release in paranasal sinuses. Omit cooling breaths in cold climates or hypotension.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "शीतली में जिह्वा को बाहर निकालकर नली के समान गोल मोड़ें, नमी युक्त शीतल वायु भीतर खींचें, मुँह बंद करें और दोनों नथुनों से शांत रेचक करें। यदि जीभ न मुड़े तो शीतकारी करें—दाँतों को हल्का मिलाकर होंठ खोलें और शीतल पूरक कर नाक से छोड़ें। इसके पश्चात भ्रामरी करें: तर्जनी या अंगूठे से कान के बाहरी पर्दे (ट्रैगस) को कोमलता से बंद करें, होंठ बंद रखते हुए दाँतों के बीच हल्का अंतर रखें और नाक से पूरक कर भँवरे जैसी मधुर गुंजन ध्वनि के साथ लंबा रेचक करें।",
          cues: [
            "भ्रामरी में जबड़े को भींचें नहीं; दाँत हल्के अलग रहने से कपाल में नाद का कंपन स्पष्ट गूँजता है।",
          ],
          breathing:
            "बिना कुंभक के शांत पूरक और लंबा, लयबद्ध रेचक करें।",
          roundsCounterpose:
            "शीतली/शीतकारी के 9 चक्र (गर्मी या सक्रिय आसन के बाद) और भ्रामरी के 7–9 चक्र करें; अंत में दो मिनट आंतरिक मौन नाद को सुनें।",
          awareness:
            "शीतली में विशुद्धि व इड़ा नाड़ी की शीतलता और भ्रामरी में आज्ञा चक्र के मध्य सूक्ष्म ध्वनि-स्पंदन पर ध्यान एकाग्र करें।",
          benefitsContra:
            "उच्च रक्तचाप, क्रोध, अनिद्रा, पित्त अम्लता और मानसिक तनाव में अत्यंत लाभकारी। ठंडे मौसम या निम्न रक्तचाप में शीतली वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S3_STEP3_UJJAYI_1,
        pathId: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP4_YOGIC_BREATH,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 4,
        slug: "ujjayi-pranayama-technique-1-psychic-breath",
        discipline: "YOGA",
        yogaSubModule: "PRANAYAMA",
        style: "Pranayama",
        category: "Breathwork",
        practiceGroup: "Pranayama (Tranquilizing & Balancing)",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 14,
        sanskritOrAltName: "उज्जायी प्राणायाम (प्रविधि 1) • The Psychic Throat Breath",
        titleEn: "Ujjayi Pranayama — Technique 1 (The Psychic Throat Breath)",
        titleHi: "उज्जायी प्राणायाम — प्रविधि 1 (मनोवैज्ञानिक कंठ श्वास)",
        subtitleEn:
          "Subtly narrow the glottis to transform breath into a soft sleeping-infant whisper that stimulates carotid baroreceptors and anchors meditative inwardness.",
        subtitleHi:
          "कंठ द्वार के सूक्ष्म संकुचन से सोते हुए शिशु के समान कोमल श्वसन ध्वनि उत्पन्न कर हृदय गति और चंचल मन को गहराई से शांत करें।",
        youtubeVideoId: "x_4e-yujMcA",
        targetMusclesPrimary: ["core"],
        targetMusclesSecondary: ["neck_traps", "chest"],
        targetOrgans: ["thyroid", "lungs_respiratory", "heart_circulation", "brain_nervous"],
        targetChakras: ["vishuddhi", "anahata", "sushumna_nadi"],
        contraindicationsEn: [
          "Keep glottal constriction feather-light—never rasp harshly or strain vocal cords.",
          "Individuals with severe hypotension or extreme introverted lethargy should practice shorter sessions without excessive slowing.",
        ],
        contraindicationsHi: [
          "गले में कठोर घर्षण या खराश पैदा न करें; ध्वनि केवल स्वयं को सुनाई देने योग्य अत्यंत सूक्ष्म हो।",
          "अत्यधिक निम्न रक्तचाप होने पर यदि भारीपन या चक्कर लगे तो सामान्य श्वास पर लौट आएँ।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["mana-and-kaya-mudras-shambhavi-khechari-prana"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Can be practiced in any steady meditation posture (or even in Shavasana for insomnia relief). Relax the tongue (or fold gently backward toward the soft palate in preliminary Khechari) and contract the glottis slightly at the throat pit as if whispering 'haaa' with the mouth closed. Draw air smoothly through both nostrils so the breath feels as though it enters and exits directly through the throat pit rather than the nostrils, producing a soft, continuous ocean/sleeping-baby whisper audible only to yourself.",
          cues: [
            "Facial muscles and nostrils remain completely passive—all gentle resistance sits softly at the glottis.",
            "Allow the abdomen to tone slightly inward while the thoracic cage expands smoothly.",
          ],
          breathing:
            "Maintain long, silky 6-to-8 second inhalations and 6-to-8 second exhalations with zero Kumbhaka in Technique 1.",
          roundsCounterpose:
            "Begin with 10 to 20 slow Ujjayi breaths (5–10 minutes), returning afterward to silent natural breathing.",
          awareness:
            "Center awareness at Vishuddhi Chakra in the throat pit, feeling the gentle back-pressure soothing carotid sinus receptors and drawing prana along Sushumna.",
          benefitsContra:
            "Tranquilizes the vagus nerve, lowers heart rate, relieves pre-sleep restlessness, and serves as the foundational psychic breath used inside advanced Mudras and Asana holds.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "किसी भी स्थिर ध्यान आसन (अथवा अनिद्रा में शवासन) में बैठें। होंठ बंद रखते हुए कंठ कूप (ग्लॉटिस) को अत्यंत कोमलता से इस प्रकार संकुचित करें कि दोनों नथुनों से श्वास लेते व छोड़ते समय गले में सोते हुए शिशु या शांत समुद्र जैसी धीमी, एकसमान फुसफुसाहट उत्पन्न हो जो केवल आपको सुनाई दे।",
          cues: [
            "नथुनों या चेहरे को सिकोड़ें नहीं; सूक्ष्म स्पर्श केवल कंठ के भीतरी भाग में अनुभव हो।",
            "ऐसा भाव रखें मानो श्वास सीधे कंठ कूप (विशुद्धि चक्र) से भीतर-बाहर प्रवाहित हो रही है।",
          ],
          breathing:
            "प्रविधि 1 में बिना श्वास रोके 6 से 8 सेकंड का दीर्घ पूरक और समान शांत रेचक करें।",
          roundsCounterpose:
            "10 से 20 धीमे चक्र (लगभग 5–10 मिनट) करें और अंत में सहज श्वास का निरीक्षण करें।",
          awareness:
            "विशुद्धि चक्र में कंठ की कोमल ध्वनि और सुषुम्ना पथ में उतरती गहरी मानसिक प्रशांति पर ध्यान टिकाएँ।",
          benefitsContra:
            "तंत्रिका तंत्र को शांत कर हृदय गति व रक्तचाप को संतुलित करता है तथा आगे की उच्च मुद्राओं का आधार बनता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S3_STEP4_TRATAKA_JALA_NETI,
        pathId: FITNESS_PATH_IDS.YOGA_MEDITATION,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S1_STEP2_EYE_YOGA,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "trataka-and-jala-neti-hygiene-guide",
        discipline: "YOGA",
        yogaSubModule: "MEDITATION",
        style: "Shatkarma & Dharana",
        category: "Cleansing & Concentration",
        practiceGroup: "Shatkarma Hygiene & Trataka",
        difficulty: "BEGINNER",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 18,
        sanskritOrAltName: "त्राटक एवं जल नेति स्वच्छता मार्गदर्शिका • Concentrated Gazing & Upper Airway Hygiene",
        titleEn: "Trataka & Jala Neti Hygiene Guide (Concentrated Gazing & Nasal Cleansing)",
        titleHi: "त्राटक एवं जल नेति स्वच्छता मार्गदर्शिका (एकाग्र ज्योति त्राटक एवं नासिका शुद्धि)",
        subtitleEn:
          "Bridge Hatha hygiene and Raja Yoga Dharana through unblinking candle-flame gazing (Bahiranga/Antaranga Trataka) and sterile isotonic Jala Neti safety principles.",
        subtitleHi:
          "बाह्य व अंतरंग ज्योति त्राटक द्वारा एकाग्रता (धारणा) जागृत करें तथा प्राणायाम हेतु सुरक्षित सम-लवणीय जल नेति के स्वच्छता नियम समझें।",
        youtubeVideoId: "ie6pUkUtR6Q",
        targetMusclesPrimary: ["neck_traps"],
        targetMusclesSecondary: ["lower_back", "upper_back"],
        targetOrgans: ["brain_nervous", "lungs_respiratory"],
        targetChakras: ["ajna", "ida_nadi", "pingala_nadi"],
        contraindicationsEn: [
          "Trataka: Do not practice candle gazing with epilepsy, active glaucoma, recent laser/cataract eye surgery, or acute migraine.",
          "Jala Neti: Use ONLY sterile/previously boiled lukewarm water mixed to physiological isotonic salinity (0.9% — 1 level tsp pure non-iodized salt per 500 ml); NEVER use plain tap water, and avoid during active ear infection or chronic epistaxis.",
        ],
        contraindicationsHi: [
          "त्राटक: मिर्गी (एपिलेप्सी), ग्लूकोमा, मोतियाबिंद/लेज़र सर्जरी के तुरंत बाद या तीव्र माइग्रेन में ज्योति त्राटक न करें।",
          "जल नेति: केवल उबालकर गुनगुना किया गया शुद्ध जल और सटीक सम-लवणीय नमक (500 मिली जल में 1 छोटा चम्मच शुद्ध सेंधा/आयोडीन-रहित नमक) ही प्रयुक्त करें; सादा नल का जल कभी प्रयोग न करें तथा अभ्यास के बाद नासिका को भली-भाँति सुखाएँ।",
        ],
        counterposeSlug: "yogic-eye-exercises-palming-and-drishti-prep",
        complementarySlugs: ["classical-shatkarma-reference-study-dhauti-nauli-basti"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Part A — Trataka: In a draft-free darkened room, place a candle flame directly at eye level an arm's length away. Sit erect in meditation posture, gaze effortlessly at the bright tip of the wick without blinking until mild watering or fatigue arises (30–60 seconds), then gently close the eyes and observe the luminous inner after-image steadfastly at Bhrumadhya (Antaranga Trataka) until it dissolves. Part B — Jala Neti Hygiene: Tilt head slightly forward and sideways over a basin while breathing gently through the open mouth, allowing sterile lukewarm isotonic saline (37°C, 0.9%) from a clean Neti pot to flow passively by gravity through the upper nostril and out the lower nostril, followed by thorough upright nasal drying.",
          cues: [
            "Never strain or force the eyes open once burning begins in Trataka; finish with warm Palming.",
            "After Jala Neti, dry nasal passages gently upright without pinching both nostrils hard simultaneously (prevents pushing moisture toward Eustachian tubes).",
          ],
          breathing:
            "During Trataka, let nasal breathing grow barely perceptible and still; during Jala Neti irrigation, breathe calmly through the gently open mouth only.",
          roundsCounterpose:
            "Practice 3 to 4 serene cycles of Bahiranga + Antaranga Trataka (10 minutes total) ending with Palming. Jala Neti is practiced in the morning on an empty stomach prior to Asana/Pranayama.",
          awareness:
            "Anchor one-pointed awareness (Ekagrata) on the inner luminous bindu at Ajna Chakra as mental chatter falls silent.",
          benefitsContra:
            "Clears sinus mucus to balance Ida and Pingala airflow, relieves insomnia, and bridges Pratyahara directly into Dharana. Strictly observe sterile boiled water and epilepsy/glaucoma precautions.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "भाग क — त्राटक: हवा-रहित शांत व मंद प्रकाश वाले कक्ष में मोमबत्ती की लौ को ठीक आँखों के समानांतर एक हाथ की दूरी पर रखें। सीधे बैठकर बिना पलक झपकाए बाती के चमकीले शीर्ष पर सहज दृष्टि टिकाएँ (30–60 सेकंड), फिर आँखें बंद कर भ्रूमध्य में उभरते आंतरिक प्रकाश-बिंदु (अंतरंग त्राटक) को तब तक निहारें जब तक वह विलीन न हो जाए। भाग ख — जल नेति स्वच्छता: उबालकर गुनगुने किए गए सम-लवणीय शुद्ध जल (500 मिली में ~4.5 ग्राम शुद्ध नमक) से स्वच्छ नेति पात्र द्वारा मुँह खुला रखकर गुरुत्वाकर्षण से एक नथुने से दूसरे नथुने में सहज प्रवाह करें तथा अंत में सीधे खड़े होकर नासिका मार्ग को कोमलता से सुखाएँ।",
          cues: [
            "त्राटक में आँखों पर ज़ोर न डालें और अंत में पामिंग अवश्य करें।",
            "जल नेति के बाद नाक सुखाते समय दोनों नथुनों को एक साथ कसकर बंद कर ज़ोर न लगाएँ ताकि कान की नलिकाओं पर दबाव न पड़े।",
          ],
          breathing:
            "त्राटक में श्वास स्वतः अत्यंत सूक्ष्म और शांत हो जाती है; जल नेति प्रवाह के समय केवल खुले मुँह से सामान्य श्वास लें।",
          roundsCounterpose:
            "बाह्य व अंतरंग त्राटक के 3–4 शांत चक्र करें और अंत में पामिंग से विश्राम दें।",
          awareness:
            "आज्ञा चक्र में आंतरिक ज्योति बिंदु पर एकनिष्ठ धारणा (एकाग्रता) स्थापित करें।",
          benefitsContra:
            "नासिका मार्ग को निर्मल कर इड़ा-पिंगला प्रवाह सुगम बनाता है और स्मरण शक्ति व एकाग्रता बढ़ाता है। मिर्गी व ग्लूकोमा में त्राटक तथा अशुद्ध जल से नेति पूर्णतः वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S3_STEP5_PRATYAHARA_MUDRAS,
        pathId: FITNESS_PATH_IDS.YOGA_MUDRA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S3_STEP2_SHEETALI_BHRAMARI,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 2,
        slug: "hridaya-yoni-and-shanmukhi-pratyahara-mudras",
        discipline: "YOGA",
        yogaSubModule: "MUDRA",
        style: "Pratyahara & Mudra",
        category: "Sensory Withdrawal",
        practiceGroup: "Meditation Asanas & Hasta Mudras",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 16,
        sanskritOrAltName: "हृदय मुद्रा, योनि मुद्रा एवं षण्मुखी मुद्रा • Closing the Sensory Gates for Pratyahara",
        titleEn: "Hridaya, Yoni & Shanmukhi Mudras (Closing the Sensory Gates for Pratyahara)",
        titleHi: "हृदय, योनि एवं षण्मुखी मुद्रा (प्रत्याहार एवं अंतर्मुखी शांति साधना)",
        subtitleEn:
          "Soothe cardiac prana via Hridaya Mudra and gently seal the cranial sensory gates in Shanmukhi/Yoni Mudra to turn awareness effortlessly inward.",
        subtitleHi:
          "हृदय मुद्रा से अनाहत प्राण को पोषण दें और षण्मुखी/योनि मुद्रा द्वारा बाह्य इंद्रिय द्वारों को शांत कर गहरे प्रत्याहार में प्रवेश करें।",
        youtubeVideoId: "cGo6bbiB-q0",
        targetMusclesPrimary: ["shoulders", "upper_back"],
        targetMusclesSecondary: ["arms", "lower_back"],
        targetOrgans: ["heart_circulation", "brain_nervous", "adrenal_endocrine"],
        targetChakras: ["anahata", "ajna", "sushumna_nadi"],
        contraindicationsEn: [
          "Never press directly onto the eyeballs in Shanmukhi/Yoni Mudra; rest fingertips with feather-light touch beside the inner corners of closed lids.",
          "Skip Shanmukhi Mudra if suffering from severe claustrophobia or deep clinical depression requiring outward grounding.",
        ],
        contraindicationsHi: [
          "षण्मुखी मुद्रा में आँखों की पुतलियों को कभी न दबाएँ; उंगलियाँ पलकों के कोने पर केवल पंख-सा हल्का स्पर्श करें।",
          "तीव्र अवसाद या बंद होने की घबराहट (क्लॉस्ट्रोफोबिया) में आँख-कान बंद करने के बजाय खुली हृदय मुद्रा का अभ्यास करें।",
        ],
        counterposeSlug: "meditation-asanas-and-hasta-mudras",
        complementarySlugs: ["mana-and-kaya-mudras-shambhavi-khechari-prana"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Begin with 3 minutes of Hridaya Mudra (Heart Gesture): curl the index finger to the base of the thumb while joining the tips of the thumb, middle, and ring fingers together (pinky extended), resting backs of hands over knees. Next transition to Shanmukhi / Yoni Mudra: raise elbows comfortably to shoulder height, close the ear tragus gently with thumbs, rest index fingers lightly over closed upper eyelids without pressure, place middle fingers softly beside the nostrils, ring fingers above the upper lip, and little fingers below the lower lip—symbolically sealing the facial sensory gates.",
          cues: [
            "Lower the hands to the knees whenever shoulder fatigue arises, maintaining the inward sensory stillness.",
            "In Stage 3, keep the nostrils open during breathing (do not hold Kumbhaka yet).",
          ],
          breathing:
            "Pair Shanmukhi Mudra with 5 slow Ujjayi or soft Bhramari exhalations, letting each exhale draw scattered sensory attention inward.",
          roundsCounterpose:
            "Practice Hridaya Mudra for 3–5 minutes and Shanmukhi Mudra for 5–7 calm breaths (2–3 sets), concluding with palms resting softly in Dhyana Mudra.",
          awareness:
            "Listen to subtle internal Nada (inner stillness) inside the dark cranial space around Ajna while feeling emotional warmth anchored in Anahata.",
          benefitsContra:
            "Redirects outward-leaking sensory prana inward (Pratyahara), eases emotional heart tension, and prepares consciousness for Stage 5 Mana Mudras.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "प्रथम 3 मिनट हृदय मुद्रा करें: तर्जनी को अंगूठे के मूल में मोड़ें और अंगूठे, मध्यमा व अनामिका के पोरों को मिलाएँ (कनिष्ठा सीधी)। तत्पश्चात षण्मुखी/योनि मुद्रा के लिए कोहनियाँ कंधों की सीध में उठाएँ—अंगूठों से कान के बाहरी पर्दे बंद करें, तर्जनी बंद पलकों पर बिना दबाव हल्के रखें, मध्यमा नासिका के पार्श्व में, अनामिका ऊपरी होंठ के ऊपर और कनिष्ठा निचले होंठ के नीचे रखें।",
          cues: [
            "कंधे थकने पर हाथों को गोद में उतारकर भी उसी अंतर्मुखी मौन में बने रहें।",
            "चरण 3 में श्वास को रोकें नहीं; नथुनों को सहज श्वसन हेतु मुक्त रखें।",
          ],
          breathing:
            "षण्मुखी मुद्रा में 5 से 7 धीमी उज्जायी या कोमल भ्रामरी श्वासें लें और छोड़ें।",
          roundsCounterpose:
            "हृदय मुद्रा 3–5 मिनट और षण्मुखी मुद्रा के 5–7 श्वासों के 2 सेट करें; अंत में ध्यान मुद्रा में शांत बैठें।",
          awareness:
            "अनाहत हृदय केंद्र की कोमलता और आज्ञा चक्र के भीतर बाह्य कोलाहल से मुक्त आंतरिक मौन (प्रत्याहार) का अनुभव करें।",
          benefitsContra:
            "इंद्रियों के बहिर्मुखी बिखराव को समेटकर मन को तुरंत अंतर्मुखी और शांत करता है। नेत्र गोलकों पर दबाव कभी न डालें।",
        }),
      },

      // ======================================================================
      // STAGE 4: INTERMEDIATE SPINAL LEVERS, TWISTS, INVERSIONS & BALANCES (6 Steps)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.S4_STEP1_PADMASANA_LEVERS,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S2_STEP3_VAJRASANA_GROUP,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "padmasana-forward-backward-spinal-levers",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Spinal Extension & Flexion",
        practiceGroup: "Padmasana & Backward/Forward/Twist Levers",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 26,
        sanskritOrAltName: "भुजंगासन, शलभासन, धनुरासन, मत्स्यासन एवं पश्चिमोत्तानासन • Balanced Backbend & Forward Levers",
        titleEn: "Padmasana & Forward/Backward Levers (Bhujangasana, Dhanurasana, Matsyasana & Paschimottanasana)",
        titleHi: "पद्मासन एवं अग्र-पश्च मेरु लीवर (भुजंगासन, शलभासन, धनुरासन, मत्स्यासन एवं पश्चिमोत्तानासन)",
        subtitleEn:
          "Pair prone adrenal-stimulating backbends and thoracic Matsyasana chest expansion with deep parasympathetic posterior lengthening in Paschimottanasana.",
        subtitleHi:
          "भुजंगासन, शलभासन, धनुरासन व मत्स्यासन के मेरु विस्तार को योगमुद्रासन व पश्चिमोत्तानासन के पश्च-खिंचाव के साथ संतुलित करें।",
        youtubeVideoId: "lCrVGXareqY",
        targetMusclesPrimary: ["lower_back", "upper_back", "hamstrings", "chest", "glutes"],
        targetMusclesSecondary: ["core", "shoulders", "hip_flexors", "neck_traps"],
        targetOrgans: ["digestive", "adrenal_endocrine", "thyroid", "spine_chakra", "lungs_respiratory"],
        targetChakras: ["manipura", "anahata", "vishuddhi", "swadhisthana", "sushumna_nadi"],
        contraindicationsEn: [
          "Avoid deep Paschimottanasana forward rounding with acute lumbar disc herniation or sciatica; hinge forward with knees softly bent and spine flat.",
          "Skip Dhanurasana and deep Bhujangasana with abdominal hernia, peptic ulcer, severe hypertension, or pregnancy.",
        ],
        contraindicationsHi: [
          "स्लिप डिस्क या तीव्र साइटिका में पश्चिमोत्तानासन में पीठ गोल कर आगे न झुकें।",
          "हर्निया, पेट के अल्सर, गर्भावस्था या अनियंत्रित उच्च रक्तचाप में धनुरासन व गहरे भुजंगासन न करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["advanced-spinal-and-hip-mastery-chakrasana-hanumanasana"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Follow the classical biomechanical pairing rule: awaken spinal erectors prone in Bhujangasana (navel rooted, shoulders rolled down away from ears, lifting chest primarily via upper/mid-back strength), Shalabhasana (lifting straight legs from pelvic/gluteal leverage with chin resting forward), and Dhanurasana (clasping ankles to bow the anterior chain evenly). Include supine Matsyasana (supporting thoracic arch on forearms so the chest domes skyward and crown kisses the mat lightly—the essential counterpose to Sarvangasana). Counter-balance with Yogamudrasana or Paschimottanasana, hinging from the hip sockets over extended legs with spine long rather than yanking the toes.",
          cues: [
            "In Bhujangasana, keep elbows bent softly hug-in toward ribs and pubic bone anchored.",
            "In Paschimottanasana, lead with the lower abdomen toward the thighs first, letting the head rest last.",
          ],
          breathing:
            "Inhale smoothly while rising into Bhujangasana, Dhanurasana, or expanding the chest in Matsyasana; exhale slowly while folding forward from the pelvis into Paschimottanasana, maintaining calm Ujjayi breaths during static holds.",
          roundsCounterpose:
            "Practice 3 dynamic rounds + 1 static 5-breath hold in Bhujangasana/Shalabhasana/Dhanurasana, followed by 8–10 slow breaths in Paschimottanasana and supine Matsyasana, ending in Shavasana.",
          awareness:
            "Focus on Manipura and adrenal vitality in prone backbends, Anahata/Vishuddhi expansion in Matsyasana, and soothing Sushumna lengthening in Paschimottanasana.",
          benefitsContra:
            "Massages abdominal viscera, tones spinal nerves along every segment, and establishes Matsyasana as the dedicated cervical counterpose for shoulderstand.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "शास्त्रीय संतुलन नियम के अनुसार पहले पेट के बल लेटकर भुजंगासन (नाभि टिकाकर कंधे कानों से दूर रखते हुए पीठ की शक्ति से वक्ष उठाना), शलभासन और धनुरासन का अभ्यास करें। पीठ के बल लेटकर अग्रबाहुओं के सहारे वक्ष को ऊपर उठाते हुए मत्स्यासन (सर्वांगासन का मुख्य प्रति-आसन) सीखें। अंत में कूल्हों के जोड़ से रीढ़ को लंबा रखते हुए पश्चिमोत्तानासन या योगमुद्रासन द्वारा पश्च भाग को संतुलित विस्तार दें।",
          cues: [
            "भुजंगासन में कोहनियाँ पसलियों से सटी रहें और कमर पर झटका न पड़े।",
            "पश्चिमोत्तानासन में सिर को घुटनों पर खींचने के बजाय पहले उदर को जंघाओं के समीप लाएँ।",
          ],
          breathing:
            "पीछे मुड़ने वाले आसनों में उठते समय पूरक और पश्चिमोत्तानासन में आगे झुकते समय लंबा रेचक करें; स्थिर अवस्था में शांत श्वास रखें।",
          roundsCounterpose:
            "भुजंगासन, शलभासन व धनुरासन की 3 आवृत्तियाँ तथा पश्चिमोत्तानासन व मत्स्यासन में 8–10 शांत श्वास रुकें; अंत में शवासन करें।",
          awareness:
            "धनुरासन/भुजंगासन में मणिपूर चक्र, मत्स्यासन में अनाहत-विशुद्धि और पश्चिमोत्तानासन में सुषुम्ना विस्तार पर सजग रहें।",
          benefitsContra:
            "अधिवृक्क, अग्न्याशय व थायरॉइड ग्रंथियों को संतुलित करता है तथा संपूर्ण मेरुदंड को युवा व लचीला बनाए रखता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S4_STEP2_SPINAL_TWISTS,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S4_STEP1_PADMASANA_LEVERS,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 2,
        slug: "spinal-twisting-group-meru-wakrasana-ardha-matsyendrasana",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Spinal Rotation",
        practiceGroup: "Padmasana & Backward/Forward/Twist Levers",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 20,
        sanskritOrAltName: "मेरु वक्रासन एवं अर्ध मत्स्येंद्रासन • Classical Seated Spinal Twists",
        titleEn: "Spinal Twisting Group (Meru Wakrasana & Ardha Matsyendrasana)",
        titleHi: "मेरु वक्रता समूह (मेरु वक्रासन एवं अर्ध मत्स्येंद्रासन)",
        subtitleEn:
          "Neutralize extension/flexion asymmetry, wring stagnant venous blood from hepatic-pancreatic organs, and awaken Manipura & Ajna alignment.",
        subtitleHi:
          "अग्र-पश्च झुकाव के पश्चात मेरुदंड के कशेरुकों को अक्षीय घूर्णन देकर यकृत-अग्न्याशय को पोषित करें और सुषुम्ना पथ को संतुलित करें।",
        youtubeVideoId: "_EKGS7feYUc",
        targetMusclesPrimary: ["core", "lower_back", "upper_back", "glutes"],
        targetMusclesSecondary: ["shoulders", "hip_flexors", "neck_traps"],
        targetOrgans: ["digestive", "adrenal_endocrine", "spine_chakra"],
        targetChakras: ["manipura", "ajna", "sushumna_nadi"],
        contraindicationsEn: [
          "Always lengthen the spine vertically BEFORE rotating—never twist a slouched lumbar spine.",
          "Avoid deep Ardha Matsyendrasana during pregnancy, acute intervertebral disc prolapse, peptic ulcer, or abdominal hernia (use gentle open Meru Wakrasana only if cleared).",
        ],
        contraindicationsHi: [
          "घूमने से पहले रीढ़ को सीधा ऊपर लंबा करें—झुकी हुई कमर के साथ कभी मरोड़ न डालें।",
          "गर्भावस्था, हर्निया, स्लिप डिस्क या हाल की उदर सर्जरी में गहरा अर्ध मत्स्येंद्रासन वर्जित है।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["padmasana-forward-backward-spinal-levers"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Warm up axial rotation with Meru Wakrasana (one leg straight, opposite foot stepped across knee, keeping both sit-bones rooted). Progress to Ardha Matsyendrasana: tuck the bottom heel outside the opposite hip (never sitting directly on the heel in the half variation), step the top foot flat across the bottom knee, inhale to grow tall from the sacrum, and exhale to rotate toward the raised knee—hooking the opposite outer elbow gently against the knee while the back fingertips rest close behind the sacrum as a vertical plumb-line.",
          cues: [
            "Keep both sit-bones grounded evenly; if the raised-leg hip lifts, extend the bottom leg straight.",
            "Turn the head calmly last without forcing cervical hyper-rotation.",
          ],
          breathing:
            "Inhale to create axial height between vertebrae; exhale softly to deepen thoracic rotation by a millimeter at a time.",
          roundsCounterpose:
            "Hold for 6 to 10 steady breaths on the right side (compressing ascending colon first) then repeat equally on the left side, finishing with a neutral seated breath and brief Shavasana.",
          awareness:
            "Visualize a spiral of prana ascending from Manipura around the central Sushumna axis up to calm Drishti at Ajna.",
          benefitsContra:
            "Nourishes intervertebral discs, stimulates pancreatic and hepatic circulation, and releases deep paraspinal musculature after backbends and forward bends.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "पहले मेरु वक्रासन से रीढ़ को सौम्य घुमाव दें। तत्पश्चात अर्ध मत्स्येंद्रासन के लिए निचले पैर को मोड़कर एड़ी विपरीत नितंब के बाहर रखें, ऊपरी पंजे को निचले घुटने के पार सीधा टिकाएँ, श्वास भरते हुए रीढ़ को सीधा ऊपर खींचें और प्रश्वास करते हुए उठे हुए घुटने की ओर घूमकर विपरीत कोहनी से हल्का सहारा लें तथा पिछला हाथ रीढ़ के बिल्कुल समीप टिकाएँ।",
          cues: [
            "दोनों नितंब ज़मीन पर समान रूप से टिके रहें; यदि कूल्हा उठे तो नीचे वाला पैर सीधा रखें।",
            "पहले दाईं ओर और फिर बाईं ओर समान समय तक अभ्यास करें।",
          ],
          breathing:
            "प्रत्येक पूरक पर मेरुदंड को ऊपर लंबा करें और प्रत्येक रेचक पर वक्ष से घूर्णन को सहज गहरा होने दें।",
          roundsCounterpose:
            "दोनों ओर 6 से 10 शांत श्वास रुकें और अंत में मध्य में लौटकर शवासन में विश्राम लें।",
          awareness:
            "मणिपूर चक्र से सुषुम्ना अक्ष के चारों ओर उठती सर्पिल प्राण ऊर्जा और आज्ञा चक्र की स्थिरता पर ध्यान दें।",
          benefitsContra:
            "अग्न्याशय, यकृत और गुर्दों की मालिश करता है तथा आगे-पीछे झुकने वाले आसनों के बाद रीढ़ को पूर्ण संतुलन देता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S4_STEP3_VIPAREETA_KARANI,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S4_STEP1_PADMASANA_LEVERS,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 3,
        slug: "inversion-foundation-vipareeta-karani",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Inversions",
        practiceGroup: "Inverted Asanas",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 18,
        sanskritOrAltName: "भूमि पाद मस्तकासन एवं विपरीतकरणी आसन • Preparatory Semi-Inversion Foundation",
        titleEn: "Inversion Foundation: Bhumi Pada Mastakasana & Vipareeta Karani Asana",
        titleHi: "विपरीत आसन आधार: भूमि पाद मस्तकासन एवं विपरीतकरणी आसन",
        subtitleEn:
          "Acclimatize cranial baroreceptors, cervical musculature, and gravity-assisted venous return safely before entering full vertical Shoulder Stand.",
        subtitleHi:
          "पूर्ण सर्वांगासन से पूर्व मस्तिष्क के रक्तचाप संवेदकों, ग्रीवा स्थिरता और शिरापरक रक्त वापसी को सौम्य विपरीतकरणी से अनुकूलित करें।",
        youtubeVideoId: "_ynNWL8b4_c",
        targetMusclesPrimary: ["core", "shoulders", "arms", "neck_traps"],
        targetMusclesSecondary: ["forearms_wrists", "lower_back", "hamstrings"],
        targetOrgans: ["heart_circulation", "thyroid", "brain_nervous", "lungs_respiratory"],
        targetChakras: ["vishuddhi", "manipura", "ajna"],
        contraindicationsEn: [
          "Avoid active unsupported inversions with uncontrolled high blood pressure, glaucoma, detached retina, cervical spondylosis, or acute neck injury.",
          "Beginners or practitioners seeking gentle lymphatic rest may practice restorative Legs-Up-the-Wall Vipareeta Karani with pelvis on a low bolster.",
        ],
        contraindicationsHi: [
          "अनियंत्रित उच्च रक्तचाप, ग्लूकोमा, रेटिना विकार या सर्वाइकल स्पॉन्डिलाइटिस में सिर को हृदय से नीचे ले जाने वाले सक्रिय विपरीत आसन न करें।",
          "सौम्य विकल्प के रूप में दीवार के सहारे पैर ऊपर रखकर विश्रामात्मक विपरीतकरणी किया जा सकता है।",
        ],
        counterposeSlug: "padmasana-forward-backward-spinal-levers",
        complementarySlugs: ["elevated-pike-push-ups"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "First condition neck and forearm awareness in Bhumi Pada Mastakasana (Half Headstand prep on hands and crown with toes still grounded, bearing weight primarily in palms and shoulder girdle). Next lie supine for classical Vipareeta Karani Asana: press palms down to roll the pelvis off the mat, cradle the iliac crests/pelvic bowl firmly in upturned palms with elbows shoulder-width apart, keep the trunk angled at 45 degrees (unlike vertical Sarvangasana, leaving the throat pit uncompressed), and extend the legs vertically directly over the face/chest.",
          cues: [
            "Never turn your head left or right once weight rests on the upper shoulders.",
            "Keep the trunk at an unstrained 45-degree incline so the cervical spine stays spacious.",
          ],
          breathing:
            "Breathe slowly and rhythmically into the abdomen and lower ribs—zero breath-holding while inverted.",
          roundsCounterpose:
            "Hold Vipareeta Karani calmly for 1 to 3 minutes (or 5–8 minutes in wall-supported restorative form), roll down vertebra by vertebra using arms as brakes, and rest 60 seconds in Matsyasana or Shavasana before sitting up.",
          awareness:
            "Sense cooling venous return draining effortlessly from the lower limbs toward Manipura, Anahata, and Vishuddhi.",
          benefitsContra:
            "Relieves varicose congestion, rests cardiac preload, and builds the exact elbow-and-core tripod needed for Sarvangasana without heavy chin-lock compression.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "प्रथम भूमि पाद मस्तकासन में पंजों को ज़मीन पर टिकाए रखते हुए हथेलियों व कंधों के संतुलन से उल्टे रक्त संचार का सौम्य अनुकूलन करें। तत्पश्चात पीठ के बल लेटकर शास्त्रीय विपरीतकरणी आसन में कूल्हों को ऊपर उठाएँ, कोहनियाँ कंधों की चौड़ाई पर टिकाकर हथेलियों के प्याले में श्रोणि (कूल्हों) को सहारा दें, धड़ को 45 डिग्री कोण पर रखें (जिससे कंठ पर तीव्र दबाव न पड़े) और पैरों को सीधा आकाश की ओर रखें।",
          cues: [
            "उल्टी अवस्था में सिर को कभी दाएँ या बाएँ न घुमाएँ।",
            "उतरते समय घुटनों को माथे की ओर मोड़कर रीढ़ के एक-एक कशेरुक को धीरे से नीचे उतारें।",
          ],
          breathing:
            "विपरीतकरणी में कंठ मुक्त रहने के कारण शांत, गहरा उदरीय श्वसन निरंतर बनाए रखें।",
          roundsCounterpose:
            "1 से 3 मिनट स्थिर रहें और नीचे उतरने के तुरंत बाद सिर न उठाएँ—1 मिनट शवासन या मत्स्यासन में विश्राम करें।",
          awareness:
            "पैरों से लौटती शीतल प्राण-धारा के मणिपूर एवं विशुद्धि चक्र में एकत्रित होने पर सजगता रखें।",
          benefitsContra:
            "पैरों की थकान व वेरिकोज़ शिराओं को आराम देता है तथा सर्वांगासन के लिए सुरक्षित आधार तैयार करता है। उच्च रक्तचाप व नेत्र दबाव में वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S4_STEP4_SARVANGASANA_HALASANA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S4_STEP3_VIPAREETA_KARANI,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 4,
        slug: "sarvangasana-and-halasana-with-matsyasana-counterpose",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Inversions",
        practiceGroup: "Inverted Asanas",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 24,
        sanskritOrAltName: "सर्वांगासन एवं हलासन • Shoulder Stand & Plough with Mandatory Matsyasana Counterpose",
        titleEn: "Sarvangasana & Halasana (Shoulder Stand & Plough with Matsyasana Counterpose)",
        titleHi: "सर्वांगासन एवं हलासन (कंधरासन-हलासन एवं अनिवार्य मत्स्यासन प्रति-आसन)",
        subtitleEn:
          "The Queen of Asanas: stack shoulders-hips-ankles vertically with folded-blanket cervical protection, transition smoothly to Halasana, and seal with Matsyasana.",
        subtitleHi:
          "'आसनों की रानी' सर्वांगासन एवं हलासन से थायरॉइड-विशुद्धि केंद्र को पोषित करें—शीर्षासन की अनिवार्य पूर्व-शर्त।",
        youtubeVideoId: "eTJRUNLbgN8",
        targetMusclesPrimary: ["core", "shoulders", "upper_back", "arms"],
        targetMusclesSecondary: ["glutes", "hamstrings", "neck_traps"],
        targetOrgans: ["thyroid", "heart_circulation", "brain_nervous", "digestive", "spine_chakra"],
        targetChakras: ["vishuddhi", "anahata"],
        contraindicationsEn: [
          "Contraindicated in cervical spondylosis, disc herniation, uncontrolled hypertension, glaucoma, enlarged thyroid/goiter, or cardiac disease.",
          "Place a firm folded blanket beneath the shoulders (with back of skull resting 2–3 cm lower on the mat) to preserve natural cervical lordosis, and NEVER turn the head sideways.",
        ],
        contraindicationsHi: [
          "सर्वाइकल स्पॉन्डिलाइटिस, स्लिप डिस्क, उच्च रक्तचाप, ग्लूकोमा, बढ़े हुए थायरॉइड या हृदय रोग में सर्वांगासन व हलासन वर्जित हैं।",
          "गर्दन की सुरक्षा हेतु कंधों के नीचे मुड़ा हुआ दृढ़ कंबल रखें और आसन के दौरान सिर को कभी न घुमाएँ।",
        ],
        counterposeSlug: "padmasana-forward-backward-spinal-levers",
        complementarySlugs: ["salamba-sirshasana-classical-headstand"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Place a firm folded blanket under your shoulders and upper arms while allowing the back of your head to rest on the mat just off the blanket edge. From Vipareeta Karani, walk your palms higher toward the mid-thoracic ribs, draw elbows shoulder-width inward, and extend hips and legs into one vertical column in Salamba Sarvangasana so the sternum rises gently to meet the chin (spontaneous Jalandhara tone—never jamming the chin down). On an exhalation, hinge from the hip sockets to lower straight legs smoothly overhead until toes touch the floor (or a block/chair behind the head) in Halasana, keeping torso vertical.",
          cues: [
            "Weight rests across the muscular shoulder tops and upper arms—never on the C7 cervical spinous process.",
            "If toes do not reach the floor in Halasana, keep palms supporting the back and rest toes on a chair seat.",
          ],
          breathing:
            "Maintain slow, tranquil diaphragmatic breathing throughout Sarvangasana (8–15 breaths) and Halasana (5–8 breaths).",
          roundsCounterpose:
            "Roll down slowly using palms flat on the mat as brakes, then immediately practice Matsyasana (from Step 1 Spinal Levers) for half the duration of Sarvangasana to counter-extend the cervical spine, followed by Shavasana.",
          awareness:
            "Focus unwaveringly on Vishuddhi Chakra at the throat pit as rich arterial blood bathes the thyroid-parathyroid complex.",
          benefitsContra:
            "Harmonizes metabolic and neuro-endocrine balance, decompresses pelvic organs, and serves as the mandatory prerequisite mastery gate before Salamba Sirshasana.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "कंधों और ऊपरी भुजाओं के नीचे दृढ़ मुड़ा हुआ कंबल रखें ताकि सिर का पिछला भाग कंबल के किनारे से नीचे मैट पर टिके और ग्रीवा सुरक्षित रहे। विपरीतकरणी से हथेलियों को पीठ पर थोड़ा ऊपर चलाते हुए कंधों, कूल्हों और टखनों को एक सीधी लंबवत रेखा में लाएँ (सर्वांगासन), जहाँ छाती स्वयं उठकर ठोड़ी से हल्के स्पर्श में आए। तत्पश्चात प्रश्वास करते हुए कूल्हों से मोड़कर सीधे पैरों को सिर के पीछे फर्श (या कुर्सी/ब्लॉक) पर उतारकर हलासन में स्थिर हों।",
          cues: [
            "संपूर्ण भार कंधों के ऊपरी भाग व भुजाओं पर रहे, गर्दन की हड्डी पर बिल्कुल नहीं।",
            "पैर ज़मीन पर न टिकने तक पीठ से हाथों का सहारा न हटाएँ।",
          ],
          breathing:
            "सर्वांगासन (8–15 श्वास) एवं हलासन (5–8 श्वास) दोनों में धीमी, शांत डायाफ्रामिक श्वास बनाए रखें।",
          roundsCounterpose:
            "रीढ़ को धीरे-धीरे नीचे उतारने के तुरंत बाद सर्वांगासन की आधी अवधि तक मत्स्यासन (प्रति-आसन) तथा अंत में शवासन अनिवार्य रूप से करें।",
          awareness:
            "कंठ स्थित विशुद्धि चक्र और थायरॉइड-पैराथायरॉइड ग्रंथि में संतुलित रक्त व प्राण प्रवाह पर ध्यान एकाग्र करें।",
          benefitsContra:
            "चयापचय, अंतःस्रावी संतुलन व शिरापरक परिसंचरण को पुनर्जीवित करता है। सालम्ब शीर्षासन से पूर्व इस चरण की सिद्धि अनिवार्य है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S4_STEP5_SALAMBA_SIRSHASANA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S4_STEP4_SARVANGASANA_HALASANA,
        requiresMasteryOfPrerequisite: true,
        stepOrder: 5,
        slug: "salamba-sirshasana-classical-headstand",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Inversions",
        practiceGroup: "Inverted Asanas",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 25,
        sanskritOrAltName: "सालम्ब शीर्षासन • Supported Classical Headstand (King of Asanas)",
        titleEn: "Salamba Sirshasana (Supported Classical Headstand)",
        titleHi: "सालम्ब शीर्षासन ('आसनों का राजा' — शास्त्रीय समर्थित शीर्षासन)",
        subtitleEn:
          "Prerequisite-gated inversion mastery: float without kicking from an equilateral forearm tripod into effortless crown-light vertical stillness.",
        subtitleHi:
          "सर्वांगासन सिद्धि के पश्चात खुलने वाला सर्वोच्च विपरीत आसन: अग्रबाहु त्रिकोण पर 85% भार रखते हुए बिना झटके शांत ऊर्ध्व संतुलन।",
        youtubeVideoId: "SjbSQZkbM8c",
        targetMusclesPrimary: ["shoulders", "forearms_wrists", "core", "upper_back"],
        targetMusclesSecondary: ["arms", "glutes", "quads", "lower_back", "neck_traps"],
        targetOrgans: ["brain_nervous", "heart_circulation", "thyroid", "lungs_respiratory", "spine_chakra"],
        targetChakras: ["sahasrara", "ajna"],
        contraindicationsEn: [
          "Requires prior mastery of Sarvangasana & Halasana. Strictly contraindicated in hypertension, glaucoma, detached retina, cervical spondylosis/disc injury, heart disease, vertigo, or chronic migraine.",
          "Never kick up into Sirshasana; 85–90% of bodyweight must be pressed actively through the forearms and serratus shoulder girdle.",
        ],
        contraindicationsHi: [
          "इसके अभ्यास से पूर्व सर्वांगासन में पूर्ण निपुणता अनिवार्य है। उच्च रक्तचाप, ग्लूकोमा, रेटिना विकार, सर्वाइकल स्पॉन्डिलाइटिस, हृदय रोग या माइग्रेन में पूर्णतः वर्जित।",
          "कभी झटके या किक मारकर ऊपर न जाएँ; शरीर का 85–90% भार अग्रबाहुओं और कंधों पर सक्रिय रूप से टिका रहे।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["chest-to-wall-handstand-alignment", "freestanding-handstand-balance"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Kneel on a folded mat 15 centimeters from a clear wall if learning. Clasp opposite elbows to set exact shoulder-width distance, keep elbows anchored, extend forearms forward, and interlace fingers lightly (tucking the bottom pinky inward). Rest the exact flat crown (Bregma/Sahasrara—never the forehead or back of skull) lightly inside the palmar cradle. Lift knees as in Dolphin Pose, walk toes patiently toward your elbows until hips stack directly over shoulders, float both knees quietly to the chest in a compact egg-tuck, extend thighs skyward first, and finally straighten knees into one weightless vertical line.",
          cues: [
            "Press the entire ulna edge of both forearms downward continuously so shoulders stay elevated far from ears.",
            "Knit front lower ribs softly inward and reach inner heels tall to eliminate lumbar arching.",
          ],
          breathing:
            "Maintain silent, unhurried 5-second nasal inhalations and 5-second exhalations—exit calmly the moment breathing grows labored.",
          roundsCounterpose:
            "Begin with 30 to 60 seconds and build gradually up to 3–5 tranquil minutes. Exit in reverse through the tucked-knee phase without dropping the feet heavily, rest the forehead on stacked fists in Balasana/Shashankasana for 60 seconds, then lie in Shavasana (or stand briefly in Tadasana) to equalize blood pressure.",
          awareness:
            "Rest one-pointed witness awareness at Sahasrara (crown) and Ajna Chakra as cerebral circulation and pranic stillness harmonize.",
          benefitsContra:
            "Nourishes pituitary-pineal circulation, strengthens serratus/core endurance, reverses lower-body venous stasis, and sharpens meditative equanimity. Strictly obey cervical and ocular contra-indications.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "मुड़े हुए मैट पर घुटनों के बल बैठकर दोनों हाथों से विपरीत कोहनियाँ पकड़ें ताकि कंधों के बराबर सटीक दूरी तय हो। कोहनियाँ स्थिर रखते हुए उंगलियाँ गूँथकर समबाहु अग्रबाहु त्रिकोण बनाएँ और सिर के मध्य शिखर (ब्रह्मरंध्र) को बिना भारी दबाव हथेलियों के घेरे में हल्का टिकाएँ। घुटने उठाकर पंजों से छोटे कदम चलते हुए कूल्हों को कंधों के ठीक ऊपर लाएँ, बिना उछले दोनों घुटने वक्ष के पास समेटें, पहले जाँघों को और फिर पंजों को शांत नियंत्रण के साथ सीधा आकाश की ओर फैलाएँ।",
          cues: [
            "कोहनियों और अग्रबाहुओं से ज़मीन को निरंतर नीचे दबाएँ ताकि कंधे कानों से दूर ऊँचे उठे रहें।",
            "निचली पसलियों को भीतर समेटें ताकि कमर केले की तरह न मुड़े।",
          ],
          breathing:
            "सूक्ष्म, शांत और सम नासिका श्वास रखें; श्वास फूलने से पहले ही नियंत्रित रूप से वापस उतर आएँ।",
          roundsCounterpose:
            "30–60 सेकंड से प्रारंभ कर क्रमिक रूप से 3–5 मिनट तक बढ़ाएँ। उतरते ही तुरंत सिर ऊपर न उठाएँ—1 मिनट शशांकासन/बालासन में माथा टिकाएँ और तत्पश्चात शवासन में पूर्ण विश्राम करें।",
          awareness:
            "सहस्रार (ब्रह्मरंध्र) और आज्ञा चक्र में शांत रक्त-प्राण प्रवाह तथा निर्विचार साक्षी स्थिरता का अनुभव करें।",
          benefitsContra:
            "मस्तिष्क, पिट्यूटरी-पीनियल अक्ष, कोर और एकाग्रता को असाधारण रूप से पुष्ट करता है। सर्वाइकल व उच्च रक्तचाप में पूर्णतः वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S4_STEP6_BAKASANA_SANTOLANASANA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_INTERMEDIATE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S2_STEP5_NAMASKARAS,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 6,
        slug: "bakasana-and-santolanasana-balances",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Balance",
        practiceGroup: "Balancing Asanas",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 20,
        sanskritOrAltName: "संतोलनासन एवं बकासन • Yogic Plank & Crane Arm Balance",
        titleEn: "Balancing Asanas: Bakasana & Santolanasana (Crane & Yogic Plank Balance)",
        titleHi: "संतुलन आसन: संतोलनासन एवं बकासन (यौगिक फलक एवं बक बाहु-संतुलन)",
        subtitleEn:
          "Bridge Hatha drishti and Calisthenics straight/bent-arm mechanics through Santolanasana protraction and effortless Bakasana crane levitation.",
        subtitleHi:
          "संतोलनासन की सुदृढ़ स्कैपुला स्थिरता और बकासन की अग्र-दृष्टि से हठ योग तथा कैलिस्थेनिक्स हस्त-संतुलन का सेतु निर्मित करें।",
        youtubeVideoId: "fBeTggchtlk",
        targetMusclesPrimary: ["shoulders", "forearms_wrists", "core", "arms"],
        targetMusclesSecondary: ["chest", "hip_flexors", "upper_back"],
        targetOrgans: ["brain_nervous", "digestive", "spine_chakra"],
        targetChakras: ["manipura", "ajna"],
        contraindicationsEn: [
          "Avoid during carpal tunnel flare-ups, acute dorsal wrist sprain, uncontrolled hypertension, or pregnancy.",
          "Place a soft cushion 30 cm ahead of your fingertips while learning Bakasana to eliminate fear of tipping forward.",
        ],
        contraindicationsHi: [
          "कलाई में तीव्र मोच, कार्पल टनल दर्द, उच्च रक्तचाप या गर्भावस्था में अभ्यास न करें।",
          "प्रारंभ में हाथों से थोड़ा आगे मुलायम तकिया रखकर निर्भय होकर अभ्यास करें।",
        ],
        counterposeSlug: "prarambhik-sthiti-pawanmuktasana-part-1-joint-awakening",
        complementarySlugs: [
          "scapular-pushups-and-hollow-body-hold",
          "elevated-pike-push-ups",
          "chest-to-wall-handstand-alignment",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Warm up the wrists with Manibandha Chakra, then establish Santolanasana (Yogic Plank & Side-Arm Balance): palms beneath shoulders, fingers spread in cambered grip, serratus doming the upper back, heels-hips-crown forming one steel beam before optionally pivoting onto one straight arm. From a deep squat, plant palms shoulder-width apart for Bakasana: lift hips high, nestle shins/knees high onto the upper triceps near the armpits, keep gaze fixed 45 centimeters forward on the mat (never looking down or backward!), shift shoulders smoothly past the wrists, and draw one then both heels magnetically toward the glutes.",
          cues: [
            "Fingertip pads act as your front brakes—press them actively into the mat as shoulders lean forward.",
            "Round the upper thoracic spine (protraction) while hugging inner thighs toward the midline.",
          ],
          breathing:
            "Inhale to set palms and dome the upper back; exhale to shift forward and float the toes; maintain calm, shallow lateral rib breaths during the hold.",
          roundsCounterpose:
            "Practice 3 sets of 30-second Santolanasana and 3 to 5 quality holds (10–25 seconds) of Bakasana, counter-stretching the backs of the wrists gently between sets.",
          awareness:
            "Unite fiery core compression at Manipura with laser-steady Drishti at Ajna Chakra.",
          benefitsContra:
            "Forges wrist tendon resilience, serratus protraction, and calm vestibular focus—directly unlocking Stage 6 Mayurasana and Calisthenics hand-balancing.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "मणिबंध चक्र से कलाइयों को तैयार कर पहले संतोलनासन (सीधी भुजाओं का यौगिक प्लैंक व एकल-हस्त पार्श्व संतुलन) में स्कैपुला उभार सिद्ध करें। तत्पश्चात बकासन के लिए हथेलियों को कंधों की चौड़ाई पर फैलाकर उंगलियों के पोरों से मैट पकड़ें, कूल्हे ऊँचे उठाकर घुटनों को ऊपरी भुजाओं (काँख के समीप) पर टिकाएँ, दृष्टि मैट पर डेढ़ फुट आगे स्थिर रखें (कभी नीचे पैरों की ओर न देखें) और कंधों को धीरे से आगे ले जाते हुए दोनों एड़ियों को नितंबों की ओर समेटकर हवा में संतुलित करें।",
          cues: [
            "उंगलियों के पोर आगे झुकने पर ब्रेक का काम करते हैं—उन्हें सक्रिय दबाए रखें।",
            "ऊपरी पीठ में हल्का गोलाकार उभार (प्रोट्रैक्शन) बनाए रखने से शरीर अत्यंत हल्का लगता है।",
          ],
          breathing:
            "तैयारी में पूरक, आगे झुककर पंजे उठाते समय रेचक और संतुलन के दौरान शांत पसली-श्वसन रखें।",
          roundsCounterpose:
            "संतोलनासन के 30 सेकंड के 3 सेट तथा बकासन के 10–25 सेकंड के 3–5 प्रयास करें; बीच में कलाइयों को विपरीत दिशा में कोमल विश्राम दें।",
          awareness:
            "मणिपूर की अग्नि-शक्ति और आज्ञा चक्र की अडिग एकाग्र दृष्टि के समन्वय का अनुभव करें।",
          benefitsContra:
            "कलाइयों, भुजाओं व कोर को वज्र-सा सुदृढ़ बनाता है तथा मयूरासन व हैंडस्टैंड का सीधा सेतु तैयार करता है।",
        }),
      },

      // ======================================================================
      // STAGE 5: THE PSYCHIC LOCKS (BANDHAS), KUMBHAKA & MANA/KAYA MUDRAS (5 Steps)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.S5_STEP1_JALANDHARA_MOOLA,
        pathId: FITNESS_PATH_IDS.YOGA_BANDHA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S3_STEP1_NADI_SHODHANA_1_2,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "jalandhara-and-moola-bandha-individual-locks",
        discipline: "YOGA",
        yogaSubModule: "BANDHA",
        style: "Bandha & Tantra",
        category: "Psychic Locks",
        practiceGroup: "Bandhas (Psychic Locks)",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 18,
        sanskritOrAltName: "जालंधर बंध एवं मूल बंध • Throat & Perineal Locks (Vishnu/Rudra & Brahma Granthi)",
        titleEn: "Jalandhara Bandha & Moola Bandha (Individual Throat & Perineal Locks)",
        titleHi: "जालंधर बंध एवं मूल बंध (पृथक कंठ एवं मूलाधार बंध — ग्रंथि भेदन आधार)",
        subtitleEn:
          "Master the upper carotid-baroreceptor throat seal and the subtle perineal root contraction individually before combining locks or retaining Kumbhaka.",
        subtitleHi:
          "कुंभक एवं महाबंध से पूर्व कंठ के जालंधर बंध (उदान संरक्षण) और सूक्ष्म मूलाधार संकुचन (अपान ऊर्ध्वीकरण) पर पृथक नियंत्रण साधें।",
        youtubeVideoId: "jRdvyhgw4Jk",
        targetMusclesPrimary: ["neck_traps", "core"],
        targetMusclesSecondary: ["upper_back", "lower_back", "shoulders"],
        targetOrgans: ["thyroid", "brain_nervous", "heart_circulation", "spine_chakra"],
        targetChakras: ["mooladhara", "vishuddhi", "sushumna_nadi"],
        contraindicationsEn: [
          "Avoid prolonged breath retention with Jalandhara Bandha if you have cervical spondylosis, vertigo, intracranial pressure, heart disease, or uncontrolled high/low blood pressure.",
          "In Moola Bandha, isolate the central perineum/cervix strictly without clenching glutes, thighs, or anal/urethral sphincters forcefully.",
        ],
        contraindicationsHi: [
          "तीव्र सर्वाइकल स्पॉन्डिलाइटिस, चक्कर, हृदय रोग या अनियंत्रित रक्तचाप में जालंधर बंध के साथ लंबा श्वास-रोक न करें।",
          "मूल बंध में नितंबों या जाँघों को कसने के बजाय केवल सूक्ष्म मूलाधार मध्य-बिंदु को कोमलता से ऊपर खींचें।",
        ],
        counterposeSlug: "meditation-asanas-and-hasta-mudras",
        complementarySlugs: ["uddiyana-bandha-and-agnisara-kriya"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Sit in Siddhasana/Siddha Yoni Asana or Padmasana with palms firmly pressing onto the knees. Part A — Jalandhara Bandha: inhale deeply (3/4 full), straighten elbows to lift shoulders slightly forward/upward, lengthen the back of the neck, and lower the chin smoothly into the suprasternal notch while swallowing once to seal the glottis—always release the chin lock and raise the head upright BEFORE exhaling! Part B — Moola Bandha: first locate and isolate the central perineal tendon (between anus and genitals in men; cervix base in women) through rhythmic contract-and-release pulses while breathing normally, then practice sustaining a refined upward lift during brief gentle internal retention.",
          cues: [
            "Never inhale or exhale while Jalandhara Bandha is locked—release the lock cleanly first.",
            "Less muscular force produces deeper pranic precision in Moola Bandha.",
          ],
          breathing:
            "Begin with brief, effortless 4–6 second retentions while learning each lock separately—never hold to the point of gasping upon release.",
          roundsCounterpose:
            "Practice 5 individual rounds of Jalandhara Bandha and 5–7 refined rounds of Moola Bandha, resting with normal breathing between every round.",
          awareness:
            "Feel Jalandhara sealing upward-escaping prana at Vishuddhi while Moola Bandha redirects downward apana upward from Mooladhara (softening Brahma Granthi).",
          benefitsContra:
            "Stimulates carotid sinus vagal reflex to prevent blood-pressure spikes during retention and awakens pelvic neuro-pranic tone. Observe cardiovascular and cervical cautions.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "सिद्धासन/सिद्ध योनि आसन या पद्मासन में बैठकर हथेलियों को घुटनों पर टिकाएँ। भाग क — जालंधर बंध: गहरा पूरक करें, कोहनियाँ सीधी कर कंधों को हल्का ऊपर उठाएँ और गर्दन के पिछले भाग को लंबा करते हुए ठोड़ी को कंठ कूप में स्थिर करें—रेचक करने से पूर्व सदैव पहले बंध खोलकर सिर सीधा करें। भाग ख — मूल बंध: पहले सामान्य श्वास में गुदा व जननांग के मध्य सूक्ष्म सीवन स्थान (स्त्रियों में गर्भाशय ग्रीवा मूल) को अन्य पेशियों से पृथक कर कोमलता से ऊपर खींचना और छोड़ना सीखें, तत्पश्चात संक्षिप्त ठहराव के साथ स्थिर करें।",
          cues: [
            "जालंधर बंध लगा रहते हुए कभी श्वास अंदर या बाहर न करें।",
            "मूल बंध स्थूल बल से नहीं, अपितु सूक्ष्म स्नायविक सजगता से सिद्ध होता है।",
          ],
          breathing:
            "प्रत्येक बंध का पृथक अभ्यास केवल 4–6 सेकंड के अत्यंत सहज ठहराव के साथ करें; दो चक्रों के बीच सामान्य श्वास लें।",
          roundsCounterpose:
            "जालंधर बंध के 5 चक्र और मूल बंध के 5–7 चक्र शांत अंतराल के साथ करें।",
          awareness:
            "विशुद्धि चक्र पर प्राण के संरक्षण और मूलाधार से अपान ऊर्जा के ऊर्ध्वमुखी जागरण (ब्रह्म ग्रंथि शिथिलन) का अनुभव करें।",
          benefitsContra:
            "कैरोटिड साइनस रिफ्लेक्स द्वारा हृदय गति को शांत रखता है और श्रोणि तंत्रिका जाल को ऊर्जान्वित करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S5_STEP2_UDDIYANA_AGNISARA,
        pathId: FITNESS_PATH_IDS.YOGA_BANDHA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S5_STEP1_JALANDHARA_MOOLA,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 2,
        slug: "uddiyana-bandha-and-agnisara-kriya",
        discipline: "YOGA",
        yogaSubModule: "BANDHA",
        style: "Bandha & Kriya",
        category: "Psychic Locks",
        practiceGroup: "Bandhas (Psychic Locks)",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 20,
        sanskritOrAltName: "उड्डीयान बंध एवं अग्निसार क्रिया • Abdominal Vacuum Lock (Vishnu Granthi)",
        titleEn: "Uddiyana Bandha & Agnisara Kriya (Abdominal Vacuum Lock)",
        titleHi: "उड्डीयान बंध एवं अग्निसार क्रिया (उदर निर्वात बंध — विष्णु ग्रंथि जागरण)",
        subtitleEn:
          "Perform strictly on an empty stomach and external breath retention (Bahir Kumbhaka) to draw the diaphragm high into the thorax and fan Manipura Agni.",
        subtitleHi:
          "पूर्णतः खाली पेट और बहिर्कुंभक में वक्षीय निर्वात (मॉक इनहेलेशन) द्वारा उदर को भीतर-ऊपर खींचकर जठराग्नि एवं समान वायु को जागृत करें।",
        youtubeVideoId: "AJPQAJPknSk",
        targetMusclesPrimary: ["core", "chest"],
        targetMusclesSecondary: ["shoulders", "upper_back", "lower_back"],
        targetOrgans: ["digestive", "adrenal_endocrine", "lungs_respiratory", "spine_chakra"],
        targetChakras: ["manipura", "anahata", "sushumna_nadi"],
        contraindicationsEn: [
          "MUST be practiced strictly on a completely empty stomach (morning before breakfast or at least 4–5 hours after meals) and ONLY during external retention (Bahir Kumbhaka—never on full lungs!).",
          "Strictly contraindicated in pregnancy, menstruation, hiatus/abdominal hernia, peptic or duodenal ulcer, colitis, glaucoma, heart disease, or hypertension.",
        ],
        contraindicationsHi: [
          "केवल पूर्णतः खाली पेट (प्रातः शौच के बाद या भोजन के कम से कम 4–5 घंटे बाद) और केवल श्वास पूरी तरह बाहर छोड़कर (बहिर्कुंभक में) ही करें—भरे फेफड़ों में कभी न करें!",
          "गर्भावस्था, मासिक धर्म, हर्निया, पेट के अल्सर, कोलाइटिस, हृदय रोग, उच्च रक्तचाप या ग्लूकोमा में पूर्णतः वर्जित।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["maha-bandha-the-great-triple-lock"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Learn standing first before transitioning to Siddhasana: stand with feet shoulder-width apart, knees bent 30 degrees, palms braced firmly onto lower thighs just above knees with arms straight. Inhale deeply through the nose, exhale completely through mouth/nose until lungs feel empty, apply Jalandhara chin lock, and perform a 'mock thoracic inhalation'—expanding the ribcage outward with glottis sealed so sub-atmospheric vacuum sucks the relaxed abdominal wall and diaphragm smoothly inward and upward beneath the ribs (Uddiyana Bandha). For Agnisara Kriya, rapidly snap the relaxed abdominal wall in and out 10–15 times during one comfortable external retention. Always release the abdomen completely soft, lift the chin, and THEN inhale slowly!",
          cues: [
            "Uddiyana is created by passive thoracic vacuum—if you tense your six-pack abs hard, the diaphragm cannot rise!",
            "Release sequence is non-negotiable: 1) Relax abdomen → 2) Release Jalandhara → 3) Inhale smoothly.",
          ],
          breathing:
            "Practiced exclusively on Bahir Kumbhaka (external breath retention) for 4 to 8 comfortable seconds per round, taking 2–3 full recovery breaths between rounds.",
          roundsCounterpose:
            "Practice 3 to 5 clean rounds of static Uddiyana Bandha and 2–3 rounds of Agnisara Kriya on an empty morning stomach, resting afterward in upright meditation or Shavasana.",
          awareness:
            "Feel solar fire at Manipura rising upward into the heart cavern (Anahata) to untie Vishnu Granthi and draw prana into Sushumna.",
          benefitsContra:
            "Powerfully massages visceral organs and solar plexus, tones the diaphragm, and forms the middle pillar required before Maha Bandha. Obey empty-stomach and ulcer/hypertension rules strictly.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "प्रारंभ में खड़े होकर सीखें: पैरों में कंधों जितना अंतर रखें, घुटने हल्के मोड़कर हथेलियों को घुटनों के ठीक ऊपर जाँघों पर मज़बूती से टिकाएँ। गहरा पूरक करें, फिर फेफड़ों को पूरी तरह खाली करते हुए पूर्ण रेचक करें। श्वास बाहर ही रोककर जालंधर बंध लगाएँ और गला बंद रखते हुए पसलियों को बाहर फुलाने की क्रिया ('कृत्रिम वक्षीय पूरक') करें—इस निर्वात से शिथिल उदर स्वतः गहराई से भीतर और पसलियों के नीचे ऊपर खिंच जाएगा (उड्डीयान बंध)। अग्निसार क्रिया में इसी बहिर्कुंभक में उदर को 10–15 बार लयबद्ध आगे-पीछे पंप करें। छोड़ते समय पहले पेट ढीला करें, फिर जालंधर खोलें और अंत में शांत पूरक करें।",
          cues: [
            "पेट की मांसपेशियों को कठोर न कसें; वक्ष के विस्तार से बनने वाला निर्वात ही डायाफ्राम को ऊपर खींचता है।",
            "बंध खोलने का क्रम अटल रखें: उदर शिथिल → जालंधर मुक्त → धीमा पूरक।",
          ],
          breathing:
            "केवल बहिर्कुंभक (श्वास बाहर रोककर) 4–8 सेकंड सहज क्षमतानुसार करें; दो चक्रों के बीच 2–3 सामान्य श्वास लें।",
          roundsCounterpose:
            "प्रातः खाली पेट उड्डीयान बंध के 3–5 चक्र और अग्निसार के 2–3 चक्र पर्याप्त हैं।",
          awareness:
            "मणिपूर की प्राण-ऊर्जा के ऊपर उठकर अनाहत (विष्णु ग्रंथि) में विलीन होने और सुषुम्ना प्रवेश का बोध करें।",
          benefitsContra:
            "पाचन अंगों, सोलर प्लेक्सस व डायाफ्राम का कायाकल्प करता है। महाबंध से पूर्व इसकी सिद्धि अनिवार्य है। खाली पेट का नियम कभी न तोड़ें।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S5_STEP3_MAHA_BANDHA,
        pathId: FITNESS_PATH_IDS.YOGA_BANDHA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S5_STEP2_UDDIYANA_AGNISARA,
        requiresMasteryOfPrerequisite: true,
        stepOrder: 3,
        slug: "maha-bandha-the-great-triple-lock",
        discipline: "YOGA",
        yogaSubModule: "BANDHA",
        style: "Bandha & Tantra",
        category: "Psychic Locks",
        practiceGroup: "Bandhas (Psychic Locks)",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 20,
        sanskritOrAltName: "महाबंध (त्रय बंध) • The Great Triple Lock (Jalandhara + Uddiyana + Moola)",
        titleEn: "Maha Bandha (The Great Triple Lock)",
        titleHi: "महाबंध (महान त्रय बंध — जालंधर, उड्डीयान एवं मूल बंध का समन्वय)",
        subtitleEn:
          "Unite all three psychic locks in classical Bahir Kumbhaka sequence to fuse Prana, Apana, and Samana—the mandatory mastery key that unlocks Kumbhaka Pranayama.",
        subtitleHi:
          "तीनों बंधों के सटीक शास्त्रीय क्रम द्वारा प्राण-अपान-समान का एकीकरण—सहित कुंभक प्राणायाम और महामुद्रा खोलने की अनिवार्य कुंजी।",
        youtubeVideoId: "O8TPaUUIbws",
        targetMusclesPrimary: ["core", "neck_traps", "chest"],
        targetMusclesSecondary: ["shoulders", "upper_back", "lower_back"],
        targetOrgans: ["brain_nervous", "thyroid", "digestive", "adrenal_endocrine", "spine_chakra"],
        targetChakras: ["mooladhara", "manipura", "vishuddhi", "ajna", "sushumna_nadi"],
        contraindicationsEn: [
          "Requires prior mastery of individual Jalandhara, Moola, and Uddiyana Bandhas on an empty stomach.",
          "Strictly contraindicated in hypertension, heart conditions, stroke history, hernia, ulcer, glaucoma, vertigo, menstruation, or pregnancy.",
        ],
        contraindicationsHi: [
          "इसके अभ्यास से पूर्व तीनों पृथक बंधों में निपुणता और पूर्णतः खाली पेट होना अनिवार्य है।",
          "उच्च रक्तचाप, हृदय रोग, हर्निया, अल्सर, ग्लूकोमा, चक्कर, मासिक धर्म या गर्भावस्था में पूर्णतः वर्जित।",
        ],
        counterposeSlug: "meditation-asanas-and-hasta-mudras",
        complementarySlugs: [
          "kumbhaka-pranayama-nadi-shodhana-bhastrika-kapalbhati",
          "bandha-and-adhara-mudras-maha-mudra-bheda-vedha",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Sit erect in Siddhasana / Siddha Yoni Asana or Padmasana with palms firmly pressing onto the knees. Inhale slowly and deeply through the nose, then exhale completely until the lungs empty. Retaining the breath outside (Bahir Kumbhaka), apply the three locks in strict sequential order: 1) Jalandhara Bandha (chin sealed cleanly into throat notch), 2) Uddiyana Bandha (thoracic mock-inhalation drawing abdomen inward/upward), and 3) Moola Bandha (refined upward contraction of the perineum). Hold effortlessly without facial or vascular strain, then release in exact reverse order: 1) Release Moola Bandha → 2) Soften Uddiyana → 3) Release Jalandhara and lift head → 4) Inhale smoothly.",
          cues: [
            "Memorize the exact lock/unlock symmetry: Jalandhara → Uddiyana → Moola to engage; Moola → Uddiyana → Jalandhara to release.",
            "Never gasp on the recovery inhalation—if you feel urgent air hunger, shorten the hold by 3 seconds.",
          ],
          breathing:
            "Practiced exclusively on Bahir Kumbhaka for 5 to 10 tranquil seconds per round, followed by 3 calm recovery breaths before the next round.",
          roundsCounterpose:
            "Begin with 3 unhurried rounds and gradually build up to a maximum of 9 rounds on an empty morning stomach, concluding in silent meditation.",
          awareness:
            "Rotate inner awareness smoothly during the hold: Mooladhara (3 sec) → Manipura (3 sec) → Vishuddhi (3 sec) → resting in luminous stillness at Ajna along Sushumna Nadi.",
          benefitsContra:
            "Harmonizes endocrine axis (gonads, adrenals/pancreas, thyroid, pituitary), stabilizes autonomic pressures, and fulfills the classical prerequisite required before Kumbhaka Pranayama and Stage 6 Maha Mudra seals.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "सिद्धासन/सिद्ध योनि आसन या पद्मासन में बैठकर हथेलियाँ घुटनों पर दबाएँ। गहरा पूरक करें और श्वास को पूरी तरह बाहर निकालकर बहिर्कुंभक में रुकें। अब सटीक शास्त्रीय क्रम में तीनों बंध लगाएँ: 1) जालंधर बंध → 2) उड्डीयान बंध → 3) मूल बंध। बिना किसी तनाव के सहज क्षमतानुसार रुकें, तत्पश्चात ठीक विपरीत क्रम में बंध खोलें: 1) मूल बंध छोड़ें → 2) उड्डीयान शिथिल करें → 3) जालंधर खोलकर सिर सीधा करें → 4) शांत, धीमा पूरक करें।",
          cues: [
            "लगाने का क्रम (जालंधर → उड्डीयान → मूल) और खोलने का विपरीत क्रम (मूल → उड्डीयान → जालंधर) कभी न भूलें।",
            "बंध खोलने के बाद श्वास हाँफते हुए न लें; यदि पूरक में झटका लगे तो रोक की अवधि कम करें।",
          ],
          breathing:
            "बहिर्कुंभक में 5 से 10 सेकंड का शांत ठहराव रखें और प्रत्येक चक्र के बाद 3 सामान्य विश्राम श्वासें लें।",
          roundsCounterpose:
            "प्रातः खाली पेट 3 चक्रों से प्रारंभ कर क्रमिक रूप से अधिकतम 9 चक्र करें और अंत में शांत ध्यान में बैठें।",
          awareness:
            "बंध के दौरान मूलाधार → मणिपूर → विशुद्धि से होते हुए सुषुम्ना मार्ग से आज्ञा चक्र में चेतना के ऊर्ध्व एकीकरण पर ध्यान टिकाएँ।",
          benefitsContra:
            "संपूर्ण अंतःस्रावी एवं स्वायत्त तंत्र को एकीकृत करता है। सहित कुंभक प्राणायाम (चरण 5 पद 4) और महामुद्रा (चरण 6 पद 3) में प्रवेश हेतु महाबंध की सिद्धि अनिवार्य है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S5_STEP4_KUMBHAKA_PRANAYAMA,
        pathId: FITNESS_PATH_IDS.YOGA_PRANAYAMA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S5_STEP3_MAHA_BANDHA,
        requiresMasteryOfPrerequisite: true,
        stepOrder: 5,
        slug: "kumbhaka-pranayama-nadi-shodhana-bhastrika-kapalbhati",
        discipline: "YOGA",
        yogaSubModule: "PRANAYAMA",
        style: "Tantric Pranayama",
        category: "Breathwork & Kumbhaka",
        practiceGroup: "Kumbhaka & Vitality Pranayama",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 25,
        sanskritOrAltName: "कुंभक प्राणायाम: नाड़ी शोधन 3–4, भस्त्रिका, कपालभाति एवं सूर्य भेदन • Bandha-Gated Retention",
        titleEn: "Kumbhaka Pranayama: Nadi Shodhana 3–4, Bhastrika, Kapalbhati & Surya Bheda",
        titleHi: "कुंभक प्राणायाम: नाड़ी शोधन (3–4), भस्त्रिका, कपालभाति एवं सूर्य भेदन",
        subtitleEn:
          "Unlocked only after mastering Maha Bandha: safely integrate Antar/Bahir Kumbhaka ratios with Jalandhara & Moola seals alongside frontal-cleansing Kapalbhati and Bhastrika.",
        subtitleHi:
          "महाबंध सिद्धि के पश्चात ही अनुमन्य: जालंधर-मूल बंध सुरक्षा के साथ अंतर्कुंभक/बहिर्कुंभक अनुपात, कपालभाति, भस्त्रिका एवं सूर्य भेदन साधना।",
        youtubeVideoId: "3nP0vg9k3JU",
        targetMusclesPrimary: ["core", "chest"],
        targetMusclesSecondary: ["lower_back", "upper_back", "neck_traps"],
        targetOrgans: ["lungs_respiratory", "brain_nervous", "heart_circulation", "digestive", "adrenal_endocrine"],
        targetChakras: ["manipura", "anahata", "vishuddhi", "ajna", "pingala_nadi", "ida_nadi", "sushumna_nadi"],
        contraindicationsEn: [
          "HARD PREREQUISITE: Maha Bandha must be mastered first so Jalandhara & Moola Bandhas protect cranial and cardiac baroreceptors during Kumbhaka.",
          "Strictly contraindicated in hypertension, heart disease, epilepsy, stroke history, hernia, ulcer, glaucoma, vertigo, or pregnancy.",
        ],
        contraindicationsHi: [
          "अनिवार्य पूर्व-शर्त: कुंभक (श्वास रोक) के सुरक्षित अभ्यास से पूर्व महाबंध पर पूर्ण अधिकार आवश्यक है ताकि जालंधर व मूल बंध रक्तचाप व प्राण दबाव को सुरक्षित रखें।",
          "उच्च रक्तचाप, हृदय रोग, मिर्गी, हर्निया, अल्सर, ग्लूकोमा, चक्कर या गर्भावस्था में कुंभक, भस्त्रिका व तीव्र कपालभाति पूर्णतः वर्जित हैं।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["nadi-shodhana-pranayama-techniques-1-and-2", "mana-and-kaya-mudras-shambhavi-khechari-prana"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Sit immobile in Siddhasana or Padmasana on an empty stomach. 1) Kapalbhati (Frontal Brain Cleansing): deliver 20–30 crisp active abdominal exhalations (~1 stroke/sec) with completely passive inhalations and relaxed face, resting in spontaneous stillness afterward. 2) Bhastrika: 15–20 rhythmic bellows strokes (equal active nasal inhale and exhale from diaphragm) followed by one smooth inhalation, Antar Kumbhaka sealed with Jalandhara + Moola Bandha, Bandha release, and slow exhalation. 3) Surya Bheda: right-nostril solar inhalation → Bandha-sealed Antar Kumbhaka → slow left-nostril exhalation for vitality in cold/lethargic states. 4) Nadi Shodhana Techniques 3 & 4: introduce gentle Antar Kumbhaka (1:1:2 → 1:2:2) and eventually subtle Bahir Kumbhaka (1:2:2:1) always protected by Bandhas.",
          cues: [
            "Always engage Jalandhara + Moola Bandha during Antar Kumbhaka, and release Bandhas BEFORE exhaling.",
            "Progress ratios over months, never days—if the next inhalation trembles, drop back to an easier ratio immediately.",
          ],
          breathing:
            "Start Antar Kumbhaka conservatively at 1:1:2 (e.g., 4s inhale : 4s Bandha-sealed hold : 8s exhale) before ever attempting 1:2:2.",
          roundsCounterpose:
            "Practice 2–3 calm rounds of Kapalbhati/Bhastrika followed by 5–7 rounds of Bandha-integrated Nadi Shodhana, concluding in 5 minutes of silent Dhyana.",
          awareness:
            "Experience spontaneous Kevala-like mental stillness at Ajna Chakra following Kapalbhati/Bhastrika and balanced Sushumna illumination during Nadi Shodhana Kumbhaka.",
          benefitsContra:
            "Supercharges alveolar gas efficiency, awakens dormant pranic reserves, clears frontal sinus/mental fog, and prepares deep meditative absorption.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "खाली पेट सिद्धासन या पद्मासन में स्थिर बैठें। 1) कपालभाति: चेहरे को शांत रखते हुए प्रति सेकंड लगभग एक के लयबद्ध उदर संकुचन से 20–30 सक्रिय रेचक करें (पूरक स्वतः निष्क्रिय रूप से हो)। 2) भस्त्रिका: डायाफ्राम से 15–20 समान सक्रिय पूरक-रेचक (लोहार की धौंकनी सदृश) के पश्चात एक गहरा पूरक कर जालंधर व मूल बंध के साथ सहज अंतर्कुंभक करें और बंध खोलकर धीमा रेचक करें। 3) सूर्य भेदन: दाएँ नथुने से पूरक → बंध-युक्त अंतर्कुंभक → बाएँ नथुने से धीमा रेचक। 4) नाड़ी शोधन प्रविधि 3–4: बंधों की सुरक्षा के साथ क्रमिक रूप से अंतर्कुंभक (1:1:2 → 1:2:2) और अत्यंत परिपक्व होने पर ही सूक्ष्म बहिर्कुंभक जोड़ें।",
          cues: [
            "अंतर्कुंभक में जालंधर व मूल बंध अनिवार्य रूप से लगाएँ और रेचक से पूर्व सदैव बंध खोलें।",
            "अनुपात बढ़ाने में महीनों का धैर्य रखें; अगली श्वास में ज़रा भी कंपन या उतावलापन हो तो तुरंत सरल अनुपात पर लौटें।",
          ],
          breathing:
            "प्रारंभिक अंतर्कुंभक अनुपात 1:1:2 (4 सेकंड पूरक : 4 सेकंड बंध-युक्त कुंभक : 8 सेकंड रेचक) से आरंभ करें।",
          roundsCounterpose:
            "कपालभाति/भस्त्रिका के 2–3 शांत चक्र और नाड़ी शोधन के 5–7 चक्र करने के बाद 5 मिनट मौन ध्यान में बैठें।",
          awareness:
            "कपालभाति के तुरंत बाद भ्रूमध्य (आज्ञा चक्र) में स्वतः घटित होने वाले निर्विचार मौन और सुषुम्ना जागरण के साक्षी बनें।",
          benefitsContra:
            "मस्तिष्क के अग्र भाग को निर्मल करता है, प्राण क्षमता को उच्चतम स्तर पर ले जाता है और ध्यान को स्वतः गहरा करता है। उच्च रक्तचाप व हृदय रोग में वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S5_STEP5_MANA_KAYA_MUDRAS,
        pathId: FITNESS_PATH_IDS.YOGA_MUDRA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S5_STEP3_MAHA_BANDHA,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 3,
        slug: "mana-and-kaya-mudras-shambhavi-khechari-prana",
        discipline: "YOGA",
        yogaSubModule: "MUDRA",
        style: "Tantric Mudra",
        category: "Mudra & Subtle Prana",
        practiceGroup: "Mana & Kaya Mudras",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 20,
        sanskritOrAltName: "मन एवं काया मुद्राएँ • Shambhavi, Khechari/Kaki, Vipareeta Karani & Prana Mudra",
        titleEn: "Mana & Kaya Mudras (Shambhavi, Khechari/Kaki, Vipareeta Karani & Prana Mudra)",
        titleHi: "मन एवं काया मुद्राएँ (शाम्भवी, खेचरी/काकी, विपरीतकरणी एवं प्राण मुद्रा)",
        subtitleEn:
          "Direct neuromuscular drishti, soft-palate tongue lock, and conscious pranic currents along the central axis to bridge Pranayama into Dhyana.",
        subtitleHi:
          "भ्रूमध्य दृष्टि (शाम्भवी), सरल खेचरी जिह्वा मुद्रा, विपरीतकरणी मुद्रा और शांतिकरण प्राण मुद्रा द्वारा प्राण को ध्यान में रूपांतरित करें।",
        youtubeVideoId: "zb_8FgRPajg",
        targetMusclesPrimary: ["core", "neck_traps"],
        targetMusclesSecondary: ["shoulders", "lower_back"],
        targetOrgans: ["brain_nervous", "thyroid", "adrenal_endocrine", "spine_chakra"],
        targetChakras: ["ajna", "vishuddhi", "anahata", "mooladhara", "sushumna_nadi"],
        contraindicationsEn: [
          "Practice only the gentle Raja-Yoga Khechari Mudra (folding tongue softly back against the upper soft palate—NEVER cut or stretch the lingual frenulum).",
          "Discontinue Shambhavi Bhrumadhya Drishti immediately if ocular pain, glaucoma, recent eye surgery, or headache occurs.",
        ],
        contraindicationsHi: [
          "केवल सौम्य राजयोग खेचरी (जिह्वा को कोमलता से पीछे तालु पर टिकाना) ही करें—जीभ के तंतु को काटने या खींचने वाली हठ क्रिया कभी न करें।",
          "ग्लूकोमा, नेत्र सर्जरी या सिरदर्द होने पर शाम्भवी भ्रूमध्य दृष्टि तुरंत रोक दें।",
        ],
        counterposeSlug: "yogic-eye-exercises-palming-and-drishti-prep",
        complementarySlugs: ["ujjayi-pranayama-technique-1-psychic-breath", "bandha-and-adhara-mudras-maha-mudra-bheda-vedha"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "1) Khechari & Kaki Mudra: gently roll the tip of the tongue backward to rest effortlessly against the soft upper palate while breathing in soft Ujjayi (Khechari), or inhale cooling air through a crow-beak lip pucker while gazing lightly at the nose tip (Kaki). 2) Shambhavi Mudra: sit immobile in Siddhasana, turn both eyes softly upward and inward toward Bhrumadhya (eyebrow center) for 10–20 seconds at a time without furrowing the brow, then close eyelids and rest in inner spaciousness. 3) Vipareeta Karani Mudra: combine Stage 4 Vipareeta Karani posture with Ujjayi + Khechari awareness routing nectar from Manipura to Vishuddhi. 4) Prana Mudra (Shantikaran): from seated meditation, sweep hands slowly up the torso from Mooladhara to Sahasrara as arms open skyward like a blooming lotus on inhalation, returning peacefully down to Mooladhara on exhalation.",
          cues: [
            "Keep Shambhavi bouts brief (10–20 seconds) and completely unstrained, finishing with warm Palming.",
            "In Khechari, let the tongue rest passively whenever saliva pools naturally.",
          ],
          breathing:
            "Combine Khechari with slow Ujjayi breathing; in Prana Mudra, synchronize the full ascending arm gesture with a deep 8-second inhalation and brief peaceful expansion before exhaling downward.",
          roundsCounterpose:
            "Practice 3 brief rounds of Shambhavi, 3 minutes of Khechari + Ujjayi, and 5 flowing rounds of Prana Mudra ending in silent Dhyana.",
          awareness:
            "Awaken Ajna command stillness in Shambhavi, Vishuddhi-Lalana calming secretion in Khechari, and radiant aura expansion from Mooladhara to Sahasrara in Prana Mudra.",
          benefitsContra:
            "Quiets alpha/theta brainwave fluctuations, stimulates cranial nerve vagal tone, and transitions pranayama naturally into effortless meditation.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "1) खेचरी एवं काकी मुद्रा: जिह्वा के अग्रभाग को कोमलता से पीछे मोड़कर ऊपरी कोमल तालु से स्पर्श कराएँ और सूक्ष्म उज्जायी श्वास लें (खेचरी); अथवा कौए की चोंच समान होंठ सिकोड़कर नासिकाग्र दृष्टि के साथ शीतल पूरक करें (काकी)। 2) शाम्भवी मुद्रा: सिद्धासन में बैठकर बिना माथे पर बल डाले दृष्टि को कोमलता से ऊपर-भीतर भ्रूमध्य पर 10–20 सेकंड स्थिर करें, फिर पलकें बंद कर आंतरिक आकाश में विश्राम करें। 3) विपरीतकरणी मुद्रा: विपरीतकरणी आसन के साथ खेचरी व उज्जायी द्वारा मणिपूर से विशुद्धि की ओर प्राण-प्रवाह साधें। 4) प्राण मुद्रा (शांतिकरण): पूरक करते हुए हाथों से मूलाधार से सहस्रार तक प्राण को ऊपर उठाकर कमलवत् भुजाएँ आकाश की ओर खोलें और रेचक के साथ पुनः मूलाधार में शांत लौटाएँ।",
          cues: [
            "शाम्भवी मुद्रा संक्षिप्त व तनाव-रहित रखें तथा अंत में पामिंग करें।",
          ],
          breathing:
            "खेचरी में शांत उज्जायी श्वास और प्राण मुद्रा में भुजाओं के आरोह-अवरोह के साथ गहरा लयबद्ध पूरक-रेचक करें।",
          roundsCounterpose:
            "शाम्भवी के 3 संक्षिप्त चक्र, खेचरी-उज्जायी 3 मिनट और प्राण मुद्रा के 5 शांत चक्र कर मौन ध्यान में बैठें।",
          awareness:
            "आज्ञा चक्र की निश्चल साक्षी चेतना, विशुद्धि की शीतलता और सुषुम्ना में प्राण के पूर्ण प्रसार का अनुभव करें।",
          benefitsContra:
            "विचारों की चंचलता को तत्क्षण शांत कर प्रत्याहार व प्राणायाम को सीधे ध्यान में रूपांतरित करता है।",
        }),
      },

      // ======================================================================
      // STAGE 6: ADVANCED HATHA MASTERY & MAHA MUDRA SEALS (4 Steps)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.S6_STEP1_CHAKRASANA_HANUMANASANA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_ADVANCED,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S4_STEP1_PADMASANA_LEVERS,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "advanced-spinal-and-hip-mastery-chakrasana-hanumanasana",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Advanced Backbends & Hips",
        practiceGroup: "Advanced Asanas",
        difficulty: "ADVANCED",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 28,
        sanskritOrAltName: "चक्रासन, पूर्ण धनुरासन एवं हनुमानासन • Full Wheel & Sagittal Split Mastery",
        titleEn: "Advanced Spinal & Hip Mastery (Chakrasana, Poorna Dhanurasana & Hanumanasana)",
        titleHi: "उच्च मेरु एवं श्रोणि सिद्धि (चक्रासन, पूर्ण धनुरासन एवं हनुमानासन)",
        subtitleEn:
          "Open the entire anterior myofascial chain and illuminate the 7-chakra spinal arc with thorough Setu Bandhasana/lunge preparation and mandatory forward counterposes.",
        subtitleHi:
          "सेतुबंध व अश्व संचालन की पूर्ण तैयारी के पश्चात चक्रासन एवं हनुमानासन द्वारा अग्र श्रृंखला और सप्त-चक्र मेरु चाप का पूर्ण विस्तार करें।",
        youtubeVideoId: "ho2QdRsro00",
        targetMusclesPrimary: ["shoulders", "upper_back", "lower_back", "hip_flexors", "hamstrings", "glutes"],
        targetMusclesSecondary: ["arms", "forearms_wrists", "quads", "chest", "core"],
        targetOrgans: ["adrenal_endocrine", "heart_circulation", "lungs_respiratory", "spine_chakra", "thyroid"],
        targetChakras: ["manipura", "anahata", "swadhisthana", "sushumna_nadi"],
        contraindicationsEn: [
          "Contraindicated in lumbar disc pathology/spondylolisthesis, wrist or rotator-cuff injury, hernia, uncontrolled hypertension, heart disease, or pregnancy.",
          "Never force Hanumanasana cold; support the front pelvis on yoga blocks until hamstrings and iliopsoas lengthen symmetrically without pelvic torsion.",
        ],
        contraindicationsHi: [
          "स्लिप डिस्क, कलाई या कंधे की चोट, हर्निया, उच्च रक्तचाप, हृदय रोग या गर्भावस्था में चक्रासन व पूर्ण धनुरासन न करें।",
          "हनुमानासन में बिना पर्याप्त वॉर्म-अप के कभी ज़ोर न लगाएँ; श्रोणि के नीचे योग ब्लॉक का सहारा रखकर सममित संरेखण बनाए रखें।",
        ],
        counterposeSlug: "padmasana-forward-backward-spinal-levers",
        complementarySlugs: ["surya-and-chandra-namaskara-flows"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Warm up thoroughly with Surya Namaskara, Ashwa Sanchalanasana, and Setu Bandhasana (Bridge). For Chakrasana: lie supine with heels hip-width near glutes (feet strictly parallel—do not let toes splay wide), plant palms beside ears with fingers pointing toward shoulders, exhale to root tailbone, then inhale to press smoothly through palms and heels simultaneously, driving the chest toward the wall behind your head to distribute extension into the thoracic spine rather than hinging at L4–L5. For Hanumanasana: from a kneeling lunge with blocks beside the hips, slide the front heel forward and rear knee back incrementally while keeping both frontal hip bones squared forward.",
          cues: [
            "In Chakrasana, keep inner thighs hugging an imaginary block so glutes do not pinch the sacroiliac joints.",
            "Lower from Chakrasana by tucking chin softly to chest first so the back of the skull/upper shoulders land safely.",
          ],
          breathing:
            "Inhale to press upward into Chakrasana and maintain steady lateral thoracic breaths (5–8 cycles); in Hanumanasana, exhale softly to release protective hamstring/psoas guarding.",
          roundsCounterpose:
            "Practice 2 to 3 mindful holds of Chakrasana (15–30 seconds) and 5–8 breaths per side in block-supported or full Hanumanasana. Follow immediately with gentle Supta Pawanmuktasana, neutral spinal pause, and soft Paschimottanasana counterpose before Shavasana.",
          awareness:
            "Sense radiant pranic illumination arcing smoothly across the entire front of Sushumna through Swadhisthana, Manipura, and Anahata.",
          benefitsContra:
            "Maximizes thoracic mobility, shoulder flexion at 180°, neuro-adrenal vitality, and hip-flexor/hamstring symmetry. Always warm up extensively and respect lumbar/wrist limits.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "सूर्य नमस्कार व सेतुबंधासन से शरीर को भली-भाँति गर्म करने के बाद ही अभ्यास करें। चक्रासन के लिए पीठ के बल लेटकर एड़ियाँ नितंबों के पास समानांतर रखें, हथेलियाँ कानों के बगल में उंगलियाँ कंधों की ओर करके टिकाएँ और पूरक करते हुए हथेलियों व पंजों से समान दबाव देकर वक्ष को सिर के पीछे की दिशा में खोलें ताकि झुकाव केवल निचली कमर पर न पड़कर ऊपरी पीठ में बँटे। हनुमानासन में कूल्हों के दोनों ओर योग ब्लॉक रखकर श्रोणि को बिल्कुल सीधा सामने रखते हुए क्रमिक रूप से अगला पैर आगे और पिछला घुटना पीछे खिसकाएँ।",
          cues: [
            "चक्रासन में घुटनों और पंजों को बाहर फैलने न दें; भीतरी जंघाओं को समानांतर सक्रिय रखें।",
            "नीचे उतरते समय ठोड़ी को वक्ष से सटाकर पहले कंधे और पीठ सावधानी से मैट पर उतारें।",
          ],
          breathing:
            "चक्रासन में ऊपर उठते समय पूरक और स्थिर अवस्था में शांत वक्षीय श्वास रखें; हनुमानासन में प्रत्येक रेचक पर जंघा व पेल्विस का तनाव ढीला छोड़ें।",
          roundsCounterpose:
            "चक्रासन के 15–30 सेकंड के 2–3 प्रयास तथा हनुमानासन में दोनों ओर 5–8 श्वास रुकें। तुरंत बाद सुप्त पवनमुक्तासन, सौम्य पश्चिमोत्तानासन (प्रति-आसन) और शवासन करें।",
          awareness:
            "स्वाधिष्ठान, मणिपूर और अनाहत चक्रों से होकर सुषुम्ना के संपूर्ण धनुषाकार प्राण विस्तार पर ध्यान रखें।",
          benefitsContra:
            "कंधों के 180 डिग्री खुलापन, मेरु यौवन और तंत्रिका-अंतःस्रावी स्फूर्ति का शिखर अभ्यास है। कमर या कलाई की चोट में वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S6_STEP2_MAYURASANA_VRISCHIKASANA,
        pathId: FITNESS_PATH_IDS.YOGA_ASANA_ADVANCED,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S4_STEP6_BAKASANA_SANTOLANASANA,
        requiresMasteryOfPrerequisite: true,
        stepOrder: 2,
        slug: "advanced-arm-levers-mayurasana-vrischikasana",
        discipline: "YOGA",
        yogaSubModule: "ASANA",
        style: "Classical Hatha",
        category: "Advanced Arm Balances",
        practiceGroup: "Advanced Asanas",
        difficulty: "ADVANCED",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 28,
        sanskritOrAltName: "ब्रह्मचर्यासन, मयूरासन, अष्टावक्रासन एवं वृश्चिकासन • Peacock, L-Sit & Scorpion Levers",
        titleEn: "Advanced Arm Levers: Brahmacharyasana, Mayurasana, Astavakrasana & Vrischikasana",
        titleHi: "उच्च बाहु लीवर: ब्रह्मचर्यासन, मयूरासन, अष्टावक्रासन एवं वृश्चिकासन",
        subtitleEn:
          "Prerequisite-gated arm-balance pinnacle: master L-sit hip compression, solar-plexus Peacock lever, rotational Eight-Angle balance, and forearm Scorpion.",
        subtitleHi:
          "बकासन-संतोलनासन सिद्धि के बाद खुलने वाले उच्च हस्त-संतुलन: ब्रह्मचर्यासन, जठराग्नि-वर्धक मयूरासन, अष्टावक्रासन एवं वृश्चिकासन।",
        youtubeVideoId: "qk12UrjmEoI",
        targetMusclesPrimary: ["shoulders", "forearms_wrists", "core", "arms", "upper_back"],
        targetMusclesSecondary: ["hip_flexors", "glutes", "lower_back", "quads", "chest"],
        targetOrgans: ["digestive", "brain_nervous", "adrenal_endocrine", "heart_circulation", "spine_chakra"],
        targetChakras: ["manipura", "vishuddhi", "ajna"],
        contraindicationsEn: [
          "Requires prior mastery of Bakasana & Santolanasana. Strictly contraindicated in hypertension, heart disease, hernia, peptic ulcer, wrist/elbow/shoulder injury, cervical pathology, glaucoma, or pregnancy.",
          "Practice Mayurasana ONLY on an empty stomach, and rehearse Vrischikasana near a clear wall with confident forearm press before free-space attempts.",
        ],
        contraindicationsHi: [
          "इसके अभ्यास से पूर्व बकासन एवं संतोलनासन की सिद्धि अनिवार्य है। उच्च रक्तचाप, हृदय रोग, हर्निया, अल्सर, कलाई/कोहनी चोट, ग्लूकोमा या गर्भावस्था में पूर्णतः वर्जित।",
          "मयूरासन केवल खाली पेट करें और वृश्चिकासन का प्रारंभिक अभ्यास दीवार की सुरक्षा दूरी पर ही करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["freestanding-handstand-balance", "chest-to-wall-handstand-alignment"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "1) Brahmacharyasana (Celibate's L-Sit): seated between palms, depress scapulae and compress hip flexors/quads to float straight legs and pelvis cleanly off the mat. 2) Astavakrasana: hook one thigh high over the same-side tricep, lock ankles, hinge chest forward into Chaturanga arms, and extend hooked legs sideways. 3) Mayurasana (Peacock): kneel, place palms flat with fingers pointing backward toward feet (or slightly outward to relieve wrists), bring elbows snugly together against the soft abdomen flanking the navel, brace the abdominal wall firmly against the elbows (do not drop onto relaxed organs), lean crown forward as a counterweight, and float straight legs horizontally parallel to the floor. 4) Vrischikasana (Forearm Scorpion): from stable Pincha Mayurasana forearm balance, press forearms fiercely down to lift head forward/upward while bending knees toward the crown through thoracic—not lumbar—extension.",
          cues: [
            "In Mayurasana, firm abdominal co-contraction creates a solid fulcrum over the elbows without bruising viscera.",
            "In Vrischikasana, keep elbows strictly shoulder-width (use a yoga strap loop above elbows while training).",
          ],
          breathing:
            "Inhale to set the base, exhale or hold a brief natural breath while shifting onto the balance fulcrum in Mayurasana (5–12 seconds), and maintain calm shallow thoracic breathing in Brahmacharyasana, Astavakrasana, and Vrischikasana.",
          roundsCounterpose:
            "Limit high-intensity levers to 2–3 crisp, fresh attempts per posture with full wrist counter-stretches, Balasana decompression after Vrischikasana, and 3 minutes in Shavasana.",
          awareness:
            "Focus blazing pranic concentration at Manipura in Mayurasana/Brahmacharyasana and integrated Vishuddhi-Ajna equilibrium in Vrischikasana.",
          benefitsContra:
            "Stimulates intra-abdominal hepatic/pancreatic circulation powerfully, builds elite straight- and bent-arm bodyweight leverage, and bridges classical Hatha mastery with advanced Calisthenics hand-balancing.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "1) ब्रह्मचर्यासन: हथेलियों को कूल्हों के बगल में दबाकर स्कैपुला नीचे धकेलें और सीधे पैरों व नितंबों को हवा में उठाएँ (L-Sit)। 2) अष्टावक्रासन: एक पैर कंधे/भुजा के ऊपर फँसाकर टखने लॉक करें और चतुरंग भुजाओं पर तिरछा संतुलन साधें। 3) मयूरासन: घुटनों के बल बैठकर हथेलियाँ उंगलियाँ पीछे की ओर रखते हुए टिकाएँ, दोनों कोहनियाँ नाभि के दोनों ओर सटाएँ, उदर की मांसपेशियों को सक्रिय (हल्का दृढ़) रखकर आगे झुकें और सीधे पैरों को फर्श के समानांतर क्षैतिज उठाएँ। 4) वृश्चिकासन: अग्रबाहु संतुलन (पिंच मयूरासन) में कोहनियों से ज़मीन को मज़बूती से दबाते हुए सिर ऊपर उठाएँ और वक्षीय विस्तार के साथ घुटनों को मोड़कर पंजों को सिर की ओर लाएँ।",
          cues: [
            "मयूरासन में पेट को बिल्कुल ढीला छोड़ने के बजाय सक्रिय कोर-सहायता रखें।",
            "वृश्चिकासन में कोहनियाँ फैलने से रोकने के लिए प्रारंभ में योग स्ट्रैप का उपयोग लाभकारी है।",
          ],
          breathing:
            "मयूरासन के संक्षिप्त संतुलन (5–12 सेकंड) में सहज ठहराव या सूक्ष्म वक्षीय श्वास तथा अन्य संतुलनों में शांत नियंत्रित श्वास रखें।",
          roundsCounterpose:
            "ताज़गी की अवस्था में प्रत्येक आसन के केवल 2–3 गुणवत्तापूर्ण प्रयास करें; तुरंत बाद कलाइयों को विश्राम, बालासन और शवासन करें।",
          awareness:
            "मयूरासन में मणिपूर जठराग्नि केंद्र और वृश्चिकासन में आज्ञा-विशुद्धि संतुलन पर अडिग एकाग्रता रखें।",
          benefitsContra:
            "पाचन अंगों में तीव्र रक्त-शोधन संचार तथा असाधारण बाहु-कोर सामर्थ्य प्रदान करता है। हर्निया, अल्सर व उच्च रक्तचाप में वर्जित।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S6_STEP3_MAHA_MUDRA_SEALS,
        pathId: FITNESS_PATH_IDS.YOGA_MUDRA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S5_STEP3_MAHA_BANDHA,
        requiresMasteryOfPrerequisite: true,
        stepOrder: 4,
        slug: "bandha-and-adhara-mudras-maha-mudra-bheda-vedha",
        discipline: "YOGA",
        yogaSubModule: "MUDRA",
        style: "Tantric Mudra & Bandha",
        category: "Advanced Pranic Seals",
        practiceGroup: "Bandha & Adhara Mudras",
        difficulty: "ADVANCED",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 24,
        sanskritOrAltName: "महामुद्रा, महाभेद, महावेध एवं अश्विनी मुद्रा • Great Tantric Bandha-Integrated Seals",
        titleEn: "Bandha & Adhara Mudras: Maha Mudra, Maha Bheda, Maha Vedha & Ashwini Mudra",
        titleHi: "बंध एवं आधार मुद्राएँ: महामुद्रा, महाभेद, महावेध एवं अश्विनी मुद्रा",
        subtitleEn:
          "Prerequisite-gated culmination of Hatha-Tantric sadhana: unite Asana, Pranayama, Khechari, Shambhavi, and triple Bandhas to channel prana straight up Sushumna.",
        subtitleHi:
          "महाबंध सिद्धि के पश्चात खुलने वाली सर्वोच्च तांत्रिक मुद्राएँ: आसन, कुंभक, खेचरी, शाम्भवी और त्रय बंधों के संगम से सुषुम्ना प्राण जागरण।",
        youtubeVideoId: "52TOhE94fEg",
        targetMusclesPrimary: ["core", "hamstrings", "neck_traps"],
        targetMusclesSecondary: ["lower_back", "upper_back", "shoulders", "hip_flexors"],
        targetOrgans: ["spine_chakra", "brain_nervous", "thyroid", "digestive", "adrenal_endocrine"],
        targetChakras: ["mooladhara", "manipura", "vishuddhi", "ajna", "sushumna_nadi"],
        contraindicationsEn: [
          "HARD PREREQUISITE: Requires solid mastery of Maha Bandha on an empty stomach.",
          "Strictly contraindicated in hypertension, heart disease, stroke/epilepsy, glaucoma, hernia, acute sciatica, ulcer, active hemorrhoids (for vigorous Vedha tapping), menstruation, or pregnancy.",
        ],
        contraindicationsHi: [
          "अनिवार्य पूर्व-शर्त: महाबंध की पूर्ण सिद्धि और खाली पेट होना अनिवार्य है।",
          "उच्च रक्तचाप, हृदय रोग, ग्लूकोमा, मिर्गी, हर्निया, अल्सर, तीव्र साइटिका, मासिक धर्म या गर्भावस्था में पूर्णतः वर्जित।",
        ],
        counterposeSlug: "meditation-asanas-and-hasta-mudras",
        complementarySlugs: ["maha-bandha-the-great-triple-lock", "mana-and-kaya-mudras-shambhavi-khechari-prana"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Warm up the pelvic base with 10 rhythmic contractions of Ashwini Mudra (isolated anal sphincter contraction/release distinct from perineal Moola Bandha). 1) Maha Mudra: sit with left heel tucked firmly against the perineal Mooladhara point and right leg extended straight; clasp the right big toe (or shin/strap so spine stays long, never hunched), apply Khechari, inhale deeply into the chest, engage Jalandhara + Moola Bandha + Shambhavi Drishti during Antar Kumbhaka, rotate awareness Mooladhara → Vishuddhi → Ajna, release Shambhavi/Moola/Jalandhara, and exhale slowly. Repeat equally with right heel at perineum and left leg extended. 2) Maha Bheda Mudra: in the same asymmetrical posture, exhale completely and apply full Maha Bandha (Jalandhara + Uddiyana + Moola) on Bahir Kumbhaka. 3) Maha Vedha Mudra: in Padmasana with Antar Kumbhaka + Jalandhara/Moola, press palms beside hips to lift the lotus seat slightly and tap the padded mat very gently 3 times before releasing locks cleanly.",
          cues: [
            "Keep the spine long and arms straight in Maha Mudra—it is a vertical pranic seal, NOT a collapsed forward bend.",
            "In Maha Vedha, keep the cushioned pelvic tap extremely gentle—never jar the coccyx or spine.",
          ],
          breathing:
            "Maha Mudra and Maha Vedha utilize comfortable Antar Kumbhaka (6–10 seconds); Maha Bheda utilizes Bahir Kumbhaka with triple Maha Bandha—always release locks completely before breathing.",
          roundsCounterpose:
            "Practice 3 calm rounds on the left side and 3 rounds on the right side for Maha Mudra / Maha Bheda, followed by 3 gentle rounds of Maha Vedha and 5–10 minutes of silent Dhyana.",
          awareness:
            "Track prana ascending like a unified column of light from Mooladhara through Manipura and Vishuddhi to pierce Ajna along Sushumna Nadi.",
          benefitsContra:
            "Synthesizes every previous stage of Asana, Pranayama, Mudra, and Bandha into one supreme neuro-pranic practice praised across classical Hatha texts.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "प्रारंभ में अश्विनी मुद्रा (गुदा संकोच-विस्तार की 10 शांत आवृत्तियाँ) करें। 1) महामुद्रा: बाईं एड़ी मूलाधार पर टिकाएँ और दायाँ पैर सीधा फैलाकर रीढ़ लंबी रखते हुए पैर का अंगूठा पकड़ें (पीठ को झुकाएँ नहीं, भुजाएँ सीधी रहें); खेचरी लगाकर गहरा पूरक करें, अंतर्कुंभक में जालंधर व मूल बंध तथा शाम्भवी दृष्टि लगाएँ, चेतना को मूलाधार → विशुद्धि → आज्ञा में घुमाएँ और बंध खोलकर धीमा रेचक करें (दोनों पैरों से समान अभ्यास)। 2) महाभेद मुद्रा: इसी आसन में पूर्ण रेचक कर बहिर्कुंभक में महाबंध (तीनों बंध) लगाएँ। 3) महावेध मुद्रा: पद्मासन में अंतर्कुंभक व जालंधर-मूल बंध के साथ हथेलियों से उठकर गद्देदार मैट पर नितंबों का 3 बार अत्यंत कोमल स्पर्श-आघात करें और बंध खोलकर रेचक करें।",
          cues: [
            "महामुद्रा आगे झुकने का व्यायाम नहीं, अपितु सीधी रीढ़ के साथ सुषुम्ना प्राण-सीलिंग मुद्रा है।",
            "महावेध में आघात अत्यंत सौम्य व गद्देदार मैट पर ही हो; मेरुदंड को झटका कभी न लगे।",
          ],
          breathing:
            "महामुद्रा व महावेध में सहज अंतर्कुंभक तथा महाभेद में बहिर्कुंभक—श्वास लेने या छोड़ने से पूर्व सदैव बंधों को पूर्णतः मुक्त करें।",
          roundsCounterpose:
            "बाईं और दाईं दोनों ओर 3–3 शांत चक्र करें और अंत में 5–10 मिनट निश्चल ध्यान में बैठें।",
          awareness:
            "इड़ा व पिंगला के शांत होकर सुषुम्ना नाड़ी के मध्य मूलाधार से आज्ञा चक्र तक अखंड प्राण-स्तंभ के जागरण पर ध्यान टिकाएँ।",
          benefitsContra:
            "हठ योग प्रदीपिका एवं घेरण्ड संहिता में वर्णित सर्वोच्च प्राण-जागरण मुद्राएँ जो आसन, प्राणायाम, मुद्रा व बंध की संपूर्ण साधना को एकीकृत करती हैं।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.MED_STEP2_PRATYAHARA_STILLNESS,
        pathId: FITNESS_PATH_IDS.YOGA_MEDITATION,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S2_STEP6_MEDITATION_SEATS,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 2,
        slug: "pratyahara-stillness-kayasthairya-and-antar-mouna",
        discipline: "YOGA",
        yogaSubModule: "MEDITATION",
        style: "Raja Yoga Pratyahara",
        category: "Stillness & Witness Silence",
        practiceGroup: "Dhyana (Meditation Practices)",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 20,
        sanskritOrAltName: "कायस्थैर्य एवं अंतर्मौन • Immovable Body Stillness & Inner Witness Silence",
        titleEn: "Pratyahara Stillness: Kayasthairya & Antar Mouna (Witness Silence)",
        titleHi: "प्रत्याहार स्थिरता: कायस्थैर्य एवं अंतर्मौन (साक्षी मौन साधना)",
        subtitleEn:
          "Dissolve neuromuscular fidgeting through pyramid-locked Kayasthairya body stillness and cultivate non-reactive Antar Mouna witness observation of sensory impressions and spontaneous thoughts.",
        subtitleHi:
          "कायस्थैर्य द्वारा शरीर की पूर्ण निश्चलता स्थापित करें और अंतर्मौन के साक्षी भाव से बाह्य संवेदनाओं व स्वतः उठते विचारों का निर्लिप्त निरीक्षण करें।",
        youtubeVideoId: "inpok4MKVLM",
        targetMusclesPrimary: ["lower_back", "hip_flexors"],
        targetMusclesSecondary: ["core", "upper_back", "neck_traps"],
        targetOrgans: ["brain_nervous", "adrenal_endocrine", "heart_circulation", "spine_chakra"],
        targetChakras: ["mooladhara", "anahata", "ajna", "sushumna_nadi"],
        contraindicationsEn: [
          "Support the sit-bones on a firm cushion if knee or lumbar tension distracts from effortless stillness.",
          "In clinical trauma or acute dissociative anxiety, remain anchored in open sensory Stage 1 Antar Mouna (external sounds) rather than prolonged eyes-closed withdrawal.",
        ],
        contraindicationsHi: [
          "घुटने या कमर में तनाव होने पर कुशन पर बैठें ताकि कायस्थैर्य बिना शारीरिक कष्ट के सधे।",
          "तीव्र मानसिक घबराहट की स्थिति में आँखें बंद कर गहरे अंतर्मुखी चरण के बजाय बाह्य ध्वनियों के सहज साक्षी चरण तक सीमित रहें।",
        ],
        counterposeSlug: "prarambhik-sthiti-pawanmuktasana-part-1-joint-awakening",
        complementarySlugs: [
          "meditation-asanas-and-hasta-mudras",
          "hridaya-yoni-and-shanmukhi-pratyahara-mudras",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Part A — Kayasthairya (Total Body Stillness): Settle into Siddhasana, Padmasana, or cushioned Sukhasana with hands in Chin or Jnana Mudra. Visualize your seated body as a three-sided stone pyramid—left knee, right knee, and Mooladhara base forming an unshakable foundation, crown rising lightly to the apex. Resolve gently not to scratch, shift, or swallow unnecessarily for 10 minutes as sensory motor impulses quiet down. Part B — Antar Mouna (Stages 1–3): With eyes closed, spend 4 minutes passively listening to external sounds like a wide-angle microphone without naming or judging them; next shift attention inside the Chidakasha (dark frontal mind-screen) and watch spontaneous thoughts arise, linger, and pass on their own without suppression or engagement.",
          cues: [
            "Do not fight thoughts—fighting a thought feeds it; simply label 'thinking' neutrally as an uninvolved witness (Drashta).",
            "Notice how physical immobility in Kayasthairya automatically slows mental restlessness within five minutes.",
          ],
          breathing:
            "Leave the breath completely natural and unmanipulated; watch how breathing spontaneously grows subtle and quiet as body movement ceases.",
          roundsCounterpose:
            "Practice 15 to 20 minutes daily (8 minutes Kayasthairya + 10 minutes Antar Mouna), concluding with warm Palming over the eyes and gentle ankle/knee mobilization.",
          awareness:
            "Transition smoothly from pyramid-grounded Mooladhara stability to detached Drashta witness clarity inside Chidakasha at Ajna Chakra.",
          benefitsContra:
            "Exhausts subconscious mental vasanas safely without repression, lowers sympathetic arousal, and builds the stable Pratyahara bridge required before Soham and Chakra Dhyana.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "भाग क — कायस्थैर्य: सिद्धासन, पद्मासन या सुखासन में चिन्/ज्ञान मुद्रा धारण कर बैठें। अपने आसनस्थ शरीर को एक अचल पिरामिड या पर्वत के रूप में अनुभव करें—दोनों घुटने और मूलाधार आधार तथा सिर का शिखर शीर्ष। 10 मिनट तक शरीर को बिना हिलाए पूर्णतः निश्चल रखने का शांत संकल्प लें। भाग ख — अंतर्मौन (चरण 1–3): प्रथम 4 मिनट बाहर की समस्त ध्वनियों को बिना किसी विश्लेषण या प्रतिक्रिया के तटस्थ साक्षी होकर सुनें; तत्पश्चात चेतना को भ्रूमध्य के पीछे चिदाकाश में लाकर स्वतः उठने वाले विचारों को बिना दबाए और बिना उनमें उलझे आकाश में तैरते बादलों की भाँति आते-जाते देखें।",
          cues: [
            "विचारों से लड़ें नहीं—केवल तटस्थ 'द्रष्टा' बनकर उन्हें देखें, वे स्वतः शांत हो जाएँगे।",
            "शरीर जितना निश्चल होगा, प्राण और मन उतना ही शीघ्र स्थिर होंगे।",
          ],
          breathing:
            "श्वास में कोई कृत्रिम परिवर्तन न करें; कायस्थैर्य सधते ही श्वास स्वतः सूक्ष्म और शांत हो जाती है।",
          roundsCounterpose:
            "प्रतिदिन 15 से 20 मिनट अभ्यास करें और अंत में हथेलियों को रगड़कर पामिंग करते हुए धीरे से आँखें खोलें।",
          awareness:
            "मूलाधार की पर्वतवत् स्थिरता से आज्ञा चक्र (चिदाकाश) के निर्मल साक्षी भाव में विश्राम करें।",
          benefitsContra:
            "अवचेतन मानसिक तनाव को बिना दमन के विसर्जित करता है तथा सोहम् व चक्र ध्यान के लिए अडिग प्रत्याहार तैयार करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.MED_STEP3_SOHAM_CHAKRA_DHYANA,
        pathId: FITNESS_PATH_IDS.YOGA_MEDITATION,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S3_STEP1_NADI_SHODHANA_1_2,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 3,
        slug: "soham-ajapa-japa-and-sushumna-chakra-dhyana",
        discipline: "YOGA",
        yogaSubModule: "MEDITATION",
        style: "Tantric & Raja Dhyana",
        category: "Ajapa Japa & Chakra Meditation",
        practiceGroup: "Dhyana (Meditation Practices)",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 25,
        sanskritOrAltName: "सोहम् अजपा जप एवं सुषुम्ना सप्त-चक्र ध्यान • Psychic Breath Mantra & Chakra Dhyana",
        titleEn: "Soham Ajapa Japa & Sushumna Chakra Dhyana (7-Chakra Meditation)",
        titleHi: "सोहम् अजपा जप एवं सुषुम्ना चक्र ध्यान (सप्त-चक्र प्राण ध्यान)",
        subtitleEn:
          "Synchronize the spontaneous breath mantra 'So-Ham' along the spinal Sushumna passage and illuminate each neuro-pranic Chakra lotus from Mooladhara up to Sahasrara.",
        subtitleHi:
          "मेरुदंड की सुषुम्ना नाड़ी में स्वाभाविक श्वास-मंत्र 'सोऽहम्' का अजपा जप करें तथा मूलाधार से सहस्रार तक सप्त चक्रों में सजग ध्यान स्थापित करें।",
        youtubeVideoId: "O-6f5wQXSu8",
        targetMusclesPrimary: ["lower_back", "core"],
        targetMusclesSecondary: ["hip_flexors", "upper_back", "neck_traps"],
        targetOrgans: ["brain_nervous", "spine_chakra", "heart_circulation", "thyroid", "adrenal_endocrine"],
        targetChakras: [
          "mooladhara",
          "swadhisthana",
          "manipura",
          "anahata",
          "vishuddhi",
          "ajna",
          "sahasrara",
          "sushumna_nadi",
        ],
        contraindicationsEn: [
          "Keep breath awareness feather-light and effortless—do not force hyperventilation or strain the eyes upward toward Ajna.",
          "Conclude every deep Chakra Dhyana session by grounding awareness briefly back down to Anahata and physical breath before standing.",
        ],
        contraindicationsHi: [
          "सोहम् श्वास एवं चक्र ध्यान अत्यंत सहज रखें; भ्रूमध्य पर अनावश्यक नेत्र तनाव न डालें।",
          "ध्यान समाप्त करते समय चेतना को अनाहत हृदय एवं भौतिक शरीर के स्पर्श में सहज लौटाकर ही उठें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: [
          "nadi-shodhana-pranayama-techniques-1-and-2",
          "mana-and-kaya-mudras-shambhavi-khechari-prana",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Sit immobile in Kayasthairya with gentle Ujjayi whisper and soft Khechari tongue placement. Phase 1 — Soham Ajapa Japa: Locate the central spinal psychic passage (Sushumna) running from Mooladhara at the perineal base to Ajna at the top of the spinal cord. On every natural inhalation, trace a luminous silver-white stream ascending from Mooladhara to Ajna vibrating silently with the spontaneous sound 'Sooo'; on every exhalation, trace the stream descending smoothly from Ajna back to Mooladhara vibrating 'Hammm'. Phase 2 — Chakra Dhyana: Pause mentally for 5–7 breaths at each kshetram/spinal center in ascending order—Mooladhara (earth stability) → Swadhisthana (fluid ease) → Manipura (golden vitality) → Anahata (expansive heart silence) → Vishuddhi (spacious purification) → Ajna (witness light) → resting effortlessly in Sahasrara crown stillness.",
          cues: [
            "Ajapa Japa is 'unrepeated repetition'—listen to the breath's own natural So-Ham cadence rather than chanting mechanically.",
            "Keep the ascending/descending Sushumna thread thin, luminous, and unbroken.",
          ],
          breathing:
            "Soft, continuous Ujjayi or natural silent nasal breath (~6 seconds ascending 'So', ~6 seconds descending 'Ham') with zero forced retention.",
          roundsCounterpose:
            "Practice 27 unbroken rounds of Soham along Sushumna followed by 10–12 minutes of ascending Chakra Dhyana and silent Sahasrara/Anahata absorption.",
          awareness:
            "Unite breath, mantra ('So-Ham'), and luminous Sushumna axis across all seven Chakras into effortless meditative absorption (Dhyana).",
          benefitsContra:
            "Integrates autonomic nervous balance across every spinal plexus, deepens alpha/theta coherence, and represents the meditative heart of the Yoga curriculum.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "कायस्थैर्य की निश्चल बैठक में अत्यंत सूक्ष्म उज्जायी श्वास और सरल खेचरी धारण करें। चरण 1 — सोहम् अजपा जप: मेरुदंड के मध्य मूलाधार से आज्ञा चक्र तक फैले केंद्रीय सुषुम्ना पथ का बोध करें। प्रत्येक पूरक के साथ मूलाधार से आज्ञा चक्र तक ऊपर उठती रजत-श्वेत प्राण धारा में स्वाभाविक ध्वनि 'सोऽऽऽ' का मानसिक श्रवण करें, और प्रत्येक रेचक के साथ आज्ञा से मूलाधार तक उतरती धारा में 'हम्ऽऽ' का अनुभव करें। चरण 2 — सप्त-चक्र ध्यान: क्रमशः मूलाधार → स्वाधिष्ठान → मणिपूर → अनाहत → विशुद्धि → आज्ञा चक्र पर 5–7 शांत श्वास रुकते हुए अंत में सहस्रार के निश्चल मौन आकाश में विश्राम करें।",
          cues: [
            "अजपा जप यांत्रिक रटन नहीं, अपितु श्वास की अपनी ही सहज 'सो-हम्' ध्वनि का साक्षी श्रवण है।",
            "सुषुम्ना में प्राण की रेखा को अखंड और शांत प्रकाश-तंतु के रूप में अनुभव करें।",
          ],
          breathing:
            "कोमल उज्जायी या शांत स्वाभाविक श्वास (आरोहण 'सो', अवरोहण 'हम्')—बिना किसी बलपूर्वक कुंभक के।",
          roundsCounterpose:
            "सुषुम्ना में सोहम् के 27 सजग चक्र तथा 10–12 मिनट सप्त-चक्र ध्यान एवं मौन विश्राम करें।",
          awareness:
            "श्वास, मंत्र (सोहम्) और सुषुम्ना के सप्त चक्रों के एकत्व से सहज निर्विचार ध्यान (ध्यान योग) में ठहरें।",
          benefitsContra:
            "समस्त मेरु तंत्रिका जालों (प्लेक्सस) व अंतःस्रावी अक्ष को शांत-संतुलित कर गहन आध्यात्मिक स्पष्टता प्रदान करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.S6_STEP4_SHATKARMA_THEORY,
        pathId: FITNESS_PATH_IDS.YOGA_MEDITATION,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.S3_STEP4_TRATAKA_JALA_NETI,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 4,
        slug: "classical-shatkarma-reference-study-dhauti-nauli-basti",
        discipline: "YOGA",
        yogaSubModule: "MEDITATION",
        style: "Classical Shatkarma Theory",
        category: "Traditional Purification Study",
        practiceGroup: "Classical Shatkarma Theory",
        difficulty: "ADVANCED",
        supervisionLevel: "IN_PERSON_GURU_ONLY",
        durationMinutes: 20,
        sanskritOrAltName: "षट्कर्म शास्त्रीय अध्ययन (धौति, नौलि एवं बस्ति) • Reference Study Only — Guru Supervision Required",
        titleEn: "Classical Shatkarma Reference Study (Dhauti, Nauli & Basti — Purification Theory)",
        titleHi: "शास्त्रीय षट्कर्म संदर्भ अध्ययन (धौति, नौलि एवं बस्ति — सैद्धांतिक विवेचन)",
        subtitleEn:
          "Educational study of the six traditional Hatha Yoga purification groups (Neti, Dhauti, Nauli, Basti, Kapalbhati, Trataka)—strictly read-only without self-practice logging.",
        subtitleHi:
          "हठ योग के छह शोधन कर्मों (विशेषतः धौति, नौलि, शंखप्रक्षालन व बस्ति) का शैक्षणिक अध्ययन—बिना प्रत्यक्ष गुरु के स्व-अभ्यास पूर्णतः वर्जित।",
        youtubeVideoId: "LpDHvxqb7k8",
        targetMusclesPrimary: ["core"],
        targetMusclesSecondary: ["hip_flexors", "lower_back"],
        targetOrgans: ["digestive", "lungs_respiratory", "adrenal_endocrine", "brain_nervous"],
        targetChakras: ["manipura", "swadhisthana", "vishuddhi", "ajna"],
        contraindicationsEn: [
          "THEORY & REFERENCE STUDY ONLY (IN_PERSON_GURU_ONLY): Do NOT attempt Vaman/Vastra/Danda Dhauti, Sutra Neti, Shankhaprakshalana, Nauli, or Basti via video or online text.",
          "Improper self-execution of invasive Shatkarmas risks electrolyte imbalance, esophageal/mucosal trauma, vagal syncope, or visceral injury; study here strictly for curriculum literacy.",
        ],
        contraindicationsHi: [
          "केवल सैद्धांतिक एवं शैक्षणिक अध्ययन (प्रत्यक्ष गुरु निर्देशन अनिवार्य): वस्त्र/दंड/वमन धौति, सूत्र नेति, शंखप्रक्षालन, नौलि या बस्ति का वीडियो देखकर स्वयं अभ्यास कदापि न करें।",
          "योग्य गुरु व चिकित्सकीय देखरेख के बिना इन आंतरिक शोधन क्रियाओं का प्रयास इलेक्ट्रोलाइट असंतुलन या आंतरिक अंगों को क्षति पहुँचा सकता है।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: ["trataka-and-jala-neti-hygiene-guide"],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "EDUCATIONAL OVERVIEW ONLY: Classical texts (Hatha Yoga Pradipika 2.21–38 & Gheranda Samhita Ch. 1) prescribe Shatkarmas when excess Kapha or Pitta/ama obstructs pranic balance prior to advanced Pranayama. The six categories comprise: 1) Neti (nasal cleansing—gentle isotonic Jala Neti vs. guru-supervised Sutra catheter Neti), 2) Dhauti (alimentary cleansing—Kunjal/Vaman saline regurgitation, Vastra gauze Dhauti, and Shankhaprakshalana full-tract saline wash paired with 5 specific asanas and strict Khichdi restoration diet), 3) Nauli (advanced rectus abdominis isolation & churning built atop mastered Uddiyana Bandha: Madhyama, Vama, and Dakshina Nauli), 4) Basti (classical colonic hydro-vacuum kriya), 5) Kapalbhati (respiratory/frontal cleansing), and 6) Trataka (concentrated gazing).",
          cues: [
            "This module is locked to Reference & Theory Study Only—active self-practice logging is disabled by studio safety architecture.",
            "Safe daily home hygiene is already covered through Stage 3 Trataka, Stage 5 Agnisara/Kapalbhati, and sterile isotonic Jala Neti.",
          ],
          breathing:
            "In classical theory, Nauli and Jala Basti rely on mastered Bahir Kumbhaka vacuum control derived from Uddiyana Bandha, whereas Kapalbhati utilizes rhythmic active exhalations.",
          roundsCounterpose:
            "Traditional residential ashrams schedule major gastrointestinal kriyas like Shankhaprakshalana seasonally (at climate transitions) followed by mandatory 45-minute Shavasana (without sleeping) and special bland ghee-khichdi mucosal recovery protocols.",
          awareness:
            "Understand how classical Hatha physiology maps Kapha/mucus clearance to Vishuddhi & Ajna clarity, Pitta/bile balance to Manipura, and Vata/apana regulation to Swadhisthana & Mooladhara.",
          benefitsContra:
            "Completes your theoretical understanding of the 6-stage Hatha-Tantric curriculum while upholding modern clinical safety boundaries: invasive internal kriyas belong exclusively in qualified residential guru/medical supervision.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "केवल शैक्षणिक एवं सैद्धांतिक अध्ययन: हठ योग प्रदीपिका एवं घेरण्ड संहिता में त्रिदोष (विशेषतः कफ व मेद/आमावरोध) के शोधन हेतु छह षट्कर्मों का वर्णन है—1) नेति (जल नेति एवं गुरु-निर्देशित सूत्र नेति), 2) धौति (कुंजल/वमन, वस्त्र धौति तथा पाँच विशेष आसनों व खिचड़ी पथ्य नियम सहित पूर्ण आहार-नाल प्रक्षालन 'शंखप्रक्षालन'), 3) नौलि (उड्डीयान बंध की पूर्ण सिद्धि के बाद रेक्टस एब्डोमिनिस पेशियों का मध्यमा, वामा व दक्षिणा मंथन), 4) बस्ति (पारंपरिक बृहदांत्र शोधन), 5) कपालभाति तथा 6) त्राटक।",
          cues: [
            "यह अध्याय केवल शास्त्रीय ज्ञान एवं पाठ्यक्रम पूर्णता हेतु पठन-मात्र है—स्व-अभ्यास लॉगिंग सुरक्षा कारणों से बंद रखी गई है।",
            "घर पर सुरक्षित दैनिक शोधन हेतु त्राटक, अग्निसार व कपालभाति पर्याप्त हैं।",
          ],
          breathing:
            "सैद्धांतिक रूप से नौलि व बस्ति उड्डीयान बंध के बहिर्कुंभक निर्वात नियंत्रण पर आधारित होती हैं।",
          roundsCounterpose:
            "पारंपरिक आश्रमों में शंखप्रक्षालन जैसी गहन क्रियाएँ ऋतु-संधि काल में प्रत्यक्ष गुरु-निरीक्षण, 45 मिनट जाग्रत विश्राम तथा विशेष घृत-खिचड़ी आहार नियम के साथ ही कराई जाती हैं।",
          awareness:
            "मणिपूर (पित्त/अग्नि), विशुद्धि-आज्ञा (कफ/नाड़ी निर्मलता) एवं मूलाधार-स्वाधिष्ठान (वात/अपान संतुलन) के शास्त्रीय संबंध को समझें।",
          benefitsContra:
            "हठ योग के संपूर्ण षट्कर्म विज्ञान की प्रामाणिक सैद्धांतिक समझ प्रदान करता है तथा बिना प्रत्यक्ष गुरु के जोखिमपूर्ण आंतरिक प्रयोगों से साधक की रक्षा करता है।",
        }),
      },

      // ======================================================================
      // CALISTHENICS SKILL TREE: SCAPULAR FOUNDATION TO FREESTANDING HANDSTAND (4 Steps)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_1_HOLLOW,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_SKILL_TREE,
        primaryPrerequisiteId: null,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 1,
        slug: "scapular-pushups-and-hollow-body-hold",
        discipline: "CALISTHENICS",
        yogaSubModule: null,
        style: "Bodyweight Skill",
        category: "Spine & Core",
        practiceGroup: "Calisthenics Skill Tree",
        difficulty: "BEGINNER",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 15,
        sanskritOrAltName: "स्कैपुलर पुश-अप्स एवं हॉलो बॉडी होल्ड • Primary Line Control",
        titleEn: "Scapular Push-Ups & Hollow Body Hold",
        titleHi: "स्कैपुलर पुश-अप्स एवं हॉलो बॉडी होल्ड — प्राथमिक लाइन नियंत्रण",
        subtitleEn:
          "Eliminate energy leaks: lock posterior pelvic tilt and master straight-arm scapular protraction before loading overhead skills.",
        subtitleHi:
          "हैंडस्टैंड की प्रथम शर्त: सीधी भुजाओं से स्कैपुला नियंत्रण और कमर को फर्श से चिपकाकर हॉलो बॉडी कोर तनाव सिद्ध करें।",
        youtubeVideoId: "uZqTUwq96iU",
        targetMusclesPrimary: ["core", "shoulders", "chest", "hip_flexors"],
        targetMusclesSecondary: ["arms", "forearms_wrists", "quads", "upper_back"],
        targetOrgans: ["digestive", "spine_chakra", "lungs_respiratory"],
        targetChakras: ["manipura"],
        contraindicationsEn: [
          "Bend knees into a tucked hollow hold immediately if your lumbar spine arches off the mat.",
          "Warm up wrists thoroughly before straight-arm plank loading.",
        ],
        contraindicationsHi: [
          "यदि निचली कमर मैट से ऊपर उठने लगे तो तुरंत घुटने मोड़कर (टक्ड हॉलो) अभ्यास करें।",
          "प्लैंक से पूर्व कलाइयों का सूक्ष्म वॉर्म-अप अवश्य करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: [
          "bakasana-and-santolanasana-balances",
          "pawanmuktasana-part-2-digestive-abdominal-group",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Part A — Scapular Push-Ups: Assume a high plank (Santolanasana alignment) with hands beneath shoulders and elbows locked 100% straight. Without bending your arms, glide the chest smoothly down between shoulder blades (retraction), then press the floor fiercely away to dome the upper thoracic back (protraction). Part B — Hollow Body Hold: Lie supine, flatten the lumbar spine completely onto the mat via posterior pelvic tilt, curl shoulder blades off the floor, and extend legs and overhead arms only as low as total lower-back contact remains unbroken.",
          cues: [
            "Zero daylight beneath your lower back during every second of the Hollow Body Hold.",
            "Squeeze inner thighs together and point toes cleanly to unify full-body line tension.",
          ],
          breathing:
            "Breathe rhythmically into the lateral ribs while keeping transverse abdominals braced—never hold your breath to survive the timer.",
          roundsCounterpose:
            "Complete 3 sets of 12 strict Scapular Push-Ups paired with 3 sets of 30–35 second Hollow Body Holds, resting 60 seconds in supine stillness or gentle bridge counter-extension.",
          awareness:
            "Focus on serratus anterior wrap around the ribcage and rock-solid Manipura core compression.",
          benefitsContra:
            "Eliminates the arched 'banana back' overhead and builds direct structural transfer into both Santolanasana/Bakasana and Freestanding Handstands.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "भाग क — स्कैपुलर पुश-अप्स: हाई प्लैंक (संतोलनासन रेखा) में कोहनियाँ 100% सीधी लॉक रखते हुए केवल कंधे की हड्डियों (स्कैपुला) को संकुचित करें और फिर ज़मीन को ज़ोर से धकेलते हुए ऊपरी पीठ में गोल उभार लाएँ। भाग ख — हॉलो बॉडी होल्ड: पीठ के बल लेटकर निचली कमर को मैट से पूर्णतः चिपकाएँ, कंधे हल्के उठाएँ और पैरों व हाथों को केवल उतना ही फैलाएँ जहाँ तक कमर मैट से चिपकी रहे।",
          cues: [
            "हॉलो होल्ड के प्रत्येक सेकंड में कमर और फर्श के बीच बिल्कुल खाली स्थान न रहे।",
          ],
          breathing:
            "कोर को सक्रिय रखते हुए पसलियों में शांत श्वसन जारी रखें; समय पूरा करने के लिए साँस न रोकें।",
          roundsCounterpose:
            "12 स्कैपुलर पुश-अप्स और 30–35 सेकंड हॉलो बॉडी होल्ड के 3 सेट करें तथा अंत में शवासन में विश्राम लें।",
          awareness:
            "मणिपूर कोर स्थिरता और सेरेटस स्कैपुला नियंत्रण पर पूर्ण सजगता रखें।",
          benefitsContra:
            "हैंडस्टैंड और हठ बाहु-संतुलनों के लिए अखंड सीधी शरीर-रेखा का निर्माण करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_2_PIKE,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_SKILL_TREE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.CALI_STEP_1_HOLLOW,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 2,
        slug: "elevated-pike-push-ups",
        discipline: "CALISTHENICS",
        yogaSubModule: null,
        style: "Bodyweight Skill",
        category: "Push",
        practiceGroup: "Calisthenics Skill Tree",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "SELF_PRACTICE",
        durationMinutes: 18,
        sanskritOrAltName: "एलिवेटेड पाइक पुश-अप्स • Vertical Overhead Push Strength",
        titleEn: "Elevated Pike Push-Ups",
        titleHi: "एलिवेटेड पाइक पुश-अप्स — ऊर्ध्वाधर पुशिंग शक्ति",
        subtitleEn:
          "Forge vertical deltoid, triceps, and serratus overhead pressing strength along a clean tripod head-to-hands vector.",
        subtitleHi:
          "पैरों को ऊँचाई पर रखकर कंधों, ट्राइसेप्स और अग्रबाहु त्रिकोण में हैंडस्टैंड के लिए आवश्यक ऊर्ध्वाधर पुश शक्ति बनाएँ।",
        youtubeVideoId: "2fY3DHUZLOs",
        targetMusclesPrimary: ["shoulders", "arms", "chest", "upper_back"],
        targetMusclesSecondary: ["core", "forearms_wrists", "hamstrings", "neck_traps"],
        targetOrgans: ["heart_circulation", "lungs_respiratory", "brain_nervous"],
        targetChakras: ["manipura", "vishuddhi"],
        contraindicationsEn: [
          "Avoid with rotator cuff impingement, uncontrolled hypertension, or acute wrist sprain.",
          "Start with feet on the floor (standard Pike Push-Up) until forearms track strictly vertical without elbow flare.",
        ],
        contraindicationsHi: [
          "कंधे की चोट (रोटेटर कफ), उच्च रक्तचाप या कलाई दर्द में अभ्यास न करें।",
          "कोहनियाँ बाहर फैलने पर पहले पैरों को ज़मीन पर रखकर साधारण पाइक पुश-अप्स करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: [
          "bakasana-and-santolanasana-balances",
          "inversion-foundation-vipareeta-karani",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Place toes on a stable knee-height box or bench and walk hands back until your hips stack high over your shoulders. Grip the mat with cambered fingertips, bend elbows at a 45-degree angle backward so your crown travels forward ahead of your hands to form an equilateral tripod triangle with forearms strictly vertical, touch a folded cushion lightly, and drive upward into full overhead scapular elevation.",
          cues: [
            "Always shift forward into a triangle at the bottom—never drop your head straight between your palms.",
            "Finish every repetition by pushing ears between biceps into full shoulder elevation.",
          ],
          breathing:
            "Inhale smoothly during the 3-second controlled descent; exhale crisply while pressing back to full overhead lockout.",
          roundsCounterpose:
            "Perform 3 sets of 8–10 clean repetitions with 90 seconds rest, counter-stretching wrists and resting in Balasana/Shavasana afterward.",
          awareness:
            "Track vertical forearm stacking, scapular upward rotation, and calm cranial blood-pressure adaptation.",
          benefitsContra:
            "Builds 75–85% bodyweight overhead pressing endurance directly transferable to Chest-to-Wall Handstands and Hatha arm balances.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "पंजों को घुटने की ऊँचाई वाले स्थिर बॉक्स पर रखकर हाथों को पीछे चलाएँ ताकि कूल्हे कंधों के ठीक ऊपर आ जाएँ। कोहनियों को बाहर फैलाने के बजाय 45 डिग्री पीछे मोड़ते हुए सिर को हथेलियों से आगे ले जाकर समबाहु त्रिकोण बनाएँ (अग्रबाहु फर्श से लंबवत रहें), मुलायम कुशन को हल्का स्पर्श करें और पूरी शक्ति से ऊपर पूर्ण स्कैपुला उत्थान तक धकेलें।",
          cues: [
            "सिर सदैव दोनों हथेलियों से आगे त्रिकोण बिंदु पर जाए, हथेलियों के बीच सीधा नीचे नहीं।",
          ],
          breathing:
            "3 सेकंड के नियंत्रित अवरोहण में पूरक और ऊपर धकेलते समय सक्रिय रेचक करें।",
          roundsCounterpose:
            "8–10 स्वच्छ आवृत्तियों के 3 सेट करें और अंत में कलाइयों को विश्राम व शशांकासन करें।",
          awareness:
            "कलाई के ठीक ऊपर कोहनी की लंबवत रेखा और शीर्ष पर स्कैपुला के पूर्ण उठाव पर ध्यान दें।",
          benefitsContra:
            "हैंडस्टैंड और बकासन-मयूरासन के लिए कंधों व ट्राइसेप्स में असाधारण सहनशक्ति विकसित करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_3_WALL_HS,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_SKILL_TREE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.CALI_STEP_2_PIKE,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 3,
        slug: "chest-to-wall-handstand-alignment",
        discipline: "CALISTHENICS",
        yogaSubModule: null,
        style: "Bodyweight Skill",
        category: "Balance",
        practiceGroup: "Calisthenics Skill Tree",
        difficulty: "INTERMEDIATE",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 20,
        sanskritOrAltName: "चेस्ट-टू-वॉल हैंडस्टैंड • Strict Stacked Wall Line",
        titleEn: "Chest-to-Wall Handstand Alignment",
        titleHi: "चेस्ट-टू-वॉल हैंडस्टैंड संरेखण — सीधी रेखा एवं उंगली संतुलन",
        subtitleEn:
          "Face the wall to enforce 180-degree shoulder flexion, posterior pelvic tilt, and fingertip heel-pull balance float drills.",
        subtitleHi:
          "दीवार की ओर मुख करके केले जैसी मुड़ी कमर को सुधारें और उंगलियों के दबाव से शरीर को दीवार से हल्का अलग संतुलित करना सीखें।",
        youtubeVideoId: "n2LuZBT1vr8",
        targetMusclesPrimary: ["shoulders", "core", "forearms_wrists", "arms", "upper_back"],
        targetMusclesSecondary: ["glutes", "quads", "calves", "neck_traps"],
        targetOrgans: ["brain_nervous", "heart_circulation", "spine_chakra", "lungs_respiratory"],
        targetChakras: ["manipura", "vishuddhi", "ajna"],
        contraindicationsEn: [
          "Rehearse your sideways quarter-cartwheel bail-out at lower wall heights before walking wrists close to the wall, and never hold to total muscular failure.",
          "Avoid with uncontrolled hypertension, glaucoma, wrist/shoulder injury, or vertigo.",
        ],
        contraindicationsHi: [
          "दीवार के बिल्कुल पास जाने से पूर्व बगल से कार्टव्हील निकास (सुरक्षित उतरने) का अभ्यास अवश्य कर लें और कंधों के पूर्ण थकने से पहले ही नीचे उतरें।",
          "उच्च रक्तचाप, ग्लूकोमा या कलाई/कंधे की चोट में अभ्यास न करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: [
          "salamba-sirshasana-classical-headstand",
          "bakasana-and-santolanasana-balances",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Start in plank with heels against the baseboard and walk feet up the wall while walking hands inward until wrists sit 15–20 centimeters from the wall. Establish a cambered 'spider-grip' across all ten fingers, lock elbows straight, elevate shoulders tall to ears, tuck lower ribs and tailbone into strict hollow alignment so only pointed toes brush the wall, and press fingertips firmly into the floor to float toes half an inch off the wall for 2–3 seconds at a time.",
          cues: [
            "Clear two meters of open space on either side for effortless quarter-cartwheel exits.",
            "Fix Drishti calmly on one spot between your thumbs without cranking the cervical spine.",
          ],
          breathing:
            "Maintain steady lateral thoracic breathing while co-contracting lower abs and glutes.",
          roundsCounterpose:
            "Accumulate 4 sets of 30–40 second holds with 90 seconds wrist mobility recovery between sets, finishing in Balasana/Shavasana.",
          awareness:
            "Feel micro-pressure shifts between fingertip pads and palm heels translating immediately up the hollow axis.",
          benefitsContra:
            "Grooves true 180° gymnastics handstand geometry and pairs seamlessly with Hatha Salamba Sirshasana proprioception.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "दीवार के पास पुश-अप स्थिति से पैरों को दीवार पर ऊपर चलाते हुए हथेलियों को दीवार से 6–8 इंच की दूरी तक भीतर लाएँ। उंगलियों की सक्रिय 'स्पाइडर ग्रिप' बनाएँ, कोहनियाँ लॉक कर कंधों को पूरा ऊँचा धकेलें, पसलियाँ व टेलबोन समेटकर सीधी हॉलो रेखा बनाएँ और उंगलियों के पोरों को फर्श में दबाकर पंजों को 2–3 सेकंड के लिए दीवार से अलग हवा में संतुलित करें।",
          cues: [
            "दोनों ओर खुला स्थान रखें और थकान से पहले ही नियंत्रित कार्टव्हील मोड़ या वॉल-वॉक से उतरें।",
          ],
          breathing:
            "कोर व ग्लूट्स सक्रिय रखते हुए पसलियों में शांत, निरंतर श्वसन करें।",
          roundsCounterpose:
            "90 सेकंड विश्राम अंतराल के साथ 30–40 सेकंड के 4 स्वच्छ सेट करें और अंत में शवासन लें।",
          awareness:
            "उंगलियों के पोरों के सूक्ष्म दबाव और कलाई-कंधा-कूल्हा-टखना की एकसमान ऊर्ध्व रेखा पर ध्यान टिकाएँ।",
          benefitsContra:
            "कमर के अनावश्यक मोड़ को सुधारकर फ्रीस्टैंडिंग हैंडस्टैंड और शीर्षासन के सूक्ष्म संतुलन को पुष्ट करता है।",
        }),
      },
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_4_FREE_HS,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_SKILL_TREE,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.CALI_STEP_3_WALL_HS,
        requiresMasteryOfPrerequisite: false,
        stepOrder: 4,
        slug: "freestanding-handstand-balance",
        discipline: "CALISTHENICS",
        yogaSubModule: null,
        style: "Bodyweight Skill",
        category: "Balance",
        practiceGroup: "Calisthenics Skill Tree",
        difficulty: "ADVANCED",
        supervisionLevel: "CAUTION_REQUIRED",
        durationMinutes: 25,
        sanskritOrAltName: "फ्रीस्टैंडिंग हैंडस्टैंड • Freestanding Handstand Mastery",
        titleEn: "Freestanding Handstand Balance",
        titleHi: "फ्रीस्टैंडिंग हैंडस्टैंड संतुलन — पूर्ण स्वायत्त नियंत्रण",
        subtitleEn:
          "Target Calisthenics Mastery: enter via controlled scissor pendulum float and balance effortlessly in open space through fingertip-and-palm feedback.",
        subtitleHi:
          "लक्ष्य कौशल सिद्धि: नियंत्रित सिज़र प्रवेश और हथेली-उंगली के सूक्ष्म दबाव से खुले स्थान में शांत फ्रीस्टैंडिंग संतुलन साधें।",
        youtubeVideoId: "V0yiyzVPY7s",
        targetMusclesPrimary: ["shoulders", "forearms_wrists", "core", "arms", "upper_back", "glutes"],
        targetMusclesSecondary: ["quads", "calves", "hip_flexors", "lower_back", "neck_traps"],
        targetOrgans: ["brain_nervous", "heart_circulation", "lungs_respiratory", "spine_chakra"],
        targetChakras: ["manipura", "ajna", "sahasrara"],
        contraindicationsEn: [
          "Practice in a clear open space only after mastering reliable cartwheel exits, and discontinue immediately if dorsal wrist impingement appears.",
          "Avoid with hypertension, glaucoma, shoulder instability, or cervical/vestibular disorders.",
        ],
        contraindicationsHi: [
          "खुले स्थान में कार्टव्हील निकास में दक्ष होने पर ही अभ्यास करें और कलाई में तीखा दर्द होने पर तुरंत विश्राम दें।",
          "उच्च रक्तचाप, ग्लूकोमा या कंधे की अस्थिरता में अभ्यास न करें।",
        ],
        counterposeSlug: "shavasana-matsya-kridasana-relaxation",
        complementarySlugs: [
          "salamba-sirshasana-classical-headstand",
          "advanced-arm-levers-mayurasana-vrischikasana",
        ],
        readerSectionsEn: buildEnglishRubric({
          technique:
            "Stand in a short lunge with arms already locked by your ears. Plant palms shoulder-width apart with shoulders stacked directly over wrists, swing the lead leg smoothly upward like a controlled pendulum while pushing lightly off the bottom forefoot, keep legs split briefly in a scissor shape until hips stack cleanly over shoulders, then draw both legs quietly together into one unified vertical line. Correct over-balance (falling toward back) via strong fingertip pressure and under-balance (falling toward feet) by shifting subtly into the palm heel.",
          cues: [
            "Keep elbows 100% locked and shoulders elevated so wrist micro-corrections transmit instantaneously to the toes.",
            "Bail out cleanly with a quarter-turn cartwheel whenever travel exceeds fingertip recovery.",
          ],
          breathing:
            "Once stacked, keep nasal breathing rhythmic, calm, and unhurried.",
          roundsCounterpose:
            "Practice fresh at the start of sessions for 10–15 high-quality attempts with ample rest, concluding with wrist decompression and Shavasana.",
          awareness:
            "Experience meditative Ekagrata at Ajna Chakra as fingertip proprioception and vertical hollow tension merge into stillness.",
          benefitsContra:
            "Represents full autonomous overhead bodyweight mastery—bridging directly with Stage 4 Salamba Sirshasana and Stage 6 Mayurasana/Vrischikasana.",
        }),
        readerSectionsHi: buildHindiRubric({
          technique:
            "भुजाओं को कानों के पास लॉक रखते हुए छोटे लंज से हथेलियाँ कंधों की चौड़ाई पर टिकाएँ। ऊपरी पैर को पेंडुलम की तरह नियंत्रित गति से ऊपर उठाएँ और कूल्हे कंधों के ठीक ऊपर आने तक पैरों को एक क्षण कैंची (सिज़र) आकार में रखकर संतुलन पकड़ें, फिर दोनों पैरों को मिलाकर एक सीधी ऊर्ध्व रेखा में तान दें। पीठ की ओर झुकने पर उंगलियों के पोर दबाएँ और पैरों की ओर झुकने पर हथेली के मूल से सूक्ष्म सुधार करें।",
          cues: [
            "कोहनियाँ 100% सीधी लॉक और दृष्टि अंगूठों के बीच फर्श के एक सूक्ष्म बिंदु पर अडिग रखें।",
          ],
          breathing:
            "संतुलन मिलते ही शांत और लयबद्ध नासिका श्वास बनाए रखें।",
          roundsCounterpose:
            "सत्र के आरंभ में ताज़गी के साथ 10–15 गुणवत्तापूर्ण प्रयास करें और अंत में कलाई स्ट्रेच व शवासन लें।",
          awareness:
            "उंगलियों के सूक्ष्म संवेदन और आज्ञा चक्र की निश्चल एकाग्रता के अद्भुत समन्वय का अनुभव करें।",
          benefitsContra:
            "स्वायत्त हस्त-संतुलन की सर्वोच्च दक्षता जो सालम्ब शीर्षासन व वृश्चिकासन के साथ सीधा सामंजस्य रखती है।",
        }),
      },
    ];

    // Upsert lessons in two deterministic passes so cross-branch prerequisites
    // (e.g., YOGA -> PRANAYAMA Kumbhaka referencing YOGA -> BANDHA Maha Bandha) never depend on array insertion order.
    for (const lesson of globalLessonsSeed) {
      await prisma.fitnessLesson.upsert({
        where: { id: lesson.id },
        update: {
          tenantId: null,
          pathId: lesson.pathId,
          primaryPrerequisiteId: null,
          requiresMasteryOfPrerequisite: lesson.requiresMasteryOfPrerequisite,
          stepOrder: lesson.stepOrder,
          slug: lesson.slug,
          discipline: lesson.discipline,
          yogaSubModule: lesson.yogaSubModule,
          style: lesson.style,
          category: lesson.category,
          practiceGroup: lesson.practiceGroup,
          difficulty: lesson.difficulty,
          supervisionLevel: lesson.supervisionLevel,
          durationMinutes: lesson.durationMinutes,
          sanskritOrAltName: lesson.sanskritOrAltName,
          titleEn: lesson.titleEn,
          titleHi: lesson.titleHi,
          subtitleEn: lesson.subtitleEn,
          subtitleHi: lesson.subtitleHi,
          youtubeVideoId: lesson.youtubeVideoId,
          anatomyImageUrl: null,
          targetMusclesPrimary: lesson.targetMusclesPrimary,
          targetMusclesSecondary: lesson.targetMusclesSecondary,
          targetOrgans: lesson.targetOrgans,
          targetChakras: lesson.targetChakras,
          contraindicationsEn: lesson.contraindicationsEn,
          contraindicationsHi: lesson.contraindicationsHi,
          counterposeSlug: lesson.counterposeSlug,
          complementarySlugs: lesson.complementarySlugs,
          readerSectionsEn: lesson.readerSectionsEn,
          readerSectionsHi: lesson.readerSectionsHi,
          audioUrlEn: null,
          audioUrlHi: null,
          isPublished: true,
        },
        create: {
          id: lesson.id,
          tenantId: null,
          pathId: lesson.pathId,
          primaryPrerequisiteId: null,
          requiresMasteryOfPrerequisite: lesson.requiresMasteryOfPrerequisite,
          stepOrder: lesson.stepOrder,
          slug: lesson.slug,
          discipline: lesson.discipline,
          yogaSubModule: lesson.yogaSubModule,
          style: lesson.style,
          category: lesson.category,
          practiceGroup: lesson.practiceGroup,
          difficulty: lesson.difficulty,
          supervisionLevel: lesson.supervisionLevel,
          durationMinutes: lesson.durationMinutes,
          sanskritOrAltName: lesson.sanskritOrAltName,
          titleEn: lesson.titleEn,
          titleHi: lesson.titleHi,
          subtitleEn: lesson.subtitleEn,
          subtitleHi: lesson.subtitleHi,
          youtubeVideoId: lesson.youtubeVideoId,
          anatomyImageUrl: null,
          targetMusclesPrimary: lesson.targetMusclesPrimary,
          targetMusclesSecondary: lesson.targetMusclesSecondary,
          targetOrgans: lesson.targetOrgans,
          targetChakras: lesson.targetChakras,
          contraindicationsEn: lesson.contraindicationsEn,
          contraindicationsHi: lesson.contraindicationsHi,
          counterposeSlug: lesson.counterposeSlug,
          complementarySlugs: lesson.complementarySlugs,
          readerSectionsEn: lesson.readerSectionsEn,
          readerSectionsHi: lesson.readerSectionsHi,
          audioUrlEn: null,
          audioUrlHi: null,
          isPublished: true,
        },
      });
    }

    for (const lesson of globalLessonsSeed) {
      if (lesson.primaryPrerequisiteId) {
        await prisma.fitnessLesson.update({
          where: { id: lesson.id },
          data: {
            primaryPrerequisiteId: lesson.primaryPrerequisiteId,
            requiresMasteryOfPrerequisite: lesson.requiresMasteryOfPrerequisite,
          },
        });
      }
    }

    // 8. Seed initial Mastery & Practice Progress for Demo Admin & Demo Member
    //    Reset demo user progress cleanly so repeated `pnpm db:seed` runs start with a deterministic
    //    prerequisite-gate baseline (e.g. Stage 5 Steps 1-2 MASTERED, Maha Bandha NOT yet MASTERED,
    //    so Stage 5 Kumbhaka Pranayama is demonstrably prerequisite-locked until Maha Bandha is mastered!).
    await prisma.fitnessLessonProgress.deleteMany({
      where: {
        tenantId: tenant.id,
        userId: { in: [adminUser.id, memberUser.id] },
      },
    });

    const nowMs = Date.now();
    const hoursAgo = (hours: number): Date => new Date(nowMs - hours * 60 * 60 * 1000);

    const progressSeed = [
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        status: "MASTERED" as const,
        practiceCount: 5,
        totalPracticeMinutes: 100,
        preferredLanguage: "en",
        notes: "Completed full joint awakening sequence smoothly from toes to cervical spine.",
        lastPracticedAt: hoursAgo(72),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.S1_STEP3_SHAVASANA,
        status: "MASTERED" as const,
        practiceCount: 6,
        totalPracticeMinutes: 90,
        preferredLanguage: "en",
        notes: "27-to-1 breath countdown completed with unbroken wakeful awareness.",
        lastPracticedAt: hoursAgo(48),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.S1_STEP4_YOGIC_BREATH,
        status: "MASTERED" as const,
        practiceCount: 4,
        totalPracticeMinutes: 60,
        preferredLanguage: "hi",
        notes: "उदरीय, वक्षीय एवं जत्रुक श्वसन का सहज समन्वय सिद्ध।",
        lastPracticedAt: hoursAgo(36),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.S3_STEP1_NADI_SHODHANA_1_2,
        status: "MASTERED" as const,
        practiceCount: 7,
        totalPracticeMinutes: 105,
        preferredLanguage: "hi",
        notes: "10 silent rounds at 1:2 ratio without strain.",
        lastPracticedAt: hoursAgo(24),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.S5_STEP1_JALANDHARA_MOOLA,
        status: "MASTERED" as const,
        practiceCount: 4,
        totalPracticeMinutes: 72,
        preferredLanguage: "en",
        notes: "Clean isolation of Jalandhara and perineal Moola Bandha.",
        lastPracticedAt: hoursAgo(18),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.S5_STEP2_UDDIYANA_AGNISARA,
        status: "MASTERED" as const,
        practiceCount: 4,
        totalPracticeMinutes: 80,
        preferredLanguage: "en",
        notes: "Empty-stomach Bahir Kumbhaka thoracic vacuum steady for 5 clean rounds.",
        lastPracticedAt: hoursAgo(4),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.S4_STEP4_SARVANGASANA_HALASANA,
        status: "IN_PROGRESS" as const,
        practiceCount: 3,
        totalPracticeMinutes: 72,
        preferredLanguage: "en",
        notes: "Practicing folded-blanket shoulder stand + Matsyasana counterpose before unlocking Sirshasana.",
        lastPracticedAt: hoursAgo(2),
      },
      {
        tenantId: tenant.id,
        userId: memberUser.id,
        lessonId: FITNESS_LESSON_IDS.S1_STEP1_PM1,
        status: "MASTERED" as const,
        practiceCount: 3,
        totalPracticeMinutes: 60,
        preferredLanguage: "en",
        notes: "Ankles, hips, and shoulders feeling supple before morning sessions.",
        lastPracticedAt: hoursAgo(26),
      },
      {
        tenantId: tenant.id,
        userId: memberUser.id,
        lessonId: FITNESS_LESSON_IDS.CALI_STEP_1_HOLLOW,
        status: "IN_PROGRESS" as const,
        practiceCount: 2,
        totalPracticeMinutes: 30,
        preferredLanguage: "en",
        notes: "Working up from 25s to 35s strict hollow body hold with lumbar glued flat.",
        lastPracticedAt: hoursAgo(5),
      },
    ];

    for (const item of progressSeed) {
      await prisma.fitnessLessonProgress.upsert({
        where: {
          tenantId_userId_lessonId: {
            tenantId: item.tenantId,
            userId: item.userId,
            lessonId: item.lessonId,
          },
        },
        update: {
          status: item.status,
          practiceCount: item.practiceCount,
          totalPracticeMinutes: item.totalPracticeMinutes,
          preferredLanguage: item.preferredLanguage,
          notes: item.notes,
          lastPracticedAt: item.lastPracticedAt,
        },
        create: item,
      });
    }

    console.log("Seed completed successfully:");
    console.log(`  Tenant: ${tenant.name} (${tenant.slug})`);
    console.log(
      `  Module: Fitness Studio — Hierarchical Yoga Branches + Calisthenics (${globalPathsSeed.length} global programs, ${globalLessonsSeed.length} bilingual lessons)`,
    );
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
