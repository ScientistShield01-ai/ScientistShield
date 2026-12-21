import { z } from "zod";
import { createApiSuccessResponseSchema } from "./api";

// ============================================================================
// 1. Canonical Enums & Bilingual Metadata Catalogs
// ============================================================================

export const FITNESS_STUDIO_TITLE =
  "Fitness Studio — Yoga, Calisthenics & Meditation" as const;

export const FITNESS_DISCIPLINES = ["YOGA", "CALISTHENICS", "MEDITATION"] as const;
export const FitnessDisciplineSchema = z.enum(FITNESS_DISCIPLINES);
export type FitnessDiscipline = z.infer<typeof FitnessDisciplineSchema>;

export const FITNESS_DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export const FitnessDifficultySchema = z.enum(FITNESS_DIFFICULTIES);
export type FitnessDifficulty = z.infer<typeof FitnessDifficultySchema>;

export const FITNESS_MASTERY_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "MASTERED"] as const;
export const FitnessMasteryStatusSchema = z.enum(FITNESS_MASTERY_STATUSES);
export type FitnessMasteryStatus = z.infer<typeof FitnessMasteryStatusSchema>;

export const FITNESS_LANGUAGES = ["hi", "en"] as const;
export const FitnessLanguageSchema = z.enum(FITNESS_LANGUAGES);
export type FitnessLanguage = z.infer<typeof FitnessLanguageSchema>;

export const CANONICAL_MUSCLE_KEYS = [
  "core",
  "shoulders",
  "upper_back",
  "lower_back",
  "arms",
  "forearms_wrists",
  "chest",
  "hamstrings",
  "glutes",
  "quads",
  "calves",
  "hip_flexors",
  "neck_traps",
] as const;

export const CanonicalMuscleKeySchema = z.enum(CANONICAL_MUSCLE_KEYS);
export type CanonicalMuscleKey = z.infer<typeof CanonicalMuscleKeySchema>;

export interface CanonicalMuscleMeta {
  key: CanonicalMuscleKey;
  labelEn: string;
  labelHi: string;
  view: "front" | "back" | "both";
  roleEn: string;
  roleHi: string;
}

export const CANONICAL_MUSCLE_CATALOG: Record<CanonicalMuscleKey, CanonicalMuscleMeta> = {
  core: {
    key: "core",
    labelEn: "Deep Core & Transverse Abdominis",
    labelHi: "गहरी कोर एवं उदर मांसपेशियाँ",
    view: "front",
    roleEn: "Stabilizes pelvic tilt, protects lumbar spine, and anchors vertical inversion alignment.",
    roleHi: "श्रोणि और निचली रीढ़ को स्थिर रखती हैं तथा उल्टे आसनों में संतुलन का केंद्र बनाती हैं।",
  },
  shoulders: {
    key: "shoulders",
    labelEn: "Deltoids & Serratus Shoulder Girdle",
    labelHi: "कंधे एवं सेरेटस स्कैपुला घेरा",
    view: "both",
    roleEn: "Elevates and protracts the scapulae to bear bodyweight safely off the neck and joints.",
    roleHi: "स्कैपुला को ऊपर उठाकर शरीर का भार गर्दन से हटाकर मजबूत कंधों पर संभालती हैं।",
  },
  upper_back: {
    key: "upper_back",
    labelEn: "Thoracic Spine, Lats & Rhomboids",
    labelHi: "ऊपरी पीठ, लैट्स एवं रॉम्बॉइड्स",
    view: "back",
    roleEn: "Opens thoracic extension and locks overhead line stability in Hatha & handstand lines.",
    roleHi: "छाती के विस्तार और हाथों को सिर के ऊपर सीधा स्थिर रखने में मुख्य भूमिका निभाती हैं।",
  },
  lower_back: {
    key: "lower_back",
    labelEn: "Erector Spinae & Lumbar Stabilizers",
    labelHi: "निचली पीठ एवं स्पाइनल इरेक्टर्स",
    view: "back",
    roleEn: "Maintains axial spinal length and prevents hyper-arching during inversions and breathwork.",
    roleHi: "रीढ़ की लंबाई बनाए रखती हैं और कमर के अत्यधिक झुकाव को नियंत्रित करती हैं।",
  },
  arms: {
    key: "arms",
    labelEn: "Triceps & Biceps Brachii",
    labelHi: "भुजाएँ (ट्राइसेप्स एवं बाइसेप्स)",
    view: "both",
    roleEn: "Provides active pressing power and elbow lockout integrity under vertical load.",
    roleHi: "ऊर्ध्वाधर पुश और हैंडस्टैंड में कोहनी की मजबूती व दबाव शक्ति प्रदान करती हैं।",
  },
  forearms_wrists: {
    key: "forearms_wrists",
    labelEn: "Forearm Flexors & Wrist Tripod",
    labelHi: "अग्रबाहु एवं कलाई संतुलन",
    view: "both",
    roleEn: "Controls micro-balance through fingertips and grounds the forearm tripod in Shirshasana.",
    roleHi: "शीर्षासन में अग्रबाहु त्रिकोण और हैंडस्टैंड में उंगलियों के सूक्ष्म संतुलन को साधती हैं।",
  },
  chest: {
    key: "chest",
    labelEn: "Pectoralis Major & Ribcage",
    labelHi: "वक्षस्थल एवं पसली विस्तार",
    view: "front",
    roleEn: "Supports pushing mechanics and expands intercostal space for deep pranayama.",
    roleHi: "पुशिंग शक्ति और प्राणायाम के दौरान फेफड़ों के पूर्ण विस्तार में सहायता करती हैं।",
  },
  hamstrings: {
    key: "hamstrings",
    labelEn: "Hamstrings & Posterior Chain",
    labelHi: "हैमस्ट्रिंग एवं पश्च जंघा",
    view: "back",
    roleEn: "Lengthens cleanly so the hips can stack effortlessly over the shoulders in pike entries.",
    roleHi: "कूल्हों को कंधों के ठीक ऊपर आसानी से लाने के लिए आवश्यक लचीलापन देती हैं।",
  },
  glutes: {
    key: "glutes",
    labelEn: "Gluteal Complex",
    labelHi: "नितंब मांसपेशियाँ (ग्लूट्स)",
    view: "back",
    roleEn: "Co-contracts gently with the core to maintain a unified hollow vertical line.",
    roleHi: "कोर के साथ मिलकर पूरे शरीर को एक सीधी रेखा में स्थिर रखती हैं।",
  },
  quads: {
    key: "quads",
    labelEn: "Quadriceps Femoris",
    labelHi: "अग्र जंघा (क्वाड्रिसेप्स)",
    view: "front",
    roleEn: "Extends the knees actively upward to lighten the lower body during inversions.",
    roleHi: "पैरों को ऊपर की ओर सक्रिय और हल्का बनाए रखने में ऊर्जा प्रदान करती हैं।",
  },
  calves: {
    key: "calves",
    labelEn: "Gastrocnemius & Ankle Complex",
    labelHi: "पिंडलियाँ एवं टखने",
    view: "back",
    roleEn: "Grounds heels in Downward Dog and refines toe-point line tension overhead.",
    roleHi: "अधोमुख श्वानासन में एड़ी को स्थिर और शीर्षासन में पंजों की रेखा को साधती हैं।",
  },
  hip_flexors: {
    key: "hip_flexors",
    labelEn: "Iliopsoas & Hip Flexors",
    labelHi: "इलियोसोआस एवं हिप फ्लेक्सर्स",
    view: "front",
    roleEn: "Draws knees smoothly into tucked inversion entries and supports upright seated dhyana.",
    roleHi: "घुटनों को नियंत्रित रूप से समेटने और ध्यान आसन में रीढ़ को सीधा रखने में सहायक हैं।",
  },
  neck_traps: {
    key: "neck_traps",
    labelEn: "Cervical Alignment & Upper/Lower Traps",
    labelHi: "ग्रीवा संरेखण एवं ट्रैपेज़ियस",
    view: "back",
    roleEn: "Decompresses the cervical spine when lower traps depress and stabilize the shoulder blades.",
    roleHi: "कंधों को कानों से दूर रखकर गर्दन को बिना दबाव के सुरक्षित और मुक्त रखती हैं।",
  },
};

export const CANONICAL_ORGAN_KEYS = [
  "brain_nervous",
  "thyroid",
  "lungs_respiratory",
  "heart_circulation",
  "digestive",
  "spine_chakra",
  "adrenal_endocrine",
] as const;

export const CanonicalOrganKeySchema = z.enum(CANONICAL_ORGAN_KEYS);
export type CanonicalOrganKey = z.infer<typeof CanonicalOrganKeySchema>;

export interface CanonicalOrganMeta {
  key: CanonicalOrganKey;
  labelEn: string;
  labelHi: string;
  benefitEn: string;
  benefitHi: string;
}

export const CANONICAL_ORGAN_CATALOG: Record<CanonicalOrganKey, CanonicalOrganMeta> = {
  brain_nervous: {
    key: "brain_nervous",
    labelEn: "Brain, Pituitary & Parasympathetic Nervous System",
    labelHi: "मस्तिष्क, पिट्यूटरी एवं तंत्रिका तंत्र",
    benefitEn: "Enhances oxygenated cerebral circulation, mental clarity, focus, and vagal calm.",
    benefitHi: "मस्तिष्क में शुद्ध रक्त प्रवाह, एकाग्रता, मानसिक स्पष्टता और गहरी शांति बढ़ाता है।",
  },
  thyroid: {
    key: "thyroid",
    labelEn: "Thyroid & Parathyroid Glands",
    labelHi: "थायरॉइड एवं पैराथायरॉइड ग्रंथि",
    benefitEn: "Gentle cervical alignment and inversion circulation nourish metabolic balance.",
    benefitHi: "संतुलित रक्त संचार से चयापचय (मेटाबॉलिज्म) एवं हार्मोनल संतुलन को पोषण मिलता है।",
  },
  lungs_respiratory: {
    key: "lungs_respiratory",
    labelEn: "Lungs, Diaphragm & Pranic Capacity",
    labelHi: "फेफड़े, डायाफ्राम एवं प्राण क्षमता",
    benefitEn: "Expands alveolar gas exchange and trains rhythmic diaphragmatic breathing.",
    benefitHi: "डायाफ्रामिक श्वसन को गहरा कर प्राणवायु और ऑक्सीजन ग्रहण क्षमता को बढ़ाता है।",
  },
  heart_circulation: {
    key: "heart_circulation",
    labelEn: "Heart & Venous Return Circulation",
    labelHi: "हृदय एवं रक्त परिसंचरण तंत्र",
    benefitEn: "Assists gravity-fed venous return from the legs, resting cardiac workload.",
    benefitHi: "पैरों से हृदय की ओर शिरापरक रक्त वापसी को सहज बनाकर हृदय को विश्राम देता है।",
  },
  digestive: {
    key: "digestive",
    labelEn: "Digestive Organs & Agni Core",
    labelHi: "पाचन तंत्र एवं जठराग्नि केंद्र",
    benefitEn: "Decompresses visceral organs and stimulates peristalsis through core engagement.",
    benefitHi: "उदर अंगों के दबाव को संतुलित कर पाचन शक्ति (जठराग्नि) को सक्रिय करता है।",
  },
  spine_chakra: {
    key: "spine_chakra",
    labelEn: "Spinal Column & Sushumna Energy Axis",
    labelHi: "मेरुदंड एवं सुषुम्ना ऊर्जा अक्ष",
    benefitEn: "Lengthens intervertebral discs and aligns the central Hatha pranic channel.",
    benefitHi: "मेरुदंड के कशेरुकों को स्थान देकर सुषुम्ना नाड़ी में प्राण प्रवाह को संतुलित करता है।",
  },
  adrenal_endocrine: {
    key: "adrenal_endocrine",
    labelEn: "Adrenal Balance & Stress Regulation",
    labelHi: "एड्रेनल ग्रंथि एवं तनाव नियंत्रण",
    benefitEn: "Down-regulates cortisol reactivity through slow exhalations and mindful stillness.",
    benefitHi: "धीमे प्रश्वास और स्थिर ध्यान द्वारा कोर्टिसोल व मानसिक तनाव को शांत करता है।",
  },
};

// ============================================================================
// 2. YouTube URL / 11-Char Video ID Normalization & Validation
// ============================================================================

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts and validates a canonical 11-character YouTube Video ID from either:
 * - Raw 11-character video ID (e.g. `dQw4w9WgXcQ`)
 * - Standard watch URL (`https://www.youtube.com/watch?v=...`)
 * - Short share URL (`https://youtu.be/...`)
 * - Embed / nocookie URL (`https://www.youtube-nocookie.com/embed/...`)
 * - Shorts / Live URL (`https://www.youtube.com/shorts/...`)
 */
export function extractYoutubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return null;
  }

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    const host = url.hostname.replace(/^www\./i, "").replace(/^m\./i, "").toLowerCase();

    if (host === "youtu.be") {
      const seg = url.pathname.split("/").filter(Boolean)[0] ?? "";
      return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
    }

    if (
      host === "youtube.com" ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube.com")
    ) {
      const vParam = url.searchParams.get("v");
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }

      const segments = url.pathname.split("/").filter(Boolean);
      const markerIndex = segments.findIndex((seg) =>
        ["embed", "shorts", "live", "v"].includes(seg.toLowerCase()),
      );
      if (markerIndex !== -1) {
        const candidate = segments[markerIndex + 1] ?? "";
        if (YOUTUBE_ID_REGEX.test(candidate)) {
          return candidate;
        }
      }
    }
  } catch {
    // Fall back to regex extraction below
  }

  const fallbackMatch = trimmed.match(
    /(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})(?:[?&/#]|$)/i,
  );
  if (fallbackMatch?.[1] && YOUTUBE_ID_REGEX.test(fallbackMatch[1])) {
    return fallbackMatch[1];
  }

  return null;
}

export const NormalizedYoutubeVideoIdSchema = z
  .string()
  .regex(YOUTUBE_ID_REGEX, "Must be a normalized 11-character YouTube video ID");

export const YoutubeVideoIdInputSchema = z
  .string()
  .trim()
  .min(1, "YouTube video URL or 11-character ID is required")
  .transform((value, ctx) => {
    const extracted = extractYoutubeVideoId(value);
    if (!extracted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Provide a valid YouTube URL (youtube.com/watch?v=..., youtu.be/..., youtube.com/embed/...) or 11-character video ID",
      });
      return z.NEVER;
    }
    return extracted;
  });

// ============================================================================
// 3. Kindle + Speechify Bilingual Reader Section Schemas
// ============================================================================

export const FitnessReaderSectionSchema = z.object({
  heading: z
    .string()
    .trim()
    .min(2, "Section heading must be at least 2 characters")
    .max(180, "Section heading must be at most 180 characters"),
  body: z
    .string()
    .trim()
    .min(10, "Section body must be at least 10 characters")
    .max(12_000, "Section body must be at most 12,000 characters"),
  cues: z
    .array(z.string().trim().min(1).max(320))
    .max(15)
    .optional(),
});
export type FitnessReaderSection = z.infer<typeof FitnessReaderSectionSchema>;

// ============================================================================
// 4. Query Filter & Progress Upsert Schemas
// ============================================================================

export const FitnessCatalogFilterQuerySchema = z.object({
  discipline: FitnessDisciplineSchema.optional(),
  style: z.string().trim().min(1).max(80).optional(),
  difficulty: FitnessDifficultySchema.optional(),
  category: z.string().trim().min(1).max(80).optional(),
  pathId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
export type FitnessCatalogFilterQuery = z.infer<typeof FitnessCatalogFilterQuerySchema>;

export const FitnessUserProgressSummarySchema = z.object({
  status: FitnessMasteryStatusSchema,
  practiceCount: z.number().int().nonnegative(),
  totalPracticeMinutes: z.number().int().nonnegative(),
  preferredLanguage: FitnessLanguageSchema,
  notes: z.string().nullable(),
  lastPracticedAt: z.string().datetime().nullable(),
});
export type FitnessUserProgressSummary = z.infer<typeof FitnessUserProgressSummarySchema>;

export const UpsertFitnessLessonProgressRequestSchema = z.object({
  status: FitnessMasteryStatusSchema.optional(),
  incrementPractice: z.boolean().default(false),
  practiceMinutes: z.coerce
    .number()
    .int()
    .min(0, "Practice minutes cannot be negative")
    .max(600, "Single practice session cannot exceed 600 minutes")
    .default(0),
  preferredLanguage: FitnessLanguageSchema.optional(),
  notes: z
    .string()
    .trim()
    .max(2_000, "Practice notes must be at most 2,000 characters")
    .nullable()
    .optional(),
});
export type UpsertFitnessLessonProgressRequest = z.input<
  typeof UpsertFitnessLessonProgressRequestSchema
>;
export type ParsedUpsertFitnessLessonProgressRequest = z.output<
  typeof UpsertFitnessLessonProgressRequestSchema
>;

// ============================================================================
// 5. Catalog, Progression Path, Detail & Showcase Response DTOs
// ============================================================================

export const FitnessLessonStepNodeSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  stepOrder: z.number().int().positive(),
  discipline: FitnessDisciplineSchema,
  style: z.string().min(1),
  category: z.string().min(1),
  difficulty: FitnessDifficultySchema,
  durationMinutes: z.number().int().positive(),
  sanskritOrAltName: z.string().nullable(),
  titleEn: z.string().min(1),
  titleHi: z.string().min(1),
  masteryStatus: FitnessMasteryStatusSchema,
});
export type FitnessLessonStepNode = z.infer<typeof FitnessLessonStepNodeSchema>;

export const FitnessLessonCardSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid().nullable(),
  isGlobal: z.boolean(),
  pathId: z.string().uuid().nullable(),
  pathSlug: z.string().nullable(),
  pathTitleEn: z.string().nullable(),
  pathTitleHi: z.string().nullable(),
  primaryPrerequisiteId: z.string().uuid().nullable(),
  primaryPrerequisite: FitnessLessonStepNodeSchema.nullable(),
  stepOrder: z.number().int().positive(),
  slug: z.string().min(1),
  discipline: FitnessDisciplineSchema,
  style: z.string().min(1),
  category: z.string().min(1),
  difficulty: FitnessDifficultySchema,
  durationMinutes: z.number().int().positive(),
  sanskritOrAltName: z.string().nullable(),
  titleEn: z.string().min(1),
  titleHi: z.string().min(1),
  subtitleEn: z.string().min(1),
  subtitleHi: z.string().min(1),
  youtubeVideoId: NormalizedYoutubeVideoIdSchema,
  anatomyImageUrl: z.string().nullable(),
  targetMusclesPrimary: z.array(CanonicalMuscleKeySchema),
  targetMusclesSecondary: z.array(CanonicalMuscleKeySchema),
  targetOrgans: z.array(CanonicalOrganKeySchema),
  hasCustomAudioEn: z.boolean(),
  hasCustomAudioHi: z.boolean(),
  isPublished: z.boolean(),
  userProgress: FitnessUserProgressSummarySchema.nullable(),
});
export type FitnessLessonCard = z.infer<typeof FitnessLessonCardSchema>;

export const FitnessLessonDetailSchema = FitnessLessonCardSchema.extend({
  readerSectionsEn: z.array(FitnessReaderSectionSchema).min(1),
  readerSectionsHi: z.array(FitnessReaderSectionSchema).min(1),
  audioUrlEn: z.string().nullable(),
  audioUrlHi: z.string().nullable(),
  nextProgressionStep: FitnessLessonStepNodeSchema.nullable(),
  pathSteps: z.array(FitnessLessonStepNodeSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type FitnessLessonDetail = z.infer<typeof FitnessLessonDetailSchema>;

export const FitnessLessonListResponseSchema = z.object({
  lessons: z.array(FitnessLessonCardSchema),
});
export type FitnessLessonListResponse = z.infer<typeof FitnessLessonListResponseSchema>;

export const FitnessPathSummarySchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid().nullable(),
  isGlobal: z.boolean(),
  slug: z.string().min(1),
  discipline: FitnessDisciplineSchema,
  style: z.string().min(1),
  difficulty: FitnessDifficultySchema,
  titleEn: z.string().min(1),
  titleHi: z.string().min(1),
  descriptionEn: z.string().min(1),
  descriptionHi: z.string().min(1),
  coverImageUrl: z.string().nullable(),
  estimatedWeeks: z.number().int().positive(),
  isPublished: z.boolean(),
  lessonCount: z.number().int().nonnegative(),
  masteredCount: z.number().int().nonnegative(),
  inProgressCount: z.number().int().nonnegative(),
  completionPercent: z.number().int().min(0).max(100),
  steps: z.array(FitnessLessonCardSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type FitnessPathSummary = z.infer<typeof FitnessPathSummarySchema>;

export const FitnessPathListResponseSchema = z.object({
  paths: z.array(FitnessPathSummarySchema),
});
export type FitnessPathListResponse = z.infer<typeof FitnessPathListResponseSchema>;

export const FitnessOverviewMetricsSchema = z.object({
  totalPracticeSessions: z.number().int().nonnegative(),
  totalPracticeMinutes: z.number().int().nonnegative(),
  masteredCount: z.number().int().nonnegative(),
  inProgressCount: z.number().int().nonnegative(),
  totalLessonsCount: z.number().int().nonnegative(),
  activePathsCount: z.number().int().nonnegative(),
  currentStreakDays: z.number().int().nonnegative(),
});
export type FitnessOverviewMetrics = z.infer<typeof FitnessOverviewMetricsSchema>;

export const FitnessDisciplineCountsSchema = z.object({
  YOGA: z.number().int().nonnegative(),
  CALISTHENICS: z.number().int().nonnegative(),
  MEDITATION: z.number().int().nonnegative(),
});
export type FitnessDisciplineCounts = z.infer<typeof FitnessDisciplineCountsSchema>;

export const FitnessOverviewResponseSchema = z.object({
  studioTitle: z.string().min(1),
  metrics: FitnessOverviewMetricsSchema,
  disciplineCounts: FitnessDisciplineCountsSchema,
  continuePracticing: z.array(FitnessLessonCardSchema),
  paths: z.array(FitnessPathSummarySchema),
});
export type FitnessOverviewResponse = z.infer<typeof FitnessOverviewResponseSchema>;

export const FitnessPublicShowcaseResponseSchema = z.object({
  studioTitle: z.string().min(1),
  disciplineCounts: FitnessDisciplineCountsSchema,
  paths: z.array(FitnessPathSummarySchema),
  featuredLesson: FitnessLessonDetailSchema.nullable(),
  sampleLessons: z.array(FitnessLessonDetailSchema),
});
export type FitnessPublicShowcaseResponse = z.infer<typeof FitnessPublicShowcaseResponseSchema>;

export const UpsertFitnessLessonProgressResponseSchema = z.object({
  lessonId: z.string().uuid(),
  progress: FitnessUserProgressSummarySchema,
});
export type UpsertFitnessLessonProgressResponse = z.infer<
  typeof UpsertFitnessLessonProgressResponseSchema
>;

// ============================================================================
// 6. Admin Content Studio Schemas (Paths & Lessons)
// ============================================================================

const OptionalUrlOrEmptySchema = z
  .string()
  .trim()
  .max(1024)
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

const SlugInputSchema = z
  .string()
  .trim()
  .min(2, "Slug must be at least 2 characters")
  .max(120, "Slug must be at most 120 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, numbers, and hyphens")
  .optional();

export const AdminCreateFitnessPathRequestSchema = z.object({
  slug: SlugInputSchema,
  discipline: FitnessDisciplineSchema,
  style: z.string().trim().min(2).max(80),
  difficulty: FitnessDifficultySchema.default("BEGINNER"),
  titleEn: z.string().trim().min(2).max(180),
  titleHi: z.string().trim().min(2).max(180),
  descriptionEn: z.string().trim().min(10).max(2_000),
  descriptionHi: z.string().trim().min(10).max(2_000),
  coverImageUrl: OptionalUrlOrEmptySchema,
  estimatedWeeks: z.coerce.number().int().min(1).max(104).default(6),
  isPublished: z.boolean().default(true),
});
export type AdminCreateFitnessPathRequest = z.input<typeof AdminCreateFitnessPathRequestSchema>;
export type ParsedAdminCreateFitnessPathRequest = z.output<
  typeof AdminCreateFitnessPathRequestSchema
>;

export const AdminUpdateFitnessPathRequestSchema = AdminCreateFitnessPathRequestSchema.partial();
export type AdminUpdateFitnessPathRequest = z.input<typeof AdminUpdateFitnessPathRequestSchema>;
export type ParsedAdminUpdateFitnessPathRequest = z.output<
  typeof AdminUpdateFitnessPathRequestSchema
>;

export const AdminCreateFitnessLessonRequestSchema = z.object({
  slug: SlugInputSchema,
  pathId: z.string().uuid().nullable().optional(),
  primaryPrerequisiteId: z.string().uuid().nullable().optional(),
  stepOrder: z.coerce.number().int().min(1).max(100).default(1),
  discipline: FitnessDisciplineSchema,
  style: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(80),
  difficulty: FitnessDifficultySchema.default("BEGINNER"),
  durationMinutes: z.coerce.number().int().min(1).max(360),
  sanskritOrAltName: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  titleEn: z.string().trim().min(2).max(180),
  titleHi: z.string().trim().min(2).max(180),
  subtitleEn: z.string().trim().min(2).max(320),
  subtitleHi: z.string().trim().min(2).max(320),
  youtubeVideoId: YoutubeVideoIdInputSchema,
  anatomyImageUrl: OptionalUrlOrEmptySchema,
  targetMusclesPrimary: z.array(CanonicalMuscleKeySchema).min(1, "Select at least 1 primary muscle"),
  targetMusclesSecondary: z.array(CanonicalMuscleKeySchema).default([]),
  targetOrgans: z.array(CanonicalOrganKeySchema).min(1, "Select at least 1 target organ or system"),
  readerSectionsEn: z
    .array(FitnessReaderSectionSchema)
    .min(1, "Include at least 1 English Kindle reader section"),
  readerSectionsHi: z
    .array(FitnessReaderSectionSchema)
    .min(1, "Include at least 1 Hindi Kindle reader section"),
  audioUrlEn: OptionalUrlOrEmptySchema,
  audioUrlHi: OptionalUrlOrEmptySchema,
  isPublished: z.boolean().default(true),
});
export type AdminCreateFitnessLessonRequest = z.input<typeof AdminCreateFitnessLessonRequestSchema>;
export type ParsedAdminCreateFitnessLessonRequest = z.output<
  typeof AdminCreateFitnessLessonRequestSchema
>;

export const AdminUpdateFitnessLessonRequestSchema =
  AdminCreateFitnessLessonRequestSchema.partial();
export type AdminUpdateFitnessLessonRequest = z.input<typeof AdminUpdateFitnessLessonRequestSchema>;
export type ParsedAdminUpdateFitnessLessonRequest = z.output<
  typeof AdminUpdateFitnessLessonRequestSchema
>;

export const AdminDeleteFitnessEntityResponseSchema = z.object({
  id: z.string().uuid(),
  deleted: z.boolean(),
});
export type AdminDeleteFitnessEntityResponse = z.infer<
  typeof AdminDeleteFitnessEntityResponseSchema
>;

// ============================================================================
// 7. Standard API Envelope Response Schemas
// ============================================================================

export const FitnessPublicShowcaseApiResponseSchema = createApiSuccessResponseSchema(
  FitnessPublicShowcaseResponseSchema,
);
export type FitnessPublicShowcaseApiResponse = z.infer<
  typeof FitnessPublicShowcaseApiResponseSchema
>;

export const FitnessOverviewApiResponseSchema = createApiSuccessResponseSchema(
  FitnessOverviewResponseSchema,
);
export type FitnessOverviewApiResponse = z.infer<typeof FitnessOverviewApiResponseSchema>;

export const FitnessPathListApiResponseSchema = createApiSuccessResponseSchema(
  FitnessPathListResponseSchema,
);
export type FitnessPathListApiResponse = z.infer<typeof FitnessPathListApiResponseSchema>;

export const FitnessPathDetailApiResponseSchema = createApiSuccessResponseSchema(
  FitnessPathSummarySchema,
);
export type FitnessPathDetailApiResponse = z.infer<typeof FitnessPathDetailApiResponseSchema>;

export const FitnessLessonListApiResponseSchema = createApiSuccessResponseSchema(
  FitnessLessonListResponseSchema,
);
export type FitnessLessonListApiResponse = z.infer<typeof FitnessLessonListApiResponseSchema>;

export const FitnessLessonDetailApiResponseSchema = createApiSuccessResponseSchema(
  FitnessLessonDetailSchema,
);
export type FitnessLessonDetailApiResponse = z.infer<typeof FitnessLessonDetailApiResponseSchema>;

export const UpsertFitnessLessonProgressApiResponseSchema = createApiSuccessResponseSchema(
  UpsertFitnessLessonProgressResponseSchema,
);
export type UpsertFitnessLessonProgressApiResponse = z.infer<
  typeof UpsertFitnessLessonProgressApiResponseSchema
>;

export const AdminDeleteFitnessEntityApiResponseSchema = createApiSuccessResponseSchema(
  AdminDeleteFitnessEntityResponseSchema,
);
export type AdminDeleteFitnessEntityApiResponse = z.infer<
  typeof AdminDeleteFitnessEntityApiResponseSchema
>;
