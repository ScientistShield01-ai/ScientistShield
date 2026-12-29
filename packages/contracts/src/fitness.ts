import { z } from "zod";
import { createApiSuccessResponseSchema } from "./api";

// ============================================================================
// 1. Canonical Enums & Bilingual Metadata Catalogs
// ============================================================================

export const FITNESS_STUDIO_TITLE = "Fitness Studio — Yoga & Calisthenics" as const;

/**
 * Fitness bounded-context hierarchy:
 *
 *   Fitness (root)
 *     ├── YOGA          → YogaSubModule: ASANA (BEGINNER → INTERMEDIATE → ADVANCED),
 *     │                   PRANAYAMA, BANDHA, MUDRA, MEDITATION
 *     └── CALISTHENICS  → independent peer sub-module (`yogaSubModule` is ALWAYS null)
 */
export const FITNESS_DISCIPLINES = ["YOGA", "CALISTHENICS"] as const;
export const FitnessDisciplineSchema = z.enum(FITNESS_DISCIPLINES);
export type FitnessDiscipline = z.infer<typeof FitnessDisciplineSchema>;

export const YOGA_SUB_MODULES = ["ASANA", "PRANAYAMA", "BANDHA", "MUDRA", "MEDITATION"] as const;
export const YogaSubModuleSchema = z.enum(YOGA_SUB_MODULES);
export type YogaSubModule = z.infer<typeof YogaSubModuleSchema>;

export const FITNESS_DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export const FitnessDifficultySchema = z.enum(FITNESS_DIFFICULTIES);
export type FitnessDifficulty = z.infer<typeof FitnessDifficultySchema>;

export interface FitnessDisciplineMeta {
  key: FitnessDiscipline;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  /** Human-readable "branch" label used in breadcrumbs for non-Yoga disciplines. */
  branchLabelEn: string;
  branchLabelHi: string;
}

export const FITNESS_DISCIPLINE_CATALOG: Record<FitnessDiscipline, FitnessDisciplineMeta> = {
  YOGA: {
    key: "YOGA",
    titleEn: "Yoga",
    titleHi: "योग",
    descriptionEn:
      "Classical Hatha & Tantric Yoga organized into Asana, Pranayama, Bandha, Mudra, and Meditation branches.",
    descriptionHi:
      "शास्त्रीय हठ एवं तांत्रिक योग — आसन, प्राणायाम, बंध, मुद्रा एवं ध्यान शाखाओं में व्यवस्थित।",
    branchLabelEn: "Yoga",
    branchLabelHi: "योग",
  },
  CALISTHENICS: {
    key: "CALISTHENICS",
    titleEn: "Calisthenics",
    titleHi: "कैलिस्थेनिक्स",
    descriptionEn:
      "Progressive bodyweight skill tree from scapular foundation to freestanding handstand.",
    descriptionHi:
      "स्कैपुला आधार से फ्रीस्टैंडिंग हैंडस्टैंड तक क्रमिक शारीरिक-भार कौशल वृक्ष।",
    branchLabelEn: "Bodyweight Skill",
    branchLabelHi: "शारीरिक-भार कौशल",
  },
};

export interface YogaSubModuleMeta {
  key: YogaSubModule;
  order: number;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  /** Only ASANA is further organized into explicit BEGINNER / INTERMEDIATE / ADVANCED stages. */
  hasDifficultyStages: boolean;
}

export const YOGA_SUBMODULE_CATALOG: Record<YogaSubModule, YogaSubModuleMeta> = {
  ASANA: {
    key: "ASANA",
    order: 1,
    titleEn: "Asana",
    titleHi: "आसन",
    descriptionEn:
      "Physical postures progressing through Beginner, Intermediate, and Advanced stages — from Pawanmuktasana joint awakening to Mayurasana and Vrischikasana.",
    descriptionHi:
      "शारीरिक आसन — प्रारंभिक, मध्यम एवं उच्च चरणों में; पवनमुक्तासन संधि जागरण से मयूरासन व वृश्चिकासन तक।",
    hasDifficultyStages: true,
  },
  PRANAYAMA: {
    key: "PRANAYAMA",
    order: 2,
    titleEn: "Pranayama",
    titleHi: "प्राणायाम",
    descriptionEn:
      "Breath mechanics, Nadi Shodhana purification, cooling and acoustic breaths, and Bandha-gated Kumbhaka retention.",
    descriptionHi:
      "श्वसन यांत्रिकी, नाड़ी शोधन, शीतल एवं ध्वनि प्राणायाम तथा बंध-आधारित कुंभक।",
    hasDifficultyStages: false,
  },
  BANDHA: {
    key: "BANDHA",
    order: 3,
    titleEn: "Bandha",
    titleHi: "बंध",
    descriptionEn:
      "The psychic locks — Jalandhara, Moola, Uddiyana, and the unified Maha Bandha that unlocks Kumbhaka and Maha Mudra.",
    descriptionHi:
      "त्रय बंध — जालंधर, मूल, उड्डीयान एवं महाबंध, जो कुंभक व महामुद्रा का द्वार खोलता है।",
    hasDifficultyStages: false,
  },
  MUDRA: {
    key: "MUDRA",
    order: 4,
    titleEn: "Mudra",
    titleHi: "मुद्रा",
    descriptionEn:
      "Hasta (hand), Pratyahara gate, Mana (head), Kaya (postural), and Maha Mudra energetic seals.",
    descriptionHi:
      "हस्त, प्रत्याहार द्वार, मन, काया एवं महामुद्रा — प्राण को मुद्रित करने वाली शास्त्रीय मुद्राएँ।",
    hasDifficultyStages: false,
  },
  MEDITATION: {
    key: "MEDITATION",
    order: 5,
    titleEn: "Meditation",
    titleHi: "ध्यान",
    descriptionEn:
      "Trataka, Pratyahara stillness, Soham awareness, and Chakra Dhyana — plus classical Shatkarma reference study.",
    descriptionHi:
      "त्राटक, प्रत्याहार स्थिरता, सोहम् जप एवं चक्र ध्यान — साथ ही शास्त्रीय षट्कर्म सैद्धांतिक अध्ययन।",
    hasDifficultyStages: false,
  },
};

export const FITNESS_DIFFICULTY_LABELS: Record<FitnessDifficulty, { en: string; hi: string }> = {
  BEGINNER: { en: "Beginner", hi: "प्रारंभिक" },
  INTERMEDIATE: { en: "Intermediate", hi: "मध्यम" },
  ADVANCED: { en: "Advanced", hi: "उच्च" },
};

/**
 * Canonical hierarchy breadcrumb builder shared by API consumers:
 * - `Yoga • Asana • Beginner`
 * - `Yoga • Pranayama`
 * - `Calisthenics • Bodyweight Skill • Intermediate` (never shows a Yoga branch)
 */
export function buildFitnessHierarchyBreadcrumb(
  item: {
    discipline: FitnessDiscipline;
    yogaSubModule: YogaSubModule | null;
    difficulty: FitnessDifficulty;
  },
  language: "en" | "hi" = "en",
): string[] {
  const disciplineMeta = FITNESS_DISCIPLINE_CATALOG[item.discipline];
  const difficultyLabel = FITNESS_DIFFICULTY_LABELS[item.difficulty][language];
  if (item.discipline === "CALISTHENICS") {
    return [
      language === "hi" ? disciplineMeta.titleHi : disciplineMeta.titleEn,
      language === "hi" ? disciplineMeta.branchLabelHi : disciplineMeta.branchLabelEn,
      difficultyLabel,
    ];
  }
  const crumbs = [language === "hi" ? disciplineMeta.titleHi : disciplineMeta.titleEn];
  if (item.yogaSubModule) {
    const sub = YOGA_SUBMODULE_CATALOG[item.yogaSubModule];
    crumbs.push(language === "hi" ? sub.titleHi : sub.titleEn);
    if (sub.hasDifficultyStages) {
      crumbs.push(difficultyLabel);
    }
  }
  return crumbs;
}

/**
 * Formats a canonical dot-separated hierarchy breadcrumb label:
 * - Yoga Asana: `Yoga • Asana • Beginner`
 * - Other Yoga branch: `Yoga • Pranayama` / `Yoga • Bandha`
 * - Calisthenics: `Calisthenics • Bodyweight Skill • Intermediate`
 */
export function formatFitnessHierarchyBreadcrumb(
  item: {
    discipline: FitnessDiscipline;
    yogaSubModule: YogaSubModule | null;
    difficulty: FitnessDifficulty;
  },
  language: "en" | "hi" = "en",
): string {
  return buildFitnessHierarchyBreadcrumb(item, language).join(" • ");
}

/**
 * Normalizes the `discipline` ↔ `yogaSubModule` invariant.
 * Returns `{ ok: false }` when a YOGA item is missing its sub-module.
 * CALISTHENICS items are always normalized to `yogaSubModule: null`.
 */
export function normalizeFitnessHierarchy(
  discipline: FitnessDiscipline,
  yogaSubModule: YogaSubModule | null | undefined,
): { ok: true; yogaSubModule: YogaSubModule | null } | { ok: false; reason: string } {
  if (discipline === "CALISTHENICS") {
    return { ok: true, yogaSubModule: null };
  }
  if (!yogaSubModule) {
    return {
      ok: false,
      reason:
        "yogaSubModule is required when discipline is YOGA (ASANA | PRANAYAMA | BANDHA | MUDRA | MEDITATION)",
    };
  }
  return { ok: true, yogaSubModule };
}

export const FITNESS_MASTERY_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "MASTERED"] as const;
export const FitnessMasteryStatusSchema = z.enum(FITNESS_MASTERY_STATUSES);
export type FitnessMasteryStatus = z.infer<typeof FitnessMasteryStatusSchema>;

export const FITNESS_SUPERVISION_LEVELS = [
  "SELF_PRACTICE",
  "CAUTION_REQUIRED",
  "IN_PERSON_GURU_ONLY",
] as const;
export const FitnessSupervisionLevelSchema = z.enum(FITNESS_SUPERVISION_LEVELS);
export type FitnessSupervisionLevel = z.infer<typeof FitnessSupervisionLevelSchema>;

export const FITNESS_LANGUAGES = ["hi", "en"] as const;
export const FitnessLanguageSchema = z.enum(FITNESS_LANGUAGES);
export type FitnessLanguage = z.infer<typeof FitnessLanguageSchema>;

export const CANONICAL_PRACTICE_GROUPS = [
  "Pawanmuktasana Part 1: Anti-Rheumatic",
  "Pawanmuktasana Part 2: Digestive",
  "Pawanmuktasana Part 3: Shakti Bandha",
  "Eye Exercises",
  "Relaxation Asanas",
  "Pre-Pranayama Breathing",
  "Vajrasana Group",
  "Standing Asanas",
  "Surya & Chandra Namaskara",
  "Meditation Asanas & Hasta Mudras",
  "Pranayama (Tranquilizing & Balancing)",
  "Shatkarma Hygiene & Trataka",
  "Padmasana & Backward/Forward/Twist Levers",
  "Inverted Asanas",
  "Balancing Asanas",
  "Bandhas (Psychic Locks)",
  "Kumbhaka & Vitality Pranayama",
  "Mana & Kaya Mudras",
  "Advanced Asanas",
  "Bandha & Adhara Mudras",
  "Classical Shatkarma Theory",
  "Dhyana (Meditation Practices)",
  "Calisthenics Skill Tree",
] as const;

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

export const CANONICAL_CHAKRA_KEYS = [
  "mooladhara",
  "swadhisthana",
  "manipura",
  "anahata",
  "vishuddhi",
  "ajna",
  "sahasrara",
  "ida_nadi",
  "pingala_nadi",
  "sushumna_nadi",
] as const;

export const CanonicalChakraKeySchema = z.enum(CANONICAL_CHAKRA_KEYS);
export type CanonicalChakraKey = z.infer<typeof CanonicalChakraKeySchema>;

export interface CanonicalChakraMeta {
  key: CanonicalChakraKey;
  kind: "chakra" | "nadi";
  sanskritName: string;
  labelEn: string;
  labelHi: string;
  locationEn: string;
  locationHi: string;
  endocrineGlandEn: string;
  endocrineGlandHi: string;
  nervePlexusEn: string;
  nervePlexusHi: string;
  benefitEn: string;
  benefitHi: string;
  accentHex: string;
}

export const CANONICAL_CHAKRA_CATALOG: Record<CanonicalChakraKey, CanonicalChakraMeta> = {
  mooladhara: {
    key: "mooladhara",
    kind: "chakra",
    sanskritName: "मूलाधार चक्र • Mooladhara",
    labelEn: "Mooladhara (Root Center)",
    labelHi: "मूलाधार चक्र (मूल आधार केंद्र)",
    locationEn: "Perineal floor (between anus & genitals) / cervix base below coccyx",
    locationHi: "मूलाधार/सीवन स्थान (गुदा एवं जननांग के मध्य, मेरुदंड का निचला मूल)",
    endocrineGlandEn: "Gonads & Perineal Neuro-Endocrine Axis",
    endocrineGlandHi: "जनन ग्रंथियाँ एवं मूलाधार अंतःस्रावी अक्ष",
    nervePlexusEn: "Sacrococcygeal / Inferior Pelvic Plexus",
    nervePlexusHi: "सैक्रोकोक्सीजियल (श्रोणि-मूल) तंत्रिका जाल",
    benefitEn: "Grounds apana vayu, stabilizes pelvic floor tone, and awakens foundational vitality (Brahma Granthi).",
    benefitHi: "अपान वायु को स्थिर करता है, श्रोणि तल को सुदृढ़ बनाता है और ब्रह्म ग्रंथि की सुप्त प्राण-ऊर्जा को जागृत करता है।",
    accentHex: "#EF4444",
  },
  swadhisthana: {
    key: "swadhisthana",
    kind: "chakra",
    sanskritName: "स्वाधिष्ठान चक्र • Swadhisthana",
    labelEn: "Swadhisthana (Sacral Center)",
    labelHi: "स्वाधिष्ठान चक्र (त्रिक केंद्र)",
    locationEn: "Base of spinal column at level of coccyx & lower sacrum",
    locationHi: "मेरुदंड के निचले त्रिक (सैक्रम) एवं पुच्छ अस्थि का स्तर",
    endocrineGlandEn: "Gonads (Ovaries / Testes)",
    endocrineGlandHi: "जनन ग्रंथियाँ (अंडाशय / वृषण)",
    nervePlexusEn: "Sacral & Prostatic / Uterovaginal Plexus",
    nervePlexusHi: "सैक्रल एवं प्रोस्टेटिक/गर्भाशय तंत्रिका जाल",
    benefitEn: "Releases deep subconscious pelvic tension, harmonizes urogenital vitality, and supports fluid hip mobility.",
    benefitHi: "श्रोणि क्षेत्र के गहरे तनाव को मुक्त कर प्रजनन-मूत्र तंत्र एवं भावनात्मक सहजता को संतुलित करता है।",
    accentHex: "#F97316",
  },
  manipura: {
    key: "manipura",
    kind: "chakra",
    sanskritName: "मणिपूर चक्र • Manipura",
    labelEn: "Manipura (Solar Navel Center)",
    labelHi: "मणिपूर चक्र (नाभि अग्नि केंद्र)",
    locationEn: "Spinal column directly behind the navel (L1–L3 lumbar axis)",
    locationHi: "नाभि के ठीक पीछे मेरुदंड के कटि प्रदेश (L1–L3) में",
    endocrineGlandEn: "Adrenal Glands & Pancreatic Islets",
    endocrineGlandHi: "एड्रेनल (अधिवृक्क) ग्रंथि एवं अग्न्याशय (पैंक्रियास)",
    nervePlexusEn: "Solar (Coeliac) Plexus",
    nervePlexusHi: "सोलर प्लेक्सस (सूर्य/उदर तंत्रिका जाल)",
    benefitEn: "Kindles jatharagni (digestive fire), integrates samana vayu, and builds fearless core willpower.",
    benefitHi: "जठराग्नि और समान वायु को प्रदीप्त कर पाचन क्षमता, आंतरिक ओज और संकल्प शक्ति को बढ़ाता है।",
    accentHex: "#EAB308",
  },
  anahata: {
    key: "anahata",
    kind: "chakra",
    sanskritName: "अनाहत चक्र • Anahata",
    labelEn: "Anahata (Heart Center)",
    labelHi: "अनाहत चक्र (हृदय केंद्र)",
    locationEn: "Thoracic spine directly behind the center of the sternum (T4–T6)",
    locationHi: "वक्षस्थल के मध्य भाग के ठीक पीछे वक्षीय मेरुदंड (T4–T6) में",
    endocrineGlandEn: "Thymus Gland",
    endocrineGlandHi: "थाइमस ग्रंथि",
    nervePlexusEn: "Cardiac & Pulmonary Plexus",
    nervePlexusHi: "कार्डियक एवं पल्मोनरी (हृदय-फुफ्फुस) तंत्रिका जाल",
    benefitEn: "Expands prana vayu across the chest, refines respiratory rhythm, and softens Vishnu Granthi.",
    benefitHi: "प्राण वायु का विस्तार कर हृदय-श्वसन लय को शांत करता है तथा विष्णु ग्रंथि की जकड़न को खोलता है।",
    accentHex: "#10B981",
  },
  vishuddhi: {
    key: "vishuddhi",
    kind: "chakra",
    sanskritName: "विशुद्धि चक्र • Vishuddhi",
    labelEn: "Vishuddhi (Throat Purification Center)",
    labelHi: "विशुद्धि चक्र (कंठ शुद्धि केंद्र)",
    locationEn: "Cervical spine behind the throat pit (C3–C5)",
    locationHi: "कंठ कूप के ठीक पीछे ग्रीवा मेरुदंड (C3–C5) में",
    endocrineGlandEn: "Thyroid & Parathyroid Glands",
    endocrineGlandHi: "थायरॉइड एवं पैराथायरॉइड ग्रंथियाँ",
    nervePlexusEn: "Cervical, Pharyngeal & Laryngeal Plexus",
    nervePlexusHi: "सर्वाइकल एवं ग्रसनी-स्वरयंत्र (फैरिंजियल) तंत्रिका जाल",
    benefitEn: "Regulates metabolic harmony via Jalandhara & inversion flow, purifying udana vayu.",
    benefitHi: "जालंधर बंध और सर्वांगासन प्रवाह से उदान वायु तथा थायरॉइड चयापचय संतुलन को शुद्ध करता है।",
    accentHex: "#0EA5E9",
  },
  ajna: {
    key: "ajna",
    kind: "chakra",
    sanskritName: "आज्ञा चक्र • Ajna",
    labelEn: "Ajna (Command & Witness Center)",
    labelHi: "आज्ञा चक्र (भ्रूमध्य साक्षी केंद्र)",
    locationEn: "Top of spinal cord / midbrain behind eyebrow center (Bhrumadhya)",
    locationHi: "मेरुशीर्ष (मेडुला/मध्यमस्तिष्क), भ्रूमध्य के ठीक पीछे",
    endocrineGlandEn: "Pituitary & Pineal Neuro-Endocrine Axis",
    endocrineGlandHi: "पिट्यूटरी (पीयूष) एवं पीनियल अंतःस्रावी अक्ष",
    nervePlexusEn: "Cavernous Plexus",
    nervePlexusHi: "कैवर्नस तंत्रिका जाल",
    benefitEn: "Convergence point of Ida, Pingala & Sushumna; awakens Ekagrata (one-pointed witness clarity, Rudra Granthi).",
    benefitHi: "इड़ा, पिंगला व सुषुम्ना का संगम स्थल; रुद्र ग्रंथि को शांत कर विवेक और एकाग्र साक्षी भाव जागृत करता है।",
    accentHex: "#6366F1",
  },
  sahasrara: {
    key: "sahasrara",
    kind: "chakra",
    sanskritName: "सहस्रार • Sahasrara",
    labelEn: "Sahasrara (Crown Integration)",
    labelHi: "सहस्रार (ब्रह्मरंध्र शीर्ष केंद्र)",
    locationEn: "Crown of the head (Bregma / Brahmarandhra)",
    locationHi: "कपाल का सर्वोच्च शिखर (ब्रह्मरंध्र)",
    endocrineGlandEn: "Pineal Gland & Hypothalamic-Cortical Integration",
    endocrineGlandHi: "पीनियल ग्रंथि एवं उच्च मस्तिष्क समन्वय",
    nervePlexusEn: "Cerebral Cortex & Central Cerebrospinal Axis",
    nervePlexusHi: "सेरेब्रल कॉर्टेक्स एवं केंद्रीय मस्तिष्क-मेरु अक्ष",
    benefitEn: "Culmination of meditative absorption and neuro-autonomic stillness beyond dualistic fluctuation.",
    benefitHi: "ध्यान की सर्वोच्च समग्रता, जहाँ मानसिक द्वंद्व शांत होकर निश्चल चैतन्य में स्थिर होते हैं।",
    accentHex: "#A855F7",
  },
  ida_nadi: {
    key: "ida_nadi",
    kind: "nadi",
    sanskritName: "इड़ा नाड़ी • Ida Nadi (Chandra)",
    labelEn: "Ida Nadi (Lunar Left Channel)",
    labelHi: "इड़ा नाड़ी (चंद्र / वाम प्रवाह)",
    locationEn: "Spirals upward from Mooladhara along left spinal axis to left nostril & Ajna",
    locationHi: "मूलाधार से मेरुदंड के बाएँ पथ से होते हुए बाएँ नथुने एवं आज्ञा चक्र तक",
    endocrineGlandEn: "Parasympathetic Restorative Neuro-Hormonal Axis",
    endocrineGlandHi: "पैरासिम्पैथेटिक शीतलन एवं विश्राम अक्ष",
    nervePlexusEn: "Left Autonomic (Parasympathetic / Vagal) Pathway",
    nervePlexusHi: "स्वायत्त पैरासिम्पैथेटिक (वेगल) तंत्रिका पथ",
    benefitEn: "Cools internal heat, slows cardiac cadence, and nurtures introspective mental receptivity.",
    benefitHi: "शरीर की अतिरिक्त उष्णता को शांत कर हृदय गति को धीमा और मन को अंतर्मुखी बनाता है।",
    accentHex: "#38BDF8",
  },
  pingala_nadi: {
    key: "pingala_nadi",
    kind: "nadi",
    sanskritName: "पिंगला नाड़ी • Pingala Nadi (Surya)",
    labelEn: "Pingala Nadi (Solar Right Channel)",
    labelHi: "पिंगला नाड़ी (सूर्य / दक्षिण प्रवाह)",
    locationEn: "Spirals upward from Mooladhara along right spinal axis to right nostril & Ajna",
    locationHi: "मूलाधार से मेरुदंड के दाएँ पथ से होते हुए दाएँ नथुने एवं आज्ञा चक्र तक",
    endocrineGlandEn: "Sympathetic Adrenal-Metabolic Activation Axis",
    endocrineGlandHi: "सिम्पैथेटिक उष्णता एवं चयापचय सक्रियण अक्ष",
    nervePlexusEn: "Right Autonomic (Sympathetic) Pathway",
    nervePlexusHi: "स्वायत्त सिम्पैथेटिक (सक्रियकारी) तंत्रिका पथ",
    benefitEn: "Generates pranic warmth, dynamic physical alertness, and digestive metabolic drive.",
    benefitHi: "प्राणिक ऊर्जा, शारीरिक स्फूर्ति, बाह्य सजगता और पाचन उष्णता को सक्रिय करता है।",
    accentHex: "#F59E0B",
  },
  sushumna_nadi: {
    key: "sushumna_nadi",
    kind: "nadi",
    sanskritName: "सुषुम्ना नाड़ी • Sushumna Nadi",
    labelEn: "Sushumna Nadi (Central Spiritual Axis)",
    labelHi: "सुषुम्ना नाड़ी (केंद्रीय मेरु प्राण पथ)",
    locationEn: "Central canal of the spinal cord ascending straight from Mooladhara to Sahasrara",
    locationHi: "मूलाधार से सहस्रार तक मेरुदंड के मध्य में स्थित केंद्रीय सूक्ष्म पथ",
    endocrineGlandEn: "Unified Hypothalamic-Pituitary-Spinal Axis",
    endocrineGlandHi: "एकीकृत हाइपोथैलेमिक-पिट्यूटरी-मेरु अंतःस्रावी अक्ष",
    nervePlexusEn: "Central Spinal Cord & Medullary Axis",
    nervePlexusHi: "केंद्रीय सुषुम्ना रज्जु एवं मेडुला अक्ष",
    benefitEn: "Awakens when Ida and Pingala equalize through Nadi Shodhana, Bandhas, and Mudras, ushering effortless Dhyana.",
    benefitHi: "नाड़ी शोधन, बंध और मुद्राओं से जब इड़ा-पिंगला सम होती हैं, तब सुषुम्ना में प्राण प्रवाहित होकर सहज ध्यान घटित होता है।",
    accentHex: "#14B8A6",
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
  yogaSubModule: YogaSubModuleSchema.optional(),
  style: z.string().trim().min(1).max(80).optional(),
  difficulty: FitnessDifficultySchema.optional(),
  category: z.string().trim().min(1).max(80).optional(),
  practiceGroup: z.string().trim().min(1).max(120).optional(),
  stageNumber: z.coerce.number().int().min(1).max(12).optional(),
  chakra: CanonicalChakraKeySchema.optional(),
  supervisionLevel: FitnessSupervisionLevelSchema.optional(),
  pathId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
export type FitnessCatalogFilterQuery = z.infer<typeof FitnessCatalogFilterQuerySchema>;

/** `GET /fitness/lessons` hierarchical query (discipline → yogaSubModule → difficulty). */
export const FitnessLessonQuerySchema = FitnessCatalogFilterQuerySchema;
export type FitnessLessonQuery = FitnessCatalogFilterQuery;

/** `GET /fitness/paths` hierarchical query (discipline → yogaSubModule → difficulty). */
export const FitnessPathQuerySchema = FitnessCatalogFilterQuerySchema;
export type FitnessPathQuery = FitnessCatalogFilterQuery;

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
  yogaSubModule: YogaSubModuleSchema.nullable(),
  style: z.string().min(1),
  category: z.string().min(1),
  practiceGroup: z.string().min(1),
  difficulty: FitnessDifficultySchema,
  supervisionLevel: FitnessSupervisionLevelSchema,
  durationMinutes: z.number().int().positive(),
  sanskritOrAltName: z.string().nullable(),
  titleEn: z.string().min(1),
  titleHi: z.string().min(1),
  masteryStatus: FitnessMasteryStatusSchema,
});
export type FitnessLessonStepNode = z.infer<typeof FitnessLessonStepNodeSchema>;

export const FitnessRelatedLessonSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  stepOrder: z.number().int().positive(),
  stageNumber: z.number().int().min(1).nullable(),
  discipline: FitnessDisciplineSchema,
  yogaSubModule: YogaSubModuleSchema.nullable(),
  style: z.string().min(1),
  category: z.string().min(1),
  practiceGroup: z.string().min(1),
  difficulty: FitnessDifficultySchema,
  supervisionLevel: FitnessSupervisionLevelSchema,
  durationMinutes: z.number().int().positive(),
  sanskritOrAltName: z.string().nullable(),
  titleEn: z.string().min(1),
  titleHi: z.string().min(1),
  subtitleEn: z.string().min(1),
  subtitleHi: z.string().min(1),
  youtubeVideoId: NormalizedYoutubeVideoIdSchema,
  masteryStatus: FitnessMasteryStatusSchema,
});
export type FitnessRelatedLessonSummary = z.infer<typeof FitnessRelatedLessonSummarySchema>;

export const FitnessLessonCardSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid().nullable(),
  isGlobal: z.boolean(),
  pathId: z.string().uuid().nullable(),
  pathStageNumber: z.number().int().min(1).nullable(),
  pathSlug: z.string().nullable(),
  pathTitleEn: z.string().nullable(),
  pathTitleHi: z.string().nullable(),
  primaryPrerequisiteId: z.string().uuid().nullable(),
  primaryPrerequisite: FitnessLessonStepNodeSchema.nullable(),
  requiresMasteryOfPrerequisite: z.boolean(),
  isPrerequisiteLocked: z.boolean(),
  stepOrder: z.number().int().positive(),
  slug: z.string().min(1),
  discipline: FitnessDisciplineSchema,
  yogaSubModule: YogaSubModuleSchema.nullable(),
  style: z.string().min(1),
  category: z.string().min(1),
  practiceGroup: z.string().min(1),
  difficulty: FitnessDifficultySchema,
  supervisionLevel: FitnessSupervisionLevelSchema,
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
  targetChakras: z.array(CanonicalChakraKeySchema),
  contraindicationsEn: z.array(z.string()),
  contraindicationsHi: z.array(z.string()),
  counterposeSlug: z.string().nullable(),
  complementarySlugs: z.array(z.string()),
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
  counterpose: FitnessRelatedLessonSummarySchema.nullable(),
  complementaryLessons: z.array(FitnessRelatedLessonSummarySchema),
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
  stageNumber: z.number().int().min(1),
  prerequisitePathId: z.string().uuid().nullable(),
  prerequisitePathSlug: z.string().nullable(),
  prerequisitePathTitleEn: z.string().nullable(),
  prerequisitePathTitleHi: z.string().nullable(),
  slug: z.string().min(1),
  discipline: FitnessDisciplineSchema,
  yogaSubModule: YogaSubModuleSchema.nullable(),
  style: z.string().min(1),
  difficulty: FitnessDifficultySchema,
  titleEn: z.string().min(1),
  titleHi: z.string().min(1),
  descriptionEn: z.string().min(1),
  descriptionHi: z.string().min(1),
  pedagogicalFocusEn: z.string().nullable(),
  pedagogicalFocusHi: z.string().nullable(),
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
});
export type FitnessDisciplineCounts = z.infer<typeof FitnessDisciplineCountsSchema>;

/** Lesson/path counts and user mastery progress for a single node of the hierarchy. */
export const FitnessHierarchyNodeStatsSchema = z.object({
  pathCount: z.number().int().nonnegative(),
  lessonCount: z.number().int().nonnegative(),
  masteredCount: z.number().int().nonnegative(),
  inProgressCount: z.number().int().nonnegative(),
  completionPercent: z.number().int().min(0).max(100),
});
export type FitnessHierarchyNodeStats = z.infer<typeof FitnessHierarchyNodeStatsSchema>;

export const FitnessDifficultyStageBreakdownSchema = z.object({
  BEGINNER: FitnessHierarchyNodeStatsSchema,
  INTERMEDIATE: FitnessHierarchyNodeStatsSchema,
  ADVANCED: FitnessHierarchyNodeStatsSchema,
});
export type FitnessDifficultyStageBreakdown = z.infer<typeof FitnessDifficultyStageBreakdownSchema>;

export const FitnessAsanaHierarchyNodeSchema = FitnessHierarchyNodeStatsSchema.extend({
  stages: FitnessDifficultyStageBreakdownSchema,
});

export const FitnessYogaHierarchyNodeSchema = FitnessHierarchyNodeStatsSchema.extend({
  subModules: z.object({
    ASANA: FitnessAsanaHierarchyNodeSchema,
    PRANAYAMA: FitnessHierarchyNodeStatsSchema,
    BANDHA: FitnessHierarchyNodeStatsSchema,
    MUDRA: FitnessHierarchyNodeStatsSchema,
    MEDITATION: FitnessHierarchyNodeStatsSchema,
  }),
});

export const FitnessCalisthenicsHierarchyNodeSchema = FitnessHierarchyNodeStatsSchema.extend({
  stages: FitnessDifficultyStageBreakdownSchema,
});

/**
 * Fitness → { YOGA → { ASANA → {BEGINNER, INTERMEDIATE, ADVANCED}, PRANAYAMA, BANDHA, MUDRA, MEDITATION },
 *            CALISTHENICS }
 * Progress fields are zero for the anonymous public showcase.
 */
export const FitnessHierarchySummarySchema = z.object({
  totals: FitnessHierarchyNodeStatsSchema,
  YOGA: FitnessYogaHierarchyNodeSchema,
  CALISTHENICS: FitnessCalisthenicsHierarchyNodeSchema,
});
export type FitnessHierarchySummary = z.infer<typeof FitnessHierarchySummarySchema>;

export const FitnessOverviewResponseSchema = z.object({
  studioTitle: z.string().min(1),
  metrics: FitnessOverviewMetricsSchema,
  disciplineCounts: FitnessDisciplineCountsSchema,
  hierarchySummary: FitnessHierarchySummarySchema,
  continuePracticing: z.array(FitnessLessonCardSchema),
  paths: z.array(FitnessPathSummarySchema),
});
export type FitnessOverviewResponse = z.infer<typeof FitnessOverviewResponseSchema>;

export const FitnessPublicShowcaseResponseSchema = z.object({
  studioTitle: z.string().min(1),
  disciplineCounts: FitnessDisciplineCountsSchema,
  hierarchySummary: FitnessHierarchySummarySchema,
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

const OptionalTextOrNullSchema = z
  .string()
  .trim()
  .max(1000)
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

const OptionalLessonSlugRefSchema = z
  .string()
  .trim()
  .max(120)
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

/**
 * Shared `discipline` ↔ `yogaSubModule` refinement for CREATE payloads:
 * - YOGA          → `yogaSubModule` REQUIRED (non-null)
 * - CALISTHENICS  → any provided `yogaSubModule` is normalized to `null`
 */
function refineHierarchyForCreate(
  value: { discipline: FitnessDiscipline; yogaSubModule?: YogaSubModule | null },
  ctx: z.RefinementCtx,
): void {
  if (value.discipline === "YOGA" && !value.yogaSubModule) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["yogaSubModule"],
      message:
        "yogaSubModule is required when discipline is YOGA (ASANA | PRANAYAMA | BANDHA | MUDRA | MEDITATION)",
    });
  }
}

/**
 * PATCH refinement: when both fields are supplied they must be consistent.
 * When only one is supplied the API merges with the persisted row and re-validates.
 */
function refineHierarchyForUpdate(
  value: { discipline?: FitnessDiscipline; yogaSubModule?: YogaSubModule | null },
  ctx: z.RefinementCtx,
): void {
  if (value.discipline === "YOGA" && value.yogaSubModule === null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["yogaSubModule"],
      message: "yogaSubModule cannot be null when discipline is YOGA",
    });
  }
}

function normalizeHierarchyOutput<
  T extends { discipline?: FitnessDiscipline; yogaSubModule?: YogaSubModule | null },
>(value: T): T {
  if (value.discipline === "CALISTHENICS") {
    return { ...value, yogaSubModule: null };
  }
  return value;
}

const AdminFitnessPathBaseSchema = z.object({
  slug: SlugInputSchema,
  stageNumber: z.coerce.number().int().min(1).max(12).default(1),
  prerequisitePathId: z.string().uuid().nullable().optional(),
  discipline: FitnessDisciplineSchema,
  yogaSubModule: YogaSubModuleSchema.nullable().optional(),
  style: z.string().trim().min(2).max(80),
  difficulty: FitnessDifficultySchema.default("BEGINNER"),
  titleEn: z.string().trim().min(2).max(180),
  titleHi: z.string().trim().min(2).max(180),
  descriptionEn: z.string().trim().min(10).max(2_000),
  descriptionHi: z.string().trim().min(10).max(2_000),
  pedagogicalFocusEn: OptionalTextOrNullSchema,
  pedagogicalFocusHi: OptionalTextOrNullSchema,
  coverImageUrl: OptionalUrlOrEmptySchema,
  estimatedWeeks: z.coerce.number().int().min(1).max(104).default(6),
  isPublished: z.boolean().default(true),
});

export const AdminCreateFitnessPathRequestSchema = AdminFitnessPathBaseSchema.superRefine(
  refineHierarchyForCreate,
).transform(normalizeHierarchyOutput);
export type AdminCreateFitnessPathRequest = z.input<typeof AdminCreateFitnessPathRequestSchema>;
export type ParsedAdminCreateFitnessPathRequest = z.output<
  typeof AdminCreateFitnessPathRequestSchema
>;

export const AdminUpdateFitnessPathRequestSchema = AdminFitnessPathBaseSchema.partial()
  .superRefine(refineHierarchyForUpdate)
  .transform(normalizeHierarchyOutput);
export type AdminUpdateFitnessPathRequest = z.input<typeof AdminUpdateFitnessPathRequestSchema>;
export type ParsedAdminUpdateFitnessPathRequest = z.output<
  typeof AdminUpdateFitnessPathRequestSchema
>;

const AdminFitnessLessonBaseSchema = z.object({
  slug: SlugInputSchema,
  pathId: z.string().uuid().nullable().optional(),
  primaryPrerequisiteId: z.string().uuid().nullable().optional(),
  requiresMasteryOfPrerequisite: z.boolean().default(false),
  stepOrder: z.coerce.number().int().min(1).max(100).default(1),
  discipline: FitnessDisciplineSchema,
  yogaSubModule: YogaSubModuleSchema.nullable().optional(),
  style: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(80),
  practiceGroup: z.string().trim().min(2).max(120).default("General Practice"),
  difficulty: FitnessDifficultySchema.default("BEGINNER"),
  supervisionLevel: FitnessSupervisionLevelSchema.default("SELF_PRACTICE"),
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
  targetChakras: z.array(CanonicalChakraKeySchema).default([]),
  contraindicationsEn: z
    .array(z.string().trim().min(1).max(320))
    .max(25)
    .default([]),
  contraindicationsHi: z
    .array(z.string().trim().min(1).max(320))
    .max(25)
    .default([]),
  counterposeSlug: OptionalLessonSlugRefSchema,
  complementarySlugs: z
    .array(z.string().trim().min(2).max(120))
    .max(15)
    .default([]),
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

export const AdminCreateFitnessLessonRequestSchema = AdminFitnessLessonBaseSchema.superRefine(
  refineHierarchyForCreate,
).transform(normalizeHierarchyOutput);
export type AdminCreateFitnessLessonRequest = z.input<typeof AdminCreateFitnessLessonRequestSchema>;
export type ParsedAdminCreateFitnessLessonRequest = z.output<
  typeof AdminCreateFitnessLessonRequestSchema
>;

export const AdminUpdateFitnessLessonRequestSchema = AdminFitnessLessonBaseSchema.partial()
  .superRefine(refineHierarchyForUpdate)
  .transform(normalizeHierarchyOutput);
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
