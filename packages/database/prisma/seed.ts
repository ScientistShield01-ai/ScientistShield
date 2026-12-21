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
  YOGA_SHIRSHASANA: "00000000-0000-4000-8000-000000002001",
  CALISTHENICS_HANDSTAND: "00000000-0000-4000-8000-000000002002",
  MEDITATION_PRANAYAMA: "00000000-0000-4000-8000-000000002003",
} as const;

const FITNESS_LESSON_IDS = {
  YOGA_STEP_1_FOUNDATION: "00000000-0000-4000-8000-000000002101",
  YOGA_STEP_2_DOLPHIN: "00000000-0000-4000-8000-000000002102",
  YOGA_STEP_3_TUCK_PREP: "00000000-0000-4000-8000-000000002103",
  YOGA_STEP_4_SHIRSHASANA: "00000000-0000-4000-8000-000000002104",
  CALI_STEP_1_HOLLOW: "00000000-0000-4000-8000-000000002201",
  CALI_STEP_2_PIKE: "00000000-0000-4000-8000-000000002202",
  CALI_STEP_3_WALL_HS: "00000000-0000-4000-8000-000000002203",
  CALI_STEP_4_FREE_HS: "00000000-0000-4000-8000-000000002204",
  MED_STEP_1_NADI: "00000000-0000-4000-8000-000000002301",
  MED_STEP_2_SOHAM: "00000000-0000-4000-8000-000000002302",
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

    // 7. Seed `fitness` schema — Fitness Studio — Yoga, Calisthenics & Meditation
    //    Global platform progression paths (`tenantId: null`), bilingual Kindle reader sections,
    //    anatomical muscle/organ targets, and tenant/user mastery logs (zero cross-schema FKs).
    console.log(
      "Seeding `fitness` schema (Fitness Studio — Yoga, Calisthenics & Meditation bilingual catalog)...",
    );

    const globalPathsSeed = [
      {
        id: FITNESS_PATH_IDS.YOGA_SHIRSHASANA,
        tenantId: null,
        slug: "hatha-inversion-path-primary-to-shirshasana",
        discipline: "YOGA" as const,
        style: "Hatha",
        difficulty: "INTERMEDIATE" as const,
        titleEn: "Hatha Inversion Path: Primary Pose to Shirshasana",
        titleHi: "हठ योग शीर्षासन यात्रा: प्राथमिक आसन से पूर्ण शीर्षासन तक",
        descriptionEn:
          "A classical 4-stage Hatha progression building shoulder girdle integrity, posterior chain length, calm inverted circulation, and effortless crown-free forearm support into Salamba Shirshasana.",
        descriptionHi:
          "चार चरणों की शास्त्रीय हठ योग यात्रा—जो बालासन और अधोमुख श्वानासन की आधारभूत स्थिरता से शुरू होकर डॉल्फिन आसन और नियंत्रित त्रिकोण संतुलन के माध्यम से सुरक्षित सालम्ब शीर्षासन तक ले जाती है।",
        coverImageUrl: null,
        estimatedWeeks: 8,
        isPublished: true,
      },
      {
        id: FITNESS_PATH_IDS.CALISTHENICS_HANDSTAND,
        tenantId: null,
        slug: "bodyweight-mastery-scapula-prep-to-handstand",
        discipline: "CALISTHENICS" as const,
        style: "Bodyweight Skill",
        difficulty: "ADVANCED" as const,
        titleEn: "Bodyweight Mastery: Primary Scapula Prep to Handstand",
        titleHi: "कैलिस्थेनिक्स हस्त-संतुलन मार्ग: स्कैपुला आधार से फ्रीस्टैंडिंग हैंडस्टैंड तक",
        descriptionEn:
          "Master strict hollow-body tension, elevated overhead pike pressing, chest-to-wall stacking, and fingertip micro-balance to unlock a clean freestanding handstand.",
        descriptionHi:
          "स्कैपुलर नियंत्रण, हॉलो बॉडी कोर तनाव, एलिवेटेड पाइक पुश-अप्स और दीवार के सहारे सटीक संरेखण का अभ्यास करते हुए स्वतंत्र फ्रीस्टैंडिंग हैंडस्टैंड में महारत हासिल करें।",
        coverImageUrl: null,
        estimatedWeeks: 10,
        isPublished: true,
      },
      {
        id: FITNESS_PATH_IDS.MEDITATION_PRANAYAMA,
        tenantId: null,
        slug: "hatha-pranayama-and-dhyana-foundations",
        discipline: "MEDITATION" as const,
        style: "Pranayama & Dhyana",
        difficulty: "BEGINNER" as const,
        titleEn: "Hatha Pranayama & Dhyana Foundations",
        titleHi: "हठ प्राणायाम एवं ध्यान साधना: नाड़ी शुद्धि से निश्चल शांति तक",
        descriptionEn:
          "Purify Ida and Pingala nadis through balanced Nadi Shodhana breathwork before settling into effortless Soham mantra awareness and parasympathetic stillness.",
        descriptionHi:
          "नाड़ी शोधन प्राणायाम द्वारा इड़ा और पिंगला नाड़ियों को संतुलित करें और सोऽहम् श्वास-ध्यान के माध्यम से गहरी मानसिक शांति व एकाग्रता का अनुभव करें।",
        coverImageUrl: null,
        estimatedWeeks: 4,
        isPublished: true,
      },
    ];

    for (const pathItem of globalPathsSeed) {
      await prisma.fitnessPath.upsert({
        where: { id: pathItem.id },
        update: {
          tenantId: pathItem.tenantId,
          slug: pathItem.slug,
          discipline: pathItem.discipline,
          style: pathItem.style,
          difficulty: pathItem.difficulty,
          titleEn: pathItem.titleEn,
          titleHi: pathItem.titleHi,
          descriptionEn: pathItem.descriptionEn,
          descriptionHi: pathItem.descriptionHi,
          coverImageUrl: pathItem.coverImageUrl,
          estimatedWeeks: pathItem.estimatedWeeks,
          isPublished: pathItem.isPublished,
        },
        create: pathItem,
      });
    }

    const globalLessonsSeed: Array<{
      id: string;
      tenantId: null;
      pathId: string;
      primaryPrerequisiteId: string | null;
      stepOrder: number;
      slug: string;
      discipline: "YOGA" | "CALISTHENICS" | "MEDITATION";
      style: string;
      category: string;
      difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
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
      readerSectionsEn: SeedReaderSection[];
      readerSectionsHi: SeedReaderSection[];
    }> = [
      // ======================================================================
      // PATH 1: HATHA YOGA (4 Steps: Primary Foundation -> Shirshasana)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.YOGA_STEP_1_FOUNDATION,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.YOGA_SHIRSHASANA,
        primaryPrerequisiteId: null,
        stepOrder: 1,
        slug: "balasana-adho-mukha-svanasana-foundation",
        discipline: "YOGA",
        style: "Hatha",
        category: "Spine & Core",
        difficulty: "BEGINNER",
        durationMinutes: 14,
        sanskritOrAltName: "बालासन एवं अधोमुख श्वानासन • Balasana & Adho Mukha Svanasana",
        titleEn: "Child's & Downward-Facing Dog Foundation",
        titleHi: "बालासन एवं अधोमुख श्वानासन — प्राथमिक आधार",
        subtitleEn:
          "Primary inversion gateway: awaken shoulder elevation, spinal traction, hamstring release, and calm cranial blood-flow adaptation.",
        subtitleHi:
          "शीर्षासन की प्रथम सीढ़ी: कंधों की स्थिरता, मेरुदंड का विस्तार, हैमस्ट्रिंग लचीलापन और सिर की ओर शांत रक्त संचार का अनुकूलन।",
        youtubeVideoId: "aHiqPHcEL1Y",
        targetMusclesPrimary: ["shoulders", "upper_back", "hamstrings", "calves"],
        targetMusclesSecondary: ["core", "arms", "forearms_wrists", "lower_back"],
        targetOrgans: ["brain_nervous", "lungs_respiratory", "heart_circulation", "spine_chakra"],
        readerSectionsEn: [
          {
            heading: "1. Hatha Philosophy & Foundational Intent",
            body: "Every safe inversion in Hatha Yoga begins long before the feet leave the earth. Balasana (Child's Pose) teaches surrender, nervous system grounding, and posterior rib breathing, while Adho Mukha Svanasana (Downward-Facing Dog) introduces your first gentle semi-inversion. Together they condition vascular pressure receptors in the neck and cranium while teaching your hands and shoulder blades how to push the floor away effortlessly.",
            cues: [
              "Treat Balasana as both your starting sanctuary and mandatory post-inversion counter-pose.",
              "Focus on axial spinal elongation rather than forcing your heels flat onto the mat.",
            ],
          },
          {
            heading: "2. Step-by-Step Structural Alignment",
            body: "Begin kneeling in Balasana with big toes touching and knees comfortably apart, resting your forehead on the mat. Walk both palms forward until your elbows lift and your armpits feel hollow and spacious. Spread all ten fingers wide, rooting firmly through the index-finger knuckles and thumb pads. Exhale, tuck your toes, bend your knees generously, and lift your sit-bones high toward the ceiling into Adho Mukha Svanasana. Externally rotate your upper arms so your shoulder blades wrap smoothly around the ribcage.",
            cues: [
              "Press evenly through index mounds so weight does not dump into the outer wrists.",
              "Keep knees softly bent first to tilt the pelvis forward and lengthen the lumbar spine.",
              "Let the head hang completely heavy between the upper arms with zero neck tension.",
            ],
          },
          {
            heading: "3. Pranayama & Rhythmic Breathing",
            body: "Maintain Sama Vritti Ujjayi—smooth, equal four-second inhalations and four-second exhalations through the nose. On every inhale, feel the lateral ribs expand softly toward your inner upper arms. On every exhale, draw the lower navel gently inward (subtle Uddiyana tone) to send the hips higher and lighter.",
          },
          {
            heading: "4. Readiness Markers for Step 2 (Dolphin Pose)",
            body: "Hold Downward-Facing Dog calmly for eight to ten slow breaths for three sets without wrist pinching or breath-holding. When your ears align naturally alongside your biceps and your spine stays long without rounding the upper back, your shoulder girdle is ready to transition onto the forearms in Ardha Pincha Mayurasana.",
          },
          {
            heading: "5. Precautions & Mindful Modifications",
            body: "If you experience tight hamstrings or lower-back rounding, keep the knees bent at thirty degrees or place yoga blocks beneath your palms. Avoid holding semi-inversions if you have uncontrolled hypertension, acute glaucoma, or active wrist inflammation.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. हठ योग दर्शन एवं आधारभूत उद्देश्य",
            body: "हठ योग में किसी भी उल्टे आसन (शीर्षासन) की सुरक्षित यात्रा पैरों को हवा में उठाने से बहुत पहले शुरू होती है। बालासन तंत्रिका तंत्र को शांत कर समर्पण और पीठ की पसलियों में गहरे श्वसन का बोध कराता है, जबकि अधोमुख श्वानासन शरीर को आंशिक रूप से उल्टी अवस्था के रक्त प्रवाह से परिचित कराता है। यह प्राथमिक युग्म हथेलियों, कंधों और मेरुदंड में वह मज़बूत नींव तैयार करता है जिस पर आगे की पूरी साधना टिकती है।",
            cues: [
              "बालासन को अभ्यास के आरंभ और शीर्षासन के बाद अनिवार्य विश्राम आसन के रूप में अपनाएँ।",
              "एड़ियों को ज़बरदस्ती ज़मीन पर टिकाने के बजाय रीढ़ को लंबा करने पर ध्यान दें।",
            ],
          },
          {
            heading: "2. चरणबद्ध शारीरिक संरेखण (Alignment)",
            body: "वज्रासन से घुटनों में हल्का अंतर रखते हुए आगे झुकें और माथे को मैट पर टिकाकर बालासन में स्थिर हों। दोनों भुजाओं को आगे फैलाएँ ताकि कोहनियाँ मैट से ऊपर उठें और बगल (काँख) में खुलापन महसूस हो। दसों उंगलियों को अच्छी तरह फैलाएँ और तर्जनी उंगली के मूल को मज़बूती से दबाएँ। अब पंजों को मोड़ें, प्रश्वास करते हुए कूल्हों को आकाश की ओर ऊपर उठाएँ और अधोमुख श्वानासन में आएँ। ऊपरी भुजाओं को हल्का बाहर की ओर घुमाएँ ताकि कंधे कानों से दूर और चौड़े रहें।",
            cues: [
              "हथेलियों के भीतरी भाग को सक्रिय रखें ताकि कलाई के बाहरी हिस्से पर अनावश्यक भार न पड़े।",
              "शुरुआत में घुटनों को हल्का मोड़कर रखें जिससे श्रोणि ऊपर उठे और कमर पूरी तरह सीधी हो सके।",
              "गर्दन को बिल्कुल ढीला छोड़ दें और दृष्टि नाभि या घुटनों के बीच स्थिर रखें।",
            ],
          },
          {
            heading: "3. श्वास-प्रश्वास की लय (प्राणायाम समन्वय)",
            body: "नाक के माध्यम से शांत और समान गति (समवृत्ति उज्जायी) से चार सेकंड श्वास लें और चार सेकंड श्वास छोड़ें। प्रत्येक पूरक (श्वास अंदर) के साथ पसलियों का विस्तार महसूस करें और प्रत्येक रेचक (श्वास बाहर) के साथ नाभि को हल्का भीतर खींचते हुए कूल्हों को और हल्का ऊपर उठने दें।",
          },
          {
            heading: "4. अगले चरण (अर्ध पिंच मयूरासन) की तैयारी के संकेत",
            body: "जब आप बिना कलाई दर्द या श्वास रोके आठ से दस गहरी श्वासों के तीन सेट सहजता से अधोमुख श्वानासन में रुक सकें और आपके कान भुजाओं की सीध में स्थिर रहें, तब आप चरण 2 (डॉल्फिन आसन) के लिए पूर्णतः तैयार हैं।",
          },
          {
            heading: "5. सावधानियाँ एवं सुरक्षा नियम",
            body: "यदि हैमस्ट्रिंग में अधिक खिंचाव हो तो घुटनों को मोड़कर रखें या हाथों के नीचे योग ब्लॉक लगाएँ। अनियंत्रित उच्च रक्तचाप, ग्लूकोमा (नेत्र दबाव) या कलाई की गंभीर चोट होने पर सिर को हृदय से नीचे अधिक देर न रखें।",
          },
        ],
      },
      {
        id: FITNESS_LESSON_IDS.YOGA_STEP_2_DOLPHIN,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.YOGA_SHIRSHASANA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.YOGA_STEP_1_FOUNDATION,
        stepOrder: 2,
        slug: "ardha-pincha-mayurasana-dolphin-pose",
        discipline: "YOGA",
        style: "Hatha",
        category: "Inversions",
        difficulty: "BEGINNER",
        durationMinutes: 16,
        sanskritOrAltName: "अर्ध पिंच मयूरासन • Ardha Pincha Mayurasana (Dolphin Pose)",
        titleEn: "Ardha Pincha Mayurasana (Dolphin Pose)",
        titleHi: "अर्ध पिंच मयूरासन (डॉल्फिन आसन) — अग्रबाहु एवं कंधा शक्ति",
        subtitleEn:
          "Build non-negotiable serratus anterior and forearm pressing strength so your cervical spine never bears compressive load in Headstand.",
        subtitleHi:
          "शीर्षासन में गर्दन को 100% सुरक्षित रखने के लिए अग्रबाहु (फोरआर्म्स) और सेरेटस कंधा घेरे की अपरिहार्य शक्ति विकसित करें।",
        youtubeVideoId: "AsGgJWFsmPw",
        targetMusclesPrimary: ["shoulders", "arms", "forearms_wrists", "core"],
        targetMusclesSecondary: ["upper_back", "hamstrings", "chest"],
        targetOrgans: ["brain_nervous", "thyroid", "lungs_respiratory", "heart_circulation"],
        readerSectionsEn: [
          {
            heading: "1. Why Dolphin Pose Is the True Key to Shirshasana",
            body: "In authentic Hatha biomechanics, Salamba Shirshasana is primarily a forearm-and-shoulder stand—never a neck stand. Ardha Pincha Mayurasana builds the exact serratus anterior protraction and shoulder elevation needed to hover the crown of your head millimeters off the floor, guaranteeing lifelong cervical safety.",
            cues: [
              "If your head brushes the mat in Dolphin Pose, press harder through your elbows to lift up.",
              "Measure elbow width accurately by clasping opposite elbows before extending forearms.",
            ],
          },
          {
            heading: "2. Step-by-Step Alignment & Forearm Base",
            body: "Kneel on all fours and cup opposite elbows with your hands to set exact shoulder-width distance. Keep the elbows anchored right there, release your hands forward, and either press palms flat or interlace fingers gently as in Headstand prep. Tuck your toes, exhale, and lift your hips high. Walk your toes slowly two or three inches closer toward your elbows while pressing the entire length of your forearms downward so your head stays clear of the mat.",
            cues: [
              "Do not let elbows splay wider than shoulder width under load.",
              "Draw the front lower ribs inward so the thoracic spine opens instead of collapsing.",
              "Gaze softly toward your ankles or toes while keeping the back of the neck long.",
            ],
          },
          {
            heading: "3. Dynamic Breathing & Serratus Pulses",
            body: "Inhale smoothly into the upper back between your shoulder blades. As you exhale, actively press the elbows down to create maximum space between your head and the yoga mat. Practice five slow shoulder-elevation pulses per set without bending the spine.",
          },
          {
            heading: "4. Progression Criteria for Step 3",
            body: "Once you can hold Dolphin Pose steadily for forty-five seconds across three sets—with at least two inches of clear space beneath your head and calm nasal breathing—you have earned the structural armor required for Tucked Tripod/Forearm Headstand Prep.",
          },
          {
            heading: "5. Precautions",
            body: "Rest immediately in Balasana whenever your elbows begin sliding apart or your shoulders sink toward your ears. Avoid practicing with rotator cuff tears or acute shoulder impingement.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. शीर्षासन की असली कुंजी: अर्ध पिंच मयूरासन क्यों आवश्यक है?",
            body: "प्रामाणिक हठ योग विज्ञान के अनुसार सालम्ब शीर्षासन वास्तव में अग्रबाहु और कंधों पर टिका आसन है—गर्दन पर भार डालने वाला आसन नहीं। अर्ध पिंच मयूरासन (डॉल्फिन आसन) कंधों की सेरेटस मांसपेशियों में वह सटीक उठाव पैदा करता है जिससे सिर जमीन से हल्का ऊपर भी रह सकता है और ग्रीवा (गर्दन की रीढ़) पूरी तरह सुरक्षित रहती है।",
            cues: [
              "यदि डॉल्फिन आसन में सिर मैट को छूने लगे, तो कोहनियों से ज़मीन को और मज़बूती से नीचे दबाएँ।",
              "दोनों हाथों से विपरीत कोहनियाँ पकड़कर कंधों के बराबर सटीक दूरी निर्धारित करें।",
            ],
          },
          {
            heading: "2. चरणबद्ध संरेखण एवं अग्रबाहु त्रिकोण",
            body: "घुटनों के बल आकर दोनों हाथों से विपरीत कोहनियाँ पकड़ें ताकि कोहनियाँ ठीक कंधों के नीचे रहें। कोहनियों को उसी स्थान पर स्थिर रखते हुए अग्रबाहु आगे लाएँ और उंगलियों को आपस में गूँथ लें। पंजों को मोड़ें, श्वास छोड़ते हुए घुटने ऊपर उठाएँ और कूल्हों को आकाश की ओर ले जाएँ। अब पंजों से छोटे-छोटे कदम चलते हुए कोहनियों के थोड़ा पास आएँ और कंधों को लगातार ऊपर उठाए रखें ताकि सिर मैट से पूरी तरह मुक्त रहे।",
            cues: [
              "कोहनियों को बाहर की ओर फैलने न दें; उन्हें कंधों की चौड़ाई में बांधकर रखें।",
              "सामने की निचली पसलियों को भीतर समेटें ताकि पीठ में अनावश्यक मोड़ न आए।",
            ],
          },
          {
            heading: "3. श्वसन लय एवं स्कैपुला सक्रियण",
            body: "पूरक करते समय दोनों स्कैपुला (कंधे की हड्डियों) के बीच प्राणवायु का विस्तार अनुभव करें। रेचक करते समय कोहनियों को मैट में दबाकर सिर और ज़मीन के बीच की दूरी बढ़ाएँ।",
          },
          {
            heading: "4. चरण 3 में प्रवेश के मानदंड",
            body: "जब आप 45 सेकंड के तीन सेट तक शांत नासिका श्वास के साथ डॉल्फिन आसन को स्थिर रख सकें और सिर व मैट के बीच पर्याप्त स्थान बना रहे, तब आप चरण 3 (सालम्ब शीर्षासन टक प्रेप) के लिए तैयार हैं।",
          },
          {
            heading: "5. सावधानियाँ",
            body: "जैसे ही कंधे थकने लगें या कोहनियाँ फैलने लगें, तुरंत घुटने नीचे रखकर बालासन में विश्राम करें। कंधे की तीव्र चोट में अभ्यास न करें।",
          },
        ],
      },
      {
        id: FITNESS_LESSON_IDS.YOGA_STEP_3_TUCK_PREP,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.YOGA_SHIRSHASANA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.YOGA_STEP_2_DOLPHIN,
        stepOrder: 3,
        slug: "salamba-shirshasana-tucked-knees-prep",
        discipline: "YOGA",
        style: "Hatha",
        category: "Inversions",
        difficulty: "INTERMEDIATE",
        durationMinutes: 18,
        sanskritOrAltName: "अर्ध सालम्ब शीर्षासन • Tucked Forearm Headstand Prep",
        titleEn: "Salamba Shirshasana Prep (Tucked Knees Balance)",
        titleHi: "सालम्ब शीर्षासन अभ्यास — संकुचित घुटना संतुलन (टक्ड प्रेप)",
        subtitleEn:
          "Learn never to kick up: walk hips vertically over shoulders and float one then both knees softly to the chest near a wall.",
        subtitleHi:
          "बिना झटके या किक मारे कूल्हों को कंधों के ठीक ऊपर लाकर घुटनों को वक्ष के पास संतुलित करना सीखें।",
        youtubeVideoId: "SjbSQZkbM8c",
        targetMusclesPrimary: ["core", "shoulders", "forearms_wrists", "hip_flexors"],
        targetMusclesSecondary: ["upper_back", "arms", "lower_back", "neck_traps"],
        targetOrgans: [
          "brain_nervous",
          "thyroid",
          "heart_circulation",
          "digestive",
          "spine_chakra",
        ],
        readerSectionsEn: [
          {
            heading: "1. The Golden Rule of Inversions: Float, Never Kick",
            body: "Kicking into Headstand throws uncontrolled momentum onto the cervical spine and teaches poor balance habits. Tucked Salamba Shirshasana Prep trains pure leverage: when your hips walk far enough forward to stack directly above your shoulders, your feet naturally grow weightless and float into a compact tuck.",
            cues: [
              "Set up 6 inches away from a wall behind you as a calm safety net—avoid leaning heavily on it.",
              "85–90% of your weight stays rooted in the forearms and wrists; the crown only kisses the mat.",
            ],
          },
          {
            heading: "2. Tripod Forearm Basket & Crown Placement",
            body: "Measure shoulder-width elbows on a folded mat, interlace fingers snugly (tucking the bottom pinky finger inward so it is not crushed), and form an equilateral forearm triangle. Place the very center of your crown (Bregma/Sahasrara—where a book balances flat on your head, never the forehead or back of the skull) lightly on the mat with the back of the head cradled against your palms. Lift knees as in Dolphin Pose and walk toes inward until your torso approaches vertical.",
            cues: [
              "Draw one heel quietly to your glute while keeping the other toe tip lightly on the mat.",
              "Engage transverse core to float the second heel up, hugging knees compactly into the chest.",
              "Continuously press forearms down to lift shoulders away from the ears.",
            ],
          },
          {
            heading: "3. Breath Steadiness in the Egg Tuck",
            body: "Breathe silently through the nose for five to eight slow cycles in the tucked balance. Notice how every exhale anchors your lower ribs and keeps your center of gravity directly above your forearm triangle.",
          },
          {
            heading: "4. Exiting with Control & Readiness for Full Shirshasana",
            body: "Lower one foot then the other slowly back to the mat without collapsing, then rest for at least six breaths in Balasana. When you can hold the freestanding tucked position away from the wall for thirty calm seconds, you are ready to extend upward into full Salamba Shirshasana.",
          },
          {
            heading: "5. Safety & Contraindications",
            body: "Do not practice with cervical spondylosis, disc herniation, detached retina, glaucoma, or untreated high blood pressure. Never turn your head sideways once inverted.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. शीर्षासन का स्वर्ण नियम: उछलें नहीं, संतुलन से तैरें",
            body: "शीर्षासन में पैर झटककर (किक मारकर) ऊपर जाना गर्दन पर अचानक दबाव डालता है और संतुलन बिगाड़ता है। संकुचित घुटना अभ्यास (टक्ड प्रेप) शुद्ध गुरुत्वाकर्षण और कोर नियंत्रण सिखाता है—जब कूल्हे चलते हुए कंधों के ठीक ऊपर आ जाते हैं, तो पंजे स्वतः हल्के होकर बिना झटके के ऊपर उठने लगते हैं।",
            cues: [
              "सुरक्षा के लिए दीवार से लगभग 6 इंच की दूरी पर मैट बिछाएँ, परंतु दीवार पर टिकने की आदत न डालें।",
              "शरीर का 85–90% भार अग्रबाहुओं पर रहे; सिर का मध्य भाग केवल हल्के स्पर्श में रहे।",
            ],
          },
          {
            heading: "2. अग्रबाहु घेरा एवं ब्रह्मरंध्र (सिर के मध्य) का सही स्थान",
            body: "कोहनियों को कंधों की चौड़ाई पर रखकर उंगलियों को आपस में गूँथ लें (नीचे वाली छोटी उंगली को भीतर मोड़ लें ताकि वह दबे नहीं)। सिर के बिल्कुल मध्य भाग को—न कि माथे या सिर के पिछले हिस्से को—हल्के से मैट पर रखें और हथेलियों से सिर के पिछले भाग को सहारा दें। डॉल्फिन आसन की तरह घुटने उठाएँ और पंजों से छोटे कदम चलते हुए तब तक पास आएँ जब तक आपकी पीठ लगभग सीधी ऊर्ध्वाधर न हो जाए। अब एक घुटने को वक्ष के पास मोड़ें और कोर सक्रिय कर दूसरे पैर को भी धीरे से समेट लें।",
            cues: [
              "दोनों एड़ियों को नितंबों के पास समेटकर रखें और घुटनों को छाती के समीप स्थिर करें।",
              "कोहनियों से ज़मीन को लगातार नीचे दबाते रहें ताकि कंधे कानों से दूर उठे रहें।",
            ],
          },
          {
            heading: "3. उल्टी अवस्था में शांत श्वसन",
            body: "इस संकुचित संतुलन में पाँच से आठ धीमी नासिका श्वासों तक रुकें। श्वास न रोकें; शांत प्रश्वास आपकी कोर मांसपेशियों को भीतर से स्थिर रखता है।",
          },
          {
            heading: "4. सुरक्षित वापसी एवं पूर्ण शीर्षासन की पात्रता",
            body: "बिना धम्म से गिरे धीरे-धीरे एक-एक पंजा वापस मैट पर रखें और कम से कम छह श्वासों तक बालासन में विश्राम करें। जब आप बिना दीवार छुए 30 सेकंड तक इस संकुचित अवस्था में स्थिर रह सकें, तब पूर्ण सालम्ब शीर्षासन में पैर ऊपर फैलाने का समय आ गया है।",
          },
          {
            heading: "5. सावधानियाँ एवं वर्जनाएँ",
            body: "सर्वाइकल स्पॉन्डिलाइटिस, स्लिप डिस्क, उच्च रक्तचाप या नेत्र दबाव होने पर यह अभ्यास न करें। आसन के दौरान सिर को कभी भी दाएँ-बाएँ न घुमाएँ।",
          },
        ],
      },
      {
        id: FITNESS_LESSON_IDS.YOGA_STEP_4_SHIRSHASANA,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.YOGA_SHIRSHASANA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.YOGA_STEP_3_TUCK_PREP,
        stepOrder: 4,
        slug: "salamba-shirshasana-supported-headstand",
        discipline: "YOGA",
        style: "Hatha",
        category: "Inversions",
        difficulty: "ADVANCED",
        durationMinutes: 22,
        sanskritOrAltName: "सालम्ब शीर्षासन • Salamba Shirshasana (King of Asanas)",
        titleEn: "Salamba Shirshasana (Supported Hatha Headstand)",
        titleHi: "सालम्ब शीर्षासन — आसनों का राजा (पूर्ण हठ संरेखण)",
        subtitleEn:
          "Target Mastery Pose: unfold vertically from the tucked balance into luminous stillness, steady horizontal drishti, and effortless breath.",
        subtitleHi:
          "लक्ष्य सिद्धि आसन: संकुचित संतुलन से पैरों को आकाश की ओर सीधा विस्तार देते हुए पूर्ण स्थिरता, दृष्टि और प्राण संतुलन प्राप्त करें।",
        youtubeVideoId: "EDXgOM_I8qY",
        targetMusclesPrimary: ["core", "shoulders", "forearms_wrists", "glutes", "quads"],
        targetMusclesSecondary: ["upper_back", "lower_back", "arms", "neck_traps", "calves"],
        targetOrgans: [
          "brain_nervous",
          "thyroid",
          "heart_circulation",
          "lungs_respiratory",
          "digestive",
          "spine_chakra",
        ],
        readerSectionsEn: [
          {
            heading: "1. Classical Hatha Essence — Why Shirshasana Is Called King of Asanas",
            body: "In the Hatha Yoga Pradipika and classical yoga tradition, Salamba Shirshasana is revered for reversing habitual gravitational pull on the cardiovascular, lymphatic, and neuro-endocrine systems. Venous return from the lower extremities flows effortlessly back to the heart, cerebral perfusion refreshes mental clarity, and full-body proprioception demands complete present-moment equanimity.",
            cues: [
              "Mastery is measured by effortless quiet breathing, never by forcing holding time.",
              "Always enter through Steps 1–3 alignment: active forearm press and zero kicking.",
            ],
          },
          {
            heading: "2. Step-by-Step Unfolding from Tuck to Full Vertical Line",
            body: "Enter your steady Tucked Headstand from Step 3 with forearms rooted firmly and shoulders elevated away from your ears. Keeping your knees bent first, slowly lift both knees toward the sky until your thighs align vertically over your pelvis—pausing for one breath here to prevent your lower ribs from flaring forward. Finally, engage your inner thighs, glutes, and quadriceps to extend both shins and feet smoothly upward into one plumb line from crown to heels. Activate Flointed feet (balls of the big toes reaching high).",
            cues: [
              "Knit front ribs inward and lengthen tailbone toward heels to avoid a 'banana-back' arch.",
              "Squeeze inner thighs gently together as if holding a thin yoga block between them.",
              "Fix your Drishti (soft focal gaze) on a single eye-level point directly in front of you.",
            ],
          },
          {
            heading: "3. Pranic Stillness & Breathing Pattern",
            body: "Settle into subtle, noiseless diaphragmatic breathing at a calm five-second inhale and five-second exhale rhythm. Feel the upward energy line lifting through the balls of your feet while the downward grounding current roots evenly through wrists and elbows.",
          },
          {
            heading: "4. Controlled Descent & Mandatory Counter-Pose",
            body: "Never drop down abruptly. Exhale, bend knees back toward the chest or hinge smoothly from the hips with core control until toes touch the mat lightly. Immediately rest forehead down in Balasana (Child's Pose) for forty-five to sixty seconds so blood pressure equalizes smoothly before sitting upright.",
          },
          {
            heading: "5. Precautions & Practice Wisdom",
            body: "Practice on an empty stomach (at least three hours after meals). Skip inversions on days of severe fatigue, migraine, neck stiffness, ocular pressure conditions, or cardiovascular instability.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. हठ योग परंपरा में 'आसनों का राजा' — दार्शनिक एवं वैज्ञानिक महत्व",
            body: "हठ योग प्रदीपिका और पारंपरिक योग शास्त्रों में सालम्ब शीर्षासन को 'आसनों का राजा' कहा गया है। गुरुत्वाकर्षण की दिशा उलटने से पैरों से हृदय की ओर शिरापरक रक्त प्रवाह सहज होता है, मस्तिष्क व पिट्यूटरी-थायरॉइड तंत्र को ताज़ा रक्त संचार मिलता है, और मन वर्तमान क्षण की पूर्ण एकाग्रता में स्थिर हो जाता है।",
            cues: [
              "शीर्षासन की सिद्धि समय की लंबाई से नहीं, बल्कि श्वास की सहज शांति और स्थिरता से मापी जाती है।",
              "सदैव चरण 3 के नियंत्रित संकुचित प्रवेश से ही ऊपर उठें—कभी झटके से प्रवेश न करें।",
            ],
          },
          {
            heading: "2. संकुचित अवस्था से पूर्ण ऊर्ध्वाधर संरेखण (Step-by-Step)",
            body: "चरण 3 की स्थिर संकुचित (टक्ड) अवस्था में आने के बाद कोहनियों का दबाव बनाए रखें। पहले घुटनों को मुड़ा रखते हुए केवल जाँघों को धीरे-धीरे ऊपर आकाश की ओर सीधा करें ताकि घुटने छत की ओर इंगित करें—यहाँ एक श्वास रुककर पसलियों को भीतर स्थिर करें। इसके पश्चात भीतरी जंघाओं, ग्लूट्स और क्वाड्रिसेप्स को सक्रिय करते हुए दोनों पंजों को शांत नियंत्रण के साथ सीधा ऊपर फैलाएँ ताकि सिर से एड़ी तक एक सीधी लंबवत रेखा बन जाए।",
            cues: [
              "कमर को केले की तरह मुड़ने (आर्च बनने) से बचाने के लिए निचली पसलियों को भीतर और टेलबोन को एड़ियों की ओर लंबा रखें।",
              "दोनों भीतरी जंघाओं को हल्का आपस में मिलाकर रखें जिससे शरीर एक अखंड स्तंभ की तरह हल्का महसूस हो।",
              "सामने किसी एक स्थिर बिंदु पर कोमल दृष्टि (दृष्टि एकाग्रता) टिकाएँ।",
            ],
          },
          {
            heading: "3. प्राण स्थिरता एवं श्वसन पैटर्न",
            body: "पाँच सेकंड पूरक और पाँच सेकंड रेचक की सूक्ष्म, शांत नासिका श्वास बनाए रखें। अनुभव करें कि अग्रबाहु धरती में स्थिर हैं और पंजों के अग्रभाग से शरीर ऊपर की ओर सहज रूप से उठ रहा है।",
          },
          {
            heading: "4. नियंत्रित अवरोहण एवं अनिवार्य बालासन विश्राम",
            body: "अचानक झटके से नीचे न उतरें। प्रश्वास करते हुए घुटनों को पुनः वक्ष के पास मोड़ें और धीरे से पंजों को मैट पर उतारें। उतरते ही तुरंत सिर ऊपर न उठाएँ—45 से 60 सेकंड तक बालासन में माथा टिकाकर विश्राम करें ताकि रक्तचाप पूर्णतः सामान्य हो सके।",
          },
          {
            heading: "5. सावधानियाँ एवं साधना नियम",
            body: "सदैव खाली पेट (भोजन के कम से कम तीन घंटे बाद) अभ्यास करें। गर्दन में अकड़न, माइग्रेन, अत्यधिक थकान, उच्च रक्तचाप या नेत्र विकार होने पर शीर्षासन न करें।",
          },
        ],
      },

      // ======================================================================
      // PATH 2: CALISTHENICS (4 Steps: Scapula/Hollow -> Freestanding Handstand)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_1_HOLLOW,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_HANDSTAND,
        primaryPrerequisiteId: null,
        stepOrder: 1,
        slug: "scapular-pushups-and-hollow-body-hold",
        discipline: "CALISTHENICS",
        style: "Bodyweight Skill",
        category: "Spine & Core",
        difficulty: "BEGINNER",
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
        readerSectionsEn: [
          {
            heading: "1. Biomechanical Purpose — Building a Rigid Gymnastics Line",
            body: "A clean handstand is simply an upside-down Hollow Body Hold balanced over actively elevated shoulders. When athletes skip hollow-body compression and scapular control, their lower back arches into an unstable banana curve overhead, overloading the wrists and lumbar spine.",
            cues: [
              "Zero daylight under your lower back during every second of the Hollow Body Hold.",
              "Keep elbows 100% locked during Scapular Push-Ups—movement comes purely from the shoulder blades.",
            ],
          },
          {
            heading: "2. Step-by-Step Execution",
            body: "Part A — Scapular Push-Ups: Assume a high plank with hands beneath shoulders and elbows locked straight. Without bending your arms, let your chest sink cleanly between your shoulder blades (retraction), then drive the floor hard away to dome your upper back (protraction) for 12 controlled reps. Part B — Hollow Body Hold: Lie supine, press your lumbar spine flat into the mat, curl shoulder blades off the floor, and extend legs and overhead arms only as low as you can maintain total lower-back contact for 30 seconds.",
            cues: [
              "Start in a tucked-knee or single-leg hollow hold if your lower back lifts off the mat.",
              "Point toes actively and squeeze inner thighs together to unify lower-body tension.",
            ],
          },
          {
            heading: "3. Breathing Under Isometric Core Bracing",
            body: "Practice shallow lateral rib breathing while keeping the abdominal wall braced—never hold your breath to survive the 30-second timer. Being able to breathe smoothly under isometric tension is essential once inverted.",
          },
          {
            heading: "4. Progression Standard for Step 2",
            body: "Complete 3 sets of 12 strict Scapular Push-Ups paired with 3 sets of 35-second full Hollow Body Holds (arms by ears, lumbar glued down) to unlock Elevated Pike Push-Ups.",
          },
          {
            heading: "5. Wrist Prep & Precautions",
            body: "Warm up wrist extension with gentle palm pulses and finger push-ups for two minutes prior to plank work. Stop the set immediately if your lumbar spine loses floor contact.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. बायोमैकेनिकल उद्देश्य — अखंड शरीर रेखा का निर्माण",
            body: "एक सटीक हैंडस्टैंड वास्तव में उल्टी दिशा में किया गया 'हॉलो बॉडी होल्ड' ही है। जो साधक कोर संपीड़न और स्कैपुला नियंत्रण को छोड़कर सीधे हैंडस्टैंड का प्रयास करते हैं, उनकी कमर हवा में मुड़ जाती है जिससे संतुलन बिगड़ता है और कलाई व निचली रीढ़ पर अनावश्यक दबाव पड़ता है।",
            cues: [
              "हॉलो बॉडी होल्ड के प्रत्येक सेकंड में निचली कमर और मैट के बीच ज़रा भी खाली जगह न रहे।",
              "स्कैपुलर पुश-अप्स में कोहनियाँ पूरी तरह सीधी लॉक रहें—गति केवल कंधे की हड्डियों से हो।",
            ],
          },
          {
            heading: "2. चरणबद्ध अभ्यास विधि",
            body: "भाग क — स्कैपुलर पुश-अप्स: हाई प्लैंक में हथेलियाँ कंधों के नीचे रखें और कोहनियाँ सीधी लॉक करें। बिना बाँह मोड़े छाती को कंधों के बीच हल्का नीचे जाने दें और फिर ज़मीन को ज़ोर से धकेलते हुए ऊपरी पीठ को गोल उभार दें (12 नियंत्रित आवृत्तियाँ)। भाग ख — हॉलो बॉडी होल्ड: पीठ के बल लेटकर निचली कमर को मैट से चिपकाएँ, कंधों को ज़मीन से थोड़ा ऊपर उठाएँ और पैरों व हाथों को केवल उतना ही फैलाएँ जहाँ तक कमर मैट से चिपकी रहे (30 सेकंड होल्ड)।",
            cues: [
              "यदि कमर ऊपर उठने लगे तो पहले घुटने मोड़कर (टक्ड हॉलो) अभ्यास करें।",
              "पंजों को आगे की ओर तानकर और जंघाओं को मिलाकर रखें।",
            ],
          },
          {
            heading: "3. कोर तनाव के साथ नियंत्रित श्वसन",
            body: "पेट की मांसपेशियों को सक्रिय रखते हुए पसलियों के पार्श्व भाग में शांत श्वास लें—समय पूरा करने के लिए साँस को रोकें नहीं।",
          },
          {
            heading: "4. चरण 2 में आगे बढ़ने का मानक",
            body: "जब आप 12 स्कैपुलर पुश-अप्स और 35 सेकंड के पूर्ण हॉलो बॉडी होल्ड के 3 सेट साफ़ तकनीक से पूरे कर लें, तब एलिवेटेड पाइक पुश-अप्स पर आगे बढ़ें।",
          },
          {
            heading: "5. कलाई वॉर्म-अप एवं सावधानियाँ",
            body: "अभ्यास से पहले दो मिनट कलाई घुमाने और उंगलियों की स्ट्रेचिंग अवश्य करें। कमर मैट से उठते ही सेट रोककर रूप सुधारें।",
          },
        ],
      },
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_2_PIKE,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_HANDSTAND,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.CALI_STEP_1_HOLLOW,
        stepOrder: 2,
        slug: "elevated-pike-push-ups",
        discipline: "CALISTHENICS",
        style: "Bodyweight Skill",
        category: "Push",
        difficulty: "INTERMEDIATE",
        durationMinutes: 18,
        sanskritOrAltName: "एलिवेटेड पाइक पुश-अप्स • Vertical Overhead Push Strength",
        titleEn: "Elevated Pike Push-Ups",
        titleHi: "एलिवेटेड पाइक पुश-अप्स — ऊर्ध्वाधर पुशिंग शक्ति",
        subtitleEn:
          "Forge vertical deltoid, triceps, and upper-chest pressing strength along a clean tripod head-to-hands vector.",
        subtitleHi:
          "पैरों को ऊँचाई पर रखकर कंधों, ट्राइसेप्स और अग्रबाहु त्रिकोण में हैंडस्टैंड के लिए आवश्यक ऊर्ध्वाधर पुश शक्ति बनाएँ।",
        youtubeVideoId: "2fY3DHUZLOs",
        targetMusclesPrimary: ["shoulders", "arms", "chest", "upper_back"],
        targetMusclesSecondary: ["core", "forearms_wrists", "hamstrings", "neck_traps"],
        targetOrgans: ["heart_circulation", "lungs_respiratory", "brain_nervous"],
        readerSectionsEn: [
          {
            heading: "1. The Tripod Vector — Why Pike Push-Ups Transfer Directly to Handstands",
            body: "Standard push-ups train horizontal pressing, whereas handstands demand vertical overhead shoulder elevation and pressing endurance. Elevating your feet onto a low box or bench stacks your hips directly over your shoulders, mimicking 75–85% of bodyweight overhead load safely.",
            cues: [
              "Always travel forward at the bottom so your head and two hands form a triangle—never drop your head between your palms.",
            ],
          },
          {
            heading: "2. Step-by-Step Biomechanics",
            body: "Place your toes or balls of the feet on a stable knee-height box or bench and walk your hands back until your torso approaches vertical. Grip the mat actively with all ten fingertips (cambered hand grip). Inhale as you bend your elbows backward at a 45-degree angle—not flared out sideways—shifting your crown forward ahead of your fingertips to lightly kiss a folded towel. Exhale and press forcefully back to full scapular elevation at the top.",
            cues: [
              "Keep forearms completely vertical to the floor at the bottom of every rep.",
              "Finish every rep by pushing your ears between your biceps into full shoulder elevation.",
            ],
          },
          {
            heading: "3. Tempo & Breathing Rhythm",
            body: "Use a three-second controlled eccentric descent (inhaling), a brief one-second pause just above the mat, and a crisp concentric drive upward (exhaling through pursed lips or nose).",
          },
          {
            heading: "4. Progression Target for Step 3",
            body: "Achieving 3 clean sets of 8–10 Elevated Pike Push-Ups with vertical forearms and full lockout ensures your shoulders have ample endurance to practice Chest-to-Wall Handstand holds without collapsing.",
          },
          {
            heading: "5. Precautions",
            body: "Begin with feet on the floor (standard Pike Push-Up) if your elbows flare outward on an elevated surface. Place a soft cushion at the head target zone rather than bouncing off a hard floor.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. ट्राइपॉड कोण — पाइक पुश-अप्स हैंडस्टैंड के लिए क्यों अनिवार्य हैं?",
            body: "सामान्य पुश-अप्स क्षैतिज दबाव सिखाते हैं, जबकि हैंडस्टैंड के लिए कंधों में ऊर्ध्वाधर (सिर के ऊपर) दबाव सहने की क्षमता चाहिए। पैरों को बेंच या बॉक्स पर रखकर किए गए एलिवेटेड पाइक पुश-अप्स कूल्हों को कंधों के ठीक ऊपर ले आते हैं और शरीर के 75–85% भार को सुरक्षित रूप से साधना सिखाते हैं।",
            cues: [
              "नीचे जाते समय सिर हमेशा दोनों हथेलियों से आगे जाकर एक त्रिकोण (Triangle) बनाए—हथेलियों के बीच सीधा नीचे न जाए।",
            ],
          },
          {
            heading: "2. चरणबद्ध तकनीक एवं हाथ की पकड़",
            body: "पंजों को घुटने की ऊँचाई वाले स्थिर बॉक्स या बेंच पर रखें और हाथों को पीछे चलते हुए धड़ को लगभग ऊर्ध्वाधर लाएँ। उंगलियों के पोरों से मैट को मज़बूती से पकड़ें। श्वास लेते हुए कोहनियों को बाहर फैलाने के बजाय 45 डिग्री पीछे मोड़ें और सिर को हथेलियों से आगे झुकाएँ ताकि अग्रबाहु फर्श से बिल्कुल लंबवत रहें। श्वास छोड़ते हुए पूरी ताकत से वापस ऊपर धकेलें और शीर्ष पर कंधों को पूरा ऊपर उठाएँ।",
            cues: [
              "प्रत्येक रेप के निचले बिंदु पर कलाई के ठीक ऊपर कोहनी लंबवत होनी चाहिए।",
              "ऊपर आकर कानों को भुजाओं के बीच लाते हुए स्कैपुला को पूर्णतः ऊँचा उठाएँ।",
            ],
          },
          {
            heading: "3. टेम्पो एवं श्वसन समन्वय",
            body: "तीन सेकंड में नियंत्रित रूप से नीचे उतरें (श्वास लेते हुए), नीचे एक सेकंड का ठहराव रखें और ऊर्जा के साथ ऊपर धकेलें (श्वास छोड़ते हुए)।",
          },
          {
            heading: "4. चरण 3 के लिए पात्रता लक्ष्य",
            body: "जब आप सटीक त्रिकोण कोण और पूर्ण लॉकआउट के साथ 8 से 10 एलिवेटेड पाइक पुश-अप्स के 3 सेट कर सकें, तब आप चेस्ट-टू-वॉल हैंडस्टैंड संरेखण के लिए तैयार हैं।",
          },
          {
            heading: "5. सावधानियाँ",
            body: "यदि कोहनियाँ बाहर फैल रही हों तो पहले पैरों को ज़मीन पर रखकर साधारण पाइक पुश-अप्स से शुरुआत करें। सिर के नीचे मुलायम तौलिया या कुशन रखें।",
          },
        ],
      },
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_3_WALL_HS,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_HANDSTAND,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.CALI_STEP_2_PIKE,
        stepOrder: 3,
        slug: "chest-to-wall-handstand-alignment",
        discipline: "CALISTHENICS",
        style: "Bodyweight Skill",
        category: "Balance",
        difficulty: "INTERMEDIATE",
        durationMinutes: 20,
        sanskritOrAltName: "चेस्ट-टू-वॉल हैंडस्टैंड • Strict Stacked Wall Line",
        titleEn: "Chest-to-Wall Handstand Alignment",
        titleHi: "चेस्ट-टू-वॉल हैंडस्टैंड संरेखण — सीधी रेखा एवं उंगली संतुलन",
        subtitleEn:
          "Face the wall to enforce strict hollow-body stacking and learn fingertip heel-pull balance drills.",
        subtitleHi:
          "दीवार की ओर मुख करके केले जैसी मुड़ी कमर को सुधारें और उंगलियों के दबाव से शरीर को दीवार से हल्का अलग संतुलित करना सीखें।",
        youtubeVideoId: "n2LuZBT1vr8",
        targetMusclesPrimary: ["shoulders", "core", "forearms_wrists", "arms", "upper_back"],
        targetMusclesSecondary: ["glutes", "quads", "calves", "neck_traps"],
        targetOrgans: ["brain_nervous", "heart_circulation", "spine_chakra", "lungs_respiratory"],
        readerSectionsEn: [
          {
            heading: "1. Why Facing the Wall Beats Kicking Back-to-Wall",
            body: "Kicking up with your back facing the wall often encourages an arched lower back and closed shoulder angle. Walking up Chest-to-Wall forces pure gymnastics alignment: only your pointed toes and optionally your chest touch the wall, teaching your ribs to tuck and your shoulders to open to 180 degrees.",
            cues: [
              "Always plan and rehearse your cartwheel exit sideways before walking close to the wall.",
            ],
          },
          {
            heading: "2. Wall Walk Setup & Fingertip Camber",
            body: "Start in a push-up position with your heels against the baseboard. Walk your feet slowly up the wall while walking your hands inward until your wrists sit 6 to 8 inches from the wall. Spread fingers wide and bend the first knuckles slightly ('spider grip') so you can press your fingertips down like brakes. Push tall through your shoulders, tuck your tailbone toward your heels, and rest only the tops of your pointed toes against the wall.",
            cues: [
              "Press fingertips hard into the floor to feel your toes float half an inch off the wall for 2–3 seconds at a time.",
              "Gaze steadily at the space directly between your thumbs without cranking your neck.",
            ],
          },
          {
            heading: "3. Inverted Breath & Endurance Accumulation",
            body: "Breathe calmly into the lateral ribcage while keeping glutes and lower abs softly co-contracted. Accumulate four to five clean 30-second holds with ninety seconds of wrist recovery between sets.",
          },
          {
            heading: "4. Exit Technique & Readiness for Freestanding Balance",
            body: "Either walk hands forward smoothly back down or execute a clean quarter-turn cartwheel bail to one side. Once you can hold a 45-second stacked line 6 inches from the wall and float toes off repeatedly via fingertip pressure, move on to Step 4.",
          },
          {
            heading: "5. Safety & Space Clearance",
            body: "Clear at least two meters of open floor space on both sides for safe cartwheel exits. Never hold a wall handstand to total muscular failure—bail out while you still have two reps of shoulder strength in reserve.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. दीवार की ओर मुख करना (Chest-to-Wall) सर्वश्रेष्ठ क्यों है?",
            body: "पीठ को दीवार की ओर करके किक मारने से अक्सर कमर में मोड़ आ जाता है और कंधों का कोण बंद रह जाता है। इसके विपरीत चेस्ट-टू-वॉल (दीवार की ओर मुख करके) ऊपर चलने से शरीर स्वतः सीधी हॉलो रेखा में आ जाता है—जहाँ केवल पंजों के ऊपरी सिरे दीवार को हल्का स्पर्श करते हैं और कंधे 180 डिग्री खुलते हैं।",
            cues: [
              "दीवार के बिल्कुल पास जाने से पहले बगल से सुरक्षित उतरने (कार्टव्हील एग्जिट) का अभ्यास अवश्य कर लें।",
            ],
          },
          {
            heading: "2. वॉल-वॉक प्रवेश एवं 'स्पाइडर ग्रिप' उंगली नियंत्रण",
            body: "दीवार के पास पुश-अप स्थिति से शुरू करें और पैरों को धीरे-धीरे दीवार पर ऊपर चलाते हुए हाथों को दीवार से 6–8 इंच की दूरी तक भीतर लाएँ। उंगलियों को फैलाकर पहले जोड़ों को हल्का मोड़ें (स्पाइडर ग्रिप) ताकि उंगलियों के पोर ब्रेक की तरह काम करें। कंधों से ज़मीन को पूरी ऊँचाई तक धकेलें, टेलबोन को एड़ियों की ओर समेटें और केवल तने हुए पंजों को दीवार से हल्का छूने दें।",
            cues: [
              "उंगलियों के पोरों को फर्श में दबाएँ और महसूस करें कि पंजे 2–3 सेकंड के लिए दीवार से स्वतः अलग होकर हवा में तैरने लगते हैं।",
              "गर्दन को अधिक मोड़े बिना दोनों अंगूठों के बीच फर्श के एक बिंदु पर दृष्टि टिकाएँ।",
            ],
          },
          {
            heading: "3. श्वसन नियंत्रण एवं सहनशक्ति",
            body: "ग्लूट्स और निचले उदर को सक्रिय रखते हुए पसलियों में शांत श्वास लें। प्रत्येक सेट के बीच 90 सेकंड कलाई विश्राम लेते हुए 30 सेकंड के 4–5 स्वच्छ सेट पूरे करें।",
          },
          {
            heading: "4. सुरक्षित निकास एवं चरण 4 की तैयारी",
            body: "उतरने के लिए हाथों को वापस आगे चलाएँ या एक तरफ़ नियंत्रित कार्टव्हील मोड़ से नीचे उतरें। जब आप 45 सेकंड तक सीधी रेखा रख सकें और उंगलियों के दबाव से बार-बार दीवार से संतुलन साध सकें, तब फ्रीस्टैंडिंग हैंडस्टैंड का अभ्यास शुरू करें।",
          },
          {
            heading: "5. सुरक्षा एवं स्थान की स्वच्छता",
            body: "दोनों ओर कम से कम दो मीटर खुला स्थान रखें। कंधों के पूरी तरह थकने तक प्रतीक्षा न करें—हमेशा थोड़ी ऊर्जा शेष रहते सुरक्षित रूप से नीचे उतरें।",
          },
        ],
      },
      {
        id: FITNESS_LESSON_IDS.CALI_STEP_4_FREE_HS,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.CALISTHENICS_HANDSTAND,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.CALI_STEP_3_WALL_HS,
        stepOrder: 4,
        slug: "freestanding-handstand-balance",
        discipline: "CALISTHENICS",
        style: "Bodyweight Skill",
        category: "Balance",
        difficulty: "ADVANCED",
        durationMinutes: 25,
        sanskritOrAltName: "फ्रीस्टैंडिंग हैंडस्टैंड • Freestanding Handstand Mastery",
        titleEn: "Freestanding Handstand Balance",
        titleHi: "फ्रीस्टैंडिंग हैंडस्टैंड संतुलन — पूर्ण स्वायत्त नियंत्रण",
        subtitleEn:
          "Target Mastery Skill: enter via controlled scissor kick-up and balance effortlessly in open space through fingertip-and-palm feedback.",
        subtitleHi:
          "लक्ष्य कौशल सिद्धि: नियंत्रित सिज़र प्रवेश और हथेली-उंगली के सूक्ष्म दबाव से खुले स्थान में शांत फ्रीस्टैंडिंग संतुलन साधें।",
        youtubeVideoId: "RH3n55NnJg8",
        targetMusclesPrimary: [
          "shoulders",
          "forearms_wrists",
          "core",
          "arms",
          "upper_back",
          "glutes",
        ],
        targetMusclesSecondary: ["quads", "calves", "hip_flexors", "lower_back", "neck_traps"],
        targetOrgans: [
          "brain_nervous",
          "heart_circulation",
          "lungs_respiratory",
          "spine_chakra",
        ],
        readerSectionsEn: [
          {
            heading: "1. The Physics of Freestanding Balance",
            body: "Just as your toes and heels constantly rebalance you when standing upright on two feet, your fingertips and palm heels act as your inverted feet in a freestanding handstand. Over-falling toward your back is corrected by pressing hard through the fingertips; under-falling toward your feet is corrected by shifting subtly into the heel of the palm and pressing shoulders slightly forward.",
            cues: [
              "Keep elbows 100% locked and shoulders elevated so corrections travel instantly from wrists to toes.",
            ],
          },
          {
            heading: "2. Controlled Scissor Kick-Up & Stacking",
            body: "Stand in a short lunge with arms already locked by your ears. Reach your palms flat onto the floor shoulder-width apart while shifting your shoulders directly over your wrists. Float your lead leg straight up first like a pendulum while pushing gently off the bottom toe—keep the legs split briefly in a scissor shape until your hips stack cleanly over your shoulders, then draw both legs smoothly together into one unified vertical line.",
            cues: [
              "Avoid throwing both legs wildly at once; the split-leg scissor entry gives you huge balance margin.",
              "Fix your gaze on one tiny speck on the floor between your index fingers.",
              "Point toes tall toward the ceiling as if suspended by a cable.",
            ],
          },
          {
            heading: "3. Quiet Breathing & Micro-Corrections",
            body: "Once stacked, keep your breathing rhythmic and unhurried. Make micro-adjustments solely at the wrists and fingers rather than bending elbows or swinging hips.",
          },
          {
            heading: "4. Graceful Cartwheel Bail & Practice Programming",
            body: "Whenever you travel past your fingertip recovery threshold, pivot ninety degrees onto one leading hand and step one foot cleanly down in a quarter-cartwheel. Practice freestanding balance fresh at the beginning of sessions for 10–15 quality attempts with full rest.",
          },
          {
            heading: "5. Precautions & Longevity",
            body: "Respect wrist recovery volume: alternate intense freestanding days with mobility and active recovery, and discontinue immediately if sharp dorsal wrist impingement occurs.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. स्वतंत्र हस्त-संतुलन का भौतिक विज्ञान",
            body: "जिस प्रकार सीधे खड़े रहने पर हमारे पंजों की उंगलियाँ और एड़ियाँ निरंतर सूक्ष्म संतुलन बनाती हैं, उसी प्रकार फ्रीस्टैंडिंग हैंडस्टैंड में आपकी उंगलियों के पोर और हथेली का निचला भाग उल्टे पैरों का कार्य करते हैं। यदि शरीर पीठ की ओर झुकने लगे तो उंगलियों के पोरों को ज़ोर से दबाएँ; और यदि वापस पैरों की ओर गिरने लगे तो हथेली के मूल और कंधों से हल्का समायोजन करें।",
            cues: [
              "कोहनियाँ 100% लॉक और कंधे ऊँचे रखें ताकि कलाई का हर सूक्ष्म सुधार तुरंत पंजों तक पहुँचे।",
            ],
          },
          {
            heading: "2. नियंत्रित सिज़र (कैंची) प्रवेश एवं सीधा संरेखण",
            body: "भुजाओं को कानों के पास सीधा रखते हुए छोटे लंज (Lunge) में खड़े हों। हथेलियों को कंधों की चौड़ाई पर फर्श पर टिकाएँ और कंधों को कलाई के ठीक ऊपर लाएँ। ऊपरी पैर को पेंडुलम की तरह सीधा ऊपर उठाएँ और निचले पंजे से हल्का पुश दें—कूल्हे कंधों के ऊपर आने तक पैरों को एक क्षण कैंची (Scissor) आकार में रखें, जिससे संतुलन पकड़ना बेहद आसान हो जाता है, फिर दोनों पैरों को मिलाकर एक सीधी रेखा में तान दें।",
            cues: [
              "दोनों पैरों को एक साथ झटके से न फेंकें; सिज़र प्रवेश गति को पूर्ण नियंत्रण में रखता है।",
              "तर्जनी उंगलियों के बीच फर्श के किसी एक सूक्ष्म बिंदु पर अपनी दृष्टि अडिग रखें।",
            ],
          },
          {
            heading: "3. शांत श्वसन एवं सूक्ष्म संतुलन",
            body: "संतुलन मिलते ही श्वास को सहज और लयबद्ध रखें। कोहनियाँ मोड़ने या कमर हिलाने के बजाय केवल उंगलियों के दबाव से संतुलन साधें।",
          },
          {
            heading: "4. कार्टव्हील निकास एवं अभ्यास अनुशासन",
            body: "यदि संतुलन आगे निकल जाए तो तुरंत एक हाथ पर चौथाई मोड़ (कार्टव्हील बेल) लेते हुए पैर ज़मीन पर उतार लें। इस कौशल का अभ्यास हमेशा सत्र के आरंभ में ताज़गी के साथ 10–15 गुणवत्तापूर्ण प्रयासों में करें।",
          },
          {
            heading: "5. कलाई दीर्घायु एवं सावधानियाँ",
            body: "कलाई के जोड़ों को पर्याप्त रिकवरी दें। कलाई के ऊपरी हिस्से में तीखा दर्द महसूस होने पर विश्राम लें और मोबिलिटी अभ्यास करें।",
          },
        ],
      },

      // ======================================================================
      // PATH 3: MEDITATION & PRANAYAMA (2 Steps: Nadi Shodhana -> Soham Dhyana)
      // ======================================================================
      {
        id: FITNESS_LESSON_IDS.MED_STEP_1_NADI,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.MEDITATION_PRANAYAMA,
        primaryPrerequisiteId: null,
        stepOrder: 1,
        slug: "nadi-shodhana-pranayama-alternate-nostril",
        discipline: "MEDITATION",
        style: "Pranayama",
        category: "Breathwork",
        difficulty: "BEGINNER",
        durationMinutes: 12,
        sanskritOrAltName: "नाड़ी शोधन प्राणायाम • Nadi Shodhana (Alternate Nostril Breathing)",
        titleEn: "Nadi Shodhana Pranayama (Alternate Nostril Breathing)",
        titleHi: "नाड़ी शोधन प्राणायाम — इड़ा-पिंगला संतुलन एवं तंत्रिका शुद्धि",
        subtitleEn:
          "Harmonize autonomic nervous tone, balance left and right cerebral hemispheres, and prepare the mind for effortless meditation.",
        subtitleHi:
          "विष्णु मुद्रा के साथ क्रमिक नासिका श्वसन द्वारा स्वायत्त तंत्रिका तंत्र को शांत करें और ध्यान के लिए मन को निर्मल बनाएँ।",
        youtubeVideoId: "qygsIJ-0x40",
        targetMusclesPrimary: ["core", "lower_back"],
        targetMusclesSecondary: ["hip_flexors", "upper_back", "neck_traps"],
        targetOrgans: [
          "lungs_respiratory",
          "brain_nervous",
          "heart_circulation",
          "adrenal_endocrine",
          "spine_chakra",
        ],
        readerSectionsEn: [
          {
            heading: "1. Classical Hatha Pranic Science",
            body: "According to the Hatha Yoga Pradipika (Chapter 2), unsteady breath produces an unsteady mind; when prana flows evenly through Ida (cooling lunar left channel) and Pingala (warming solar right channel), nervous agitation dissolves naturally. Modern neurophysiology mirrors this wisdom: slow alternate-nostril breathing elevates heart-rate variability (HRV) and shifts the brain into calm alpha coherence.",
            cues: [
              "Always begin your first inhale and conclude your final exhale through the left (Ida) nostril.",
              "The breath should be completely silent, silky, and unforced.",
            ],
          },
          {
            heading: "2. Posture & Vishnu Mudra Setup",
            body: "Sit upright in Sukhasana, Siddhasana, or on the front edge of a cushion so your knees rest lower than your hips and your spine rises tall without lower-back strain. Rest your left hand on your left knee in Chin Mudra. Fold the index and middle fingers of your right hand gently toward the palm (Vishnu Mudra). Use your right thumb to close the right nostril lightly just below the nasal bone, and your right ring finger to control the left nostril.",
            cues: [
              "Keep your right shoulder and elbow relaxed close to the chest rather than lifted tensely.",
              "Apply feather-light pressure on the nasal cartilage without tilting your head.",
            ],
          },
          {
            heading: "3. Complete One-Cycle Breathing Pattern (1:1 -> 1:2 Ratio)",
            body: "Close the right nostril and inhale quietly through the Left for 4 counts. Close the left, open the right, and exhale smoothly through the Right for 4 to 6 counts. Inhale through the same Right nostril for 4 counts. Close the right, open the left, and exhale completely through the Left for 4 to 6 counts. That completes one full round of Nadi Shodhana. Practice nine to twelve unhurried rounds.",
          },
          {
            heading: "4. Integration & Readiness for Soham Dhyana",
            body: "After your final left-nostril exhale, lower your right hand onto your lap, keep eyes gently closed, and observe two minutes of effortless natural breathing through both nostrils. Notice the spacious stillness at the brow center—the direct doorway into Step 2 (Soham Stillness Dhyana).",
          },
          {
            heading: "5. Precautions",
            body: "Never introduce forceful breath retention (Kumbhaka) as a beginner. If one nostril is congested with a cold, visualize the alternating flow mentally without pinching the nostrils.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. हठ योग में नाड़ी शुद्धि का विज्ञान",
            body: "हठ योग प्रदीपिका के अनुसार 'चले वाते चलं चित्तं निश्चले निश्चलं भवेत्'—अर्थात् प्राणवायु के चंचल होने पर मन चंचल रहता है और प्राण के संतुलित होते ही मन स्वतः शांत हो जाता है। नाड़ी शोधन प्राणायाम बाईं नासिका (शीतल चंद्र स्वर - इड़ा) और दाईं नासिका (ऊर्जावान सूर्य स्वर - पिंगला) में संतुलन स्थापित कर तनाव हार्मोन को शांत करता है।",
            cues: [
              "प्रथम श्वास सदैव बाईं नासिका से प्रारंभ करें और अंतिम प्रश्वास भी बाईं नासिका से ही पूर्ण करें।",
              "श्वास बिल्कुल ध्वनि-रहित, रेशम की तरह कोमल और बिना किसी ज़ोर के चलनी चाहिए।",
            ],
          },
          {
            heading: "2. आसन एवं विष्णु मुद्रा की विधि",
            body: "सुखासन, सिद्धासन या कुशन के किनारे पर इस प्रकार बैठें कि घुटने कूल्हों से नीचे रहें और मेरुदंड सहज सीधा रहे। बाएँ हाथ को ज्ञान/चिन मुद्रा में घुटने पर रखें। दाएँ हाथ की तर्जनी और मध्यमा उंगली को हथेली की ओर मोड़कर 'विष्णु मुद्रा' बनाएँ। दाएँ अंगूठे से दाईं नासिका और अनामिका उंगली से बाईं नासिका को कोमलता से नियंत्रित करें।",
            cues: [
              "दाईं कोहनी को शरीर के समीप ढीला रखें ताकि कंधे में थकान न हो।",
              "नाक को ज़ोर से दबाकर टेढ़ा न करें; केवल पंख जैसा हल्का स्पर्श पर्याप्त है।",
            ],
          },
          {
            heading: "3. एक पूर्ण चक्र की श्वसन विधि",
            body: "दाईं नासिका बंद कर बाईं नासिका से 4 गिनती तक शांत पूरक (श्वास अंदर) करें। बाईं बंद कर दाईं खोलें और दाईं से 4 से 6 गिनती तक धीरे-धीरे रेचक (श्वास बाहर) करें। अब उसी दाईं नासिका से 4 गिनती तक श्वास अंदर लें, दाईं बंद कर बाईं से 4 से 6 गिनती में श्वास बाहर छोड़ें। यह नाड़ी शोधन का एक पूर्ण चक्र है। ऐसे 9 से 12 शांत चक्र पूर्ण करें।",
          },
          {
            heading: "4. मौन विश्रांति एवं सोऽहम् ध्यान में प्रवेश",
            body: "अंतिम चक्र बाईं नासिका से प्रश्वास कर पूर्ण होने पर दाएँ हाथ को गोद में विश्राम दें। आँखें बंद रखते हुए दो मिनट तक दोनों नथुनों से स्वाभाविक रूप से चलती सूक्ष्म श्वास को देखें—यही निर्मल शांति चरण 2 (सोऽहम् ध्यान) का प्रवेश द्वार है।",
          },
          {
            heading: "5. सावधानियाँ",
            body: "प्रारंभिक अभ्यास में श्वास को भीतर या बाहर ज़बरदस्ती न रोकें (कुम्भक न लगाएँ)। सर्दी-जुकाम या नाक बंद होने पर उंगलियों के बिना मानसिक नाड़ी शोधन का अभ्यास करें।",
          },
        ],
      },
      {
        id: FITNESS_LESSON_IDS.MED_STEP_2_SOHAM,
        tenantId: null,
        pathId: FITNESS_PATH_IDS.MEDITATION_PRANAYAMA,
        primaryPrerequisiteId: FITNESS_LESSON_IDS.MED_STEP_1_NADI,
        stepOrder: 2,
        slug: "soham-breath-and-stillness-dhyana",
        discipline: "MEDITATION",
        style: "Mindfulness & Dhyana",
        category: "Stillness & Dhyana",
        difficulty: "INTERMEDIATE",
        durationMinutes: 18,
        sanskritOrAltName: "सोऽहम् अजपा ध्यान • Soham Breath & Stillness Dhyana",
        titleEn: "Soham Breath & Stillness Dhyana",
        titleHi: "सोऽहम् श्वास एवं निश्चल ध्यान — अजपा-जप आत्मिक शांति",
        subtitleEn:
          "Anchor effortless awareness onto the natural inner sound of breath ('So' on inhalation, 'Ham' on exhalation) into deep meditative silence.",
        subtitleHi:
          "नाड़ी शुद्धि के पश्चात श्वास की स्वाभाविक ध्वनि (पूरक में 'सो' और रेचक में 'हम्') के साथ सहज निश्चल ध्यान में उतरें।",
        youtubeVideoId: "immC2kS8RH4",
        targetMusclesPrimary: ["core", "lower_back"],
        targetMusclesSecondary: ["hip_flexors", "neck_traps"],
        targetOrgans: [
          "brain_nervous",
          "heart_circulation",
          "adrenal_endocrine",
          "lungs_respiratory",
          "spine_chakra",
        ],
        readerSectionsEn: [
          {
            heading: "1. Philosophy of Ajapa-Japa (Unspoken Breath Awareness)",
            body: "In Upanishadic and Hatha contemplative tradition, Soham ('I am That' / pure witness consciousness) is not an artificial chant imposed on the mind—it is the natural acoustic rhythm already present in every human breath. As air enters gently, it whispers 'So...'; as it releases, it sighs '...Ham'. Listening to this innate rhythm effortlessly gathers scattered thoughts without mental strain.",
            cues: [
              "Do not control or lengthen the breath here; observe it exactly as nature breathes you.",
            ],
          },
          {
            heading: "2. Establishing an Effortless Dhyana Seat",
            body: "Following nine rounds of Nadi Shodhana from Step 1, remain seated on a firm meditation cushion with spine balanced vertically like stacked coins. Soften the jaw, let the tongue rest gently behind the upper front teeth, relax the space between your eyebrows, and rest both hands in Dhyana Mudra (right palm resting in left palm, thumb tips lightly touching).",
            cues: [
              "Balance your head delicately atop the cervical spine with chin parallel to the floor.",
              "Allow outer sounds to pass like clouds without labeling or resisting them.",
            ],
          },
          {
            heading: "3. Three Stages of Soham Contemplation",
            body: "Stage 1 (Nostril Awareness — 5 min): Feel the cool touch of inhalation at the nostrils while mentally hearing 'So', and the warm touch of exhalation while hearing 'Ham'. Stage 2 (Spinal Sushumna Flow — 8 min): Sense the inhalation rising smoothly from navel to brow center ('So'), and the exhalation descending softly back to the heart and navel ('Ham'). Stage 3 (Silent Witness — 5 min): Release even the syllables and rest as spacious, wakeful stillness.",
          },
          {
            heading: "4. Gentle Return to Activity",
            body: "Deepen one slow breath, sense the weight of your body on the cushion, rub palms warmly together to cup lightly over closed eyes, and open your gaze softly toward the floor before standing.",
          },
          {
            heading: "5. Guidance for Restless Days",
            body: "Wandering thoughts are not a failure of meditation; noticing that the mind wandered IS the moment of mindfulness. Simply smile inwardly and return gently to the next 'So... Ham' breath.",
          },
        ],
        readerSectionsHi: [
          {
            heading: "1. अजपा-जप का दर्शन — श्वास का स्वाभाविक संगीत",
            body: "उपनिषदों और हठ योग ध्यान परंपरा में 'सोऽहम्' कोई कृत्रिम रूप से थोपा गया मंत्र नहीं, बल्कि प्रत्येक जीव की श्वास में स्वतः गूँजने वाली प्राकृतिक ध्वनि (अजपा-जप) है। जब प्राणवायु भीतर प्रवेश करती है तो सूक्ष्म 'सो...' की ध्वनि होती है, और जब प्रश्वास बाहर निकलती है तो '...हम्' का विश्राम घटित होता है। इसे केवल साक्षी भाव से सुनने मात्र से बिखरा हुआ मन बिना किसी संघर्ष के शांत हो जाता है।",
            cues: [
              "इस ध्यान में श्वास को लंबा या गहरा करने का प्रयास न करें; श्वास जैसी चल रही है, उसे वैसा ही चलने दें।",
            ],
          },
          {
            heading: "2. स्थिर एवं सुखद ध्यान आसन (सुखं स्थिरम् आसनम्)",
            body: "चरण 1 के नाड़ी शोधन के तुरंत बाद ध्यान कुशन पर रीढ़ को सहज सीधा रखते हुए बैठें। जबड़े को ढीला छोड़ें, जिह्वा को ऊपरी तालु के पास विश्राम दें, दोनों भौंहों के बीच (आज्ञा चक्र) के तनाव को पिघलने दें और दोनों हाथों को गोद में ध्यान मुद्रा (बाएँ हाथ की हथेली पर दायाँ हाथ, अंगूठों के सिरे हल्के स्पर्श में) में रखें।",
            cues: [
              "ठोड़ी को ज़मीन के समानांतर रखते हुए सिर को रीढ़ के शीर्ष पर भारहीन संतुलित करें।",
              "बाहरी आवाज़ों से लड़ें नहीं; उन्हें आकाश में गुज़रते बादलों की तरह आने-जाने दें।",
            ],
          },
          {
            heading: "3. सोऽहम् ध्यान के तीन सूक्ष्म चरण",
            body: "प्रथम चरण (नासाग्र सजगता — 5 मिनट): नथुनों पर अंदर आती शीतल वायु के साथ मन में 'सो' और बाहर जाती उष्ण वायु के साथ 'हम्' का बोध करें। द्वितीय चरण (सुषुम्ना प्रवाह — 8 मिनट): पूरक के साथ नाभि से भ्रूमध्य तक उठती चेतना ('सो') और रेचक के साथ हृदय केंद्र में उतरती शांति ('हम्') का अनुभव करें। तृतीय चरण (निश्चल साक्षी — 5 मिनट): शब्दों को भी विलीन हो जाने दें और शुद्ध, जाग्रत मौन में विश्राम करें।",
          },
          {
            heading: "4. ध्यान से सहज जागरण",
            body: "अभ्यास पूर्ण होने पर अचानक न उठें। एक गहरी श्वास लें, शरीर के स्पर्श को महसूस करें, दोनों हथेलियों को आपस में रगड़कर उनकी कोमल ऊष्मा बंद आँखों पर रखें और धीरे से दृष्टि नीचे फर्श की ओर खोलें।",
          },
          {
            heading: "5. चंचल मन के लिए साधना सूत्र",
            body: "ध्यान में विचारों का आना असफलता नहीं है; 'मेरा मन भटक गया था'—यह जान लेना ही सजगता का वास्तविक क्षण है। बिना आत्म-आलोचना के मुस्कुराते हुए अगली 'सो... हम्' श्वास पर लौट आएँ।",
          },
        ],
      },
    ];

    for (const lesson of globalLessonsSeed) {
      await prisma.fitnessLesson.upsert({
        where: { id: lesson.id },
        update: {
          tenantId: lesson.tenantId,
          pathId: lesson.pathId,
          primaryPrerequisiteId: lesson.primaryPrerequisiteId,
          stepOrder: lesson.stepOrder,
          slug: lesson.slug,
          discipline: lesson.discipline,
          style: lesson.style,
          category: lesson.category,
          difficulty: lesson.difficulty,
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
          readerSectionsEn: lesson.readerSectionsEn,
          readerSectionsHi: lesson.readerSectionsHi,
          audioUrlEn: null,
          audioUrlHi: null,
          isPublished: true,
        },
        create: {
          id: lesson.id,
          tenantId: lesson.tenantId,
          pathId: lesson.pathId,
          primaryPrerequisiteId: lesson.primaryPrerequisiteId,
          stepOrder: lesson.stepOrder,
          slug: lesson.slug,
          discipline: lesson.discipline,
          style: lesson.style,
          category: lesson.category,
          difficulty: lesson.difficulty,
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
          readerSectionsEn: lesson.readerSectionsEn,
          readerSectionsHi: lesson.readerSectionsHi,
          audioUrlEn: null,
          audioUrlHi: null,
          isPublished: true,
        },
      });
    }

    // 8. Seed initial Mastery & Practice Progress for Demo Admin & Demo Member
    const nowMs = Date.now();
    const hoursAgo = (hours: number): Date => new Date(nowMs - hours * 60 * 60 * 1000);

    const progressSeed = [
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.YOGA_STEP_1_FOUNDATION,
        status: "MASTERED" as const,
        practiceCount: 4,
        totalPracticeMinutes: 56,
        preferredLanguage: "hi",
        notes: "बालासन और अधोमुख श्वानासन में 10 धीमी उज्जायी श्वासों की स्थिरता सिद्ध।",
        lastPracticedAt: hoursAgo(48),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.YOGA_STEP_2_DOLPHIN,
        status: "MASTERED" as const,
        practiceCount: 3,
        totalPracticeMinutes: 48,
        preferredLanguage: "hi",
        notes: "Held 45s x 3 sets in Dolphin Pose with clean 2-inch crown clearance.",
        lastPracticedAt: hoursAgo(24),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.YOGA_STEP_3_TUCK_PREP,
        status: "IN_PROGRESS" as const,
        practiceCount: 2,
        totalPracticeMinutes: 36,
        preferredLanguage: "hi",
        notes: "Freestanding egg tuck steady for 20 seconds without touching the wall.",
        lastPracticedAt: hoursAgo(3),
      },
      {
        tenantId: tenant.id,
        userId: adminUser.id,
        lessonId: FITNESS_LESSON_IDS.MED_STEP_1_NADI,
        status: "MASTERED" as const,
        practiceCount: 5,
        totalPracticeMinutes: 60,
        preferredLanguage: "hi",
        notes: "12 silent rounds of Nadi Shodhana every morning before inversion practice.",
        lastPracticedAt: hoursAgo(2),
      },
      {
        tenantId: tenant.id,
        userId: memberUser.id,
        lessonId: FITNESS_LESSON_IDS.YOGA_STEP_1_FOUNDATION,
        status: "MASTERED" as const,
        practiceCount: 3,
        totalPracticeMinutes: 42,
        preferredLanguage: "en",
        notes: "Shoulders staying wide and lumbar spine lengthening smoothly.",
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
      `  Module: Fitness Studio — Yoga, Calisthenics & Meditation (3 global paths, 10 bilingual lessons)`,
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
