"use client";

import {
  CANONICAL_CHAKRA_CATALOG,
  CANONICAL_CHAKRA_KEYS,
  CANONICAL_MUSCLE_CATALOG,
  CANONICAL_MUSCLE_KEYS,
  FITNESS_DIFFICULTIES,
  FITNESS_DIFFICULTY_LABELS,
  YOGA_SUB_MODULES,
  YOGA_SUBMODULE_CATALOG,
  formatFitnessHierarchyBreadcrumb,
  type CanonicalChakraKey,
  type CanonicalMuscleKey,
  type FitnessDifficulty,
  type FitnessDiscipline,
  type FitnessHierarchyNodeStats,
  type FitnessHierarchySummary,
  type FitnessLessonCard,
  type FitnessMasteryStatus,
  type FitnessPathSummary,
  type YogaSubModule,
} from "@repo/contracts";
import { useEffect, useMemo, useRef, useState } from "react";

// ============================================================================
// 1. Helpers & Minimalist Glo Brand / Level Primitives
// ============================================================================

const HONORIFIC_PREFIXES = new Set(["dr.", "dr", "prof.", "prof", "mr.", "mr", "mrs.", "mrs", "ms.", "ms"]);

export function getUserInitials(displayName: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0 && !HONORIFIC_PREFIXES.has(token.toLowerCase()));

  if (parts.length === 0) {
    const raw = displayName.trim();
    return raw ? raw.slice(0, 2).toUpperCase() : "MC";
  }
  if (parts.length === 1) {
    return (parts[0] ?? "M").slice(0, 2).toUpperCase();
  }
  const first = parts[0]?.[0] ?? "M";
  const last = parts[parts.length - 1]?.[0] ?? "C";
  return `${first}${last}`.toUpperCase();
}

export function getFirstName(displayName: string): string {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0 && !HONORIFIC_PREFIXES.has(token.toLowerCase()));
  return parts[0] ?? displayName.trim();
}

export function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function formatGloLevel(difficulty: FitnessDifficulty): string {
  switch (difficulty) {
    case "BEGINNER":
      return "Level 1";
    case "INTERMEDIATE":
      return "Level 1-2";
    case "ADVANCED":
      return "Level 2-3";
  }
}

export function LevelBarsIcon({
  difficulty,
  className = "h-3 w-3",
}: {
  difficulty: FitnessDifficulty;
  className?: string;
}) {
  const activeCount = difficulty === "BEGINNER" ? 1 : difficulty === "INTERMEDIATE" ? 2 : 3;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
      className={className}
    >
      <rect
        x="1"
        y="7"
        width="2.2"
        height="4"
        rx="0.8"
        fill="currentColor"
        fillOpacity={activeCount >= 1 ? 1 : 0.32}
      />
      <rect
        x="4.9"
        y="4.5"
        width="2.2"
        height="6.5"
        rx="0.8"
        fill="currentColor"
        fillOpacity={activeCount >= 2 ? 1 : 0.32}
      />
      <rect
        x="8.8"
        y="1.5"
        width="2.2"
        height="9.5"
        rx="0.8"
        fill="currentColor"
        fillOpacity={activeCount >= 3 ? 1 : 0.32}
      />
    </svg>
  );
}

export function GloBrandMark({ onClick }: { onClick?: () => void }) {
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 transition-transform duration-200 group-hover:scale-105 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4 w-4"
        >
          <circle cx="12" cy="12" r="7.5" />
          <path d="M7.5 14.5c2.2-2.8 6.8-2.8 9 0" strokeLinecap="round" />
        </svg>
      </span>
      <span className="font-display text-base font-bold tracking-tight text-ink-primary">
        Fitness<span className="ml-1 font-semibold text-emerald-600 dark:text-emerald-400">Studio</span>
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group inline-flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
      >
        {content}
      </button>
    );
  }

  return <div className="group inline-flex items-center">{content}</div>;
}

// ============================================================================
// 2. Calm Editorial Poster Image with Offline Fallback
// ============================================================================

export function EditorialYoutubePoster({
  youtubeVideoId,
  coverImageUrl,
  discipline,
  yogaSubModule,
  alt,
  className = "",
}: {
  youtubeVideoId?: string | null;
  coverImageUrl?: string | null;
  discipline: FitnessDiscipline;
  yogaSubModule?: YogaSubModule | null;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const src = useMemo(() => {
    if (coverImageUrl && coverImageUrl.trim().length > 0) {
      return coverImageUrl.trim();
    }
    if (youtubeVideoId && youtubeVideoId.trim().length > 0) {
      return `https://i.ytimg.com/vi/${encodeURIComponent(youtubeVideoId.trim())}/hqdefault.jpg`;
    }
    return null;
  }, [coverImageUrl, youtubeVideoId]);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const palette =
    discipline === "CALISTHENICS"
      ? "from-[#DCE5E2] via-[#CBD8D4] to-[#B7C8C3] dark:from-[#0C262B] dark:via-[#12353B] dark:to-[#07161D]"
      : yogaSubModule === "MEDITATION" || yogaSubModule === "PRANAYAMA"
        ? "from-[#E2E1EA] via-[#D4D2E0] to-[#C3C0D3] dark:from-[#121D36] dark:via-[#182647] dark:to-[#091224]"
        : "from-[#DFF2EC] via-[#CBE8DF] to-[#B5DDD1] dark:from-[#0B282A] dark:via-[#103638] dark:to-[#071822]";

  const fallbackLabel =
    discipline === "CALISTHENICS"
      ? "CALISTHENICS"
      : yogaSubModule
        ? `YOGA • ${yogaSubModule}`
        : "YOGA";

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${palette} p-6 text-slate-700 dark:text-emerald-200/85 ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 64 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          className="h-10 w-16 opacity-65"
        >
          <circle cx="32" cy="14" r="7" />
          <path d="M16 32c5-7 27-7 32 0" strokeLinecap="round" />
          <line x1="8" y1="35" x2="56" y2="35" strokeOpacity="0.4" />
        </svg>
        <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] opacity-75">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full bg-gradient-to-br ${palette}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    </div>
  );
}

// ============================================================================
// 3. Glo.com Progressive 3-Row Drill-Down Search & Module-Scoped Filter Hero
// ============================================================================

export interface YogaFilterState {
  yogaSubModule: YogaSubModule | "ALL";
  asanaStage: FitnessDifficulty | "ALL";
  difficulty: FitnessDifficulty | "ALL";
  style: string;
  category: string;
  chakra: CanonicalChakraKey | "ALL";
  muscle: CanonicalMuscleKey | "ALL";
}

export type CalisthenicsPrerequisiteFilter =
  | "ALL"
  | "ENTRY_FOUNDATION"
  | "PROGRESSIVE_STEP"
  | "UNLOCKED";

export interface CalisthenicsFilterState {
  difficulty: FitnessDifficulty | "ALL";
  category: string;
  style: string;
  muscle: CanonicalMuscleKey | "ALL";
  prerequisite: CalisthenicsPrerequisiteFilter;
}

export interface GloFilterState {
  searchQuery: string;
  discipline: FitnessDiscipline | "ALL";
  yoga: YogaFilterState;
  calisthenics: CalisthenicsFilterState;
}

export const INITIAL_YOGA_FILTER_STATE: YogaFilterState = {
  yogaSubModule: "ALL",
  asanaStage: "ALL",
  difficulty: "ALL",
  style: "ALL",
  category: "ALL",
  chakra: "ALL",
  muscle: "ALL",
};

export const INITIAL_CALISTHENICS_FILTER_STATE: CalisthenicsFilterState = {
  difficulty: "ALL",
  category: "ALL",
  style: "ALL",
  muscle: "ALL",
  prerequisite: "ALL",
};

export const INITIAL_GLO_FILTER_STATE: GloFilterState = {
  searchQuery: "",
  discipline: "ALL",
  yoga: INITIAL_YOGA_FILTER_STATE,
  calisthenics: INITIAL_CALISTHENICS_FILTER_STATE,
};

const YOGA_CHAKRA_FILTER_LABELS: Record<CanonicalChakraKey, string> = {
  mooladhara: "Muladhara",
  swadhisthana: "Swadhisthana",
  manipura: "Manipura",
  anahata: "Anahata",
  vishuddhi: "Vishuddhi",
  ajna: "Ajna",
  sahasrara: "Sahasrara",
  ida_nadi: "Ida Nadi",
  pingala_nadi: "Pingala Nadi",
  sushumna_nadi: "Sushumna Nadi",
};

const YOGA_MUSCLE_FILTER_LABELS: Record<CanonicalMuscleKey, string> = {
  core: "Deep Core & Udara",
  shoulders: "Shoulders & Girdle",
  upper_back: "Thoracic Spine & Upper Back",
  lower_back: "Lumbar Spine & Erectors",
  arms: "Arms & Triceps",
  forearms_wrists: "Forearms & Wrist Tripod",
  chest: "Chest & Ribcage",
  hamstrings: "Hamstrings & Posterior Chain",
  glutes: "Glutes & Pelvis",
  quads: "Quadriceps",
  calves: "Calves & Ankles",
  hip_flexors: "Iliopsoas & Hip Flexors",
  neck_traps: "Cervical Alignment & Traps",
};

const CALISTHENICS_MUSCLE_ORDER: readonly CanonicalMuscleKey[] = [
  "shoulders",
  "upper_back",
  "arms",
  "forearms_wrists",
  "core",
  "chest",
  "neck_traps",
  "glutes",
  "hip_flexors",
  "hamstrings",
  "quads",
  "calves",
  "lower_back",
];

const CALISTHENICS_MUSCLE_FILTER_LABELS: Record<CanonicalMuscleKey, string> = {
  shoulders: "Deltoids & Scapular Serratus",
  upper_back: "Latissimus Dorsi & Rhomboids",
  arms: "Triceps & Elbow Lockout",
  forearms_wrists: "Forearm Flexors & Wrists",
  core: "Core & Hollow Compression",
  chest: "Pectoralis Major",
  neck_traps: "Scapular Traps & Cervical",
  glutes: "Gluteal Complex",
  hip_flexors: "Iliopsoas & Hip Flexors",
  hamstrings: "Hamstrings & Pike Line",
  quads: "Quadriceps",
  calves: "Calves & Ankles",
  lower_back: "Lumbar Stabilizers",
};

const CALISTHENICS_PREREQUISITE_LABELS: Record<
  Exclude<CalisthenicsPrerequisiteFilter, "ALL">,
  string
> = {
  ENTRY_FOUNDATION: "Entry foundation (no prereq)",
  PROGRESSIVE_STEP: "Builds on prerequisite",
  UNLOCKED: "Unlocked & ready",
};

export interface ScopedFilterCatalog {
  yoga: {
    styles: string[];
    categories: string[];
    muscles: CanonicalMuscleKey[];
  };
  calisthenics: {
    styles: string[];
    categories: string[];
    muscles: CanonicalMuscleKey[];
  };
}

export function deriveScopedFilterCatalog(
  lessons: readonly FitnessLessonCard[],
): ScopedFilterCatalog {
  const yogaStyles = new Set<string>();
  const yogaCategories = new Set<string>();
  const yogaMuscles = new Set<CanonicalMuscleKey>();

  const caliStyles = new Set<string>();
  const caliCategories = new Set<string>();
  const caliMuscles = new Set<CanonicalMuscleKey>();

  let yogaLessonCount = 0;
  let caliLessonCount = 0;

  for (const lesson of lessons) {
    if (lesson.discipline === "YOGA") {
      yogaLessonCount += 1;
      yogaStyles.add(lesson.style);
      yogaCategories.add(lesson.category);
      for (const m of lesson.targetMusclesPrimary) yogaMuscles.add(m);
      for (const m of lesson.targetMusclesSecondary) yogaMuscles.add(m);
    } else if (lesson.discipline === "CALISTHENICS" && lesson.yogaSubModule === null) {
      caliLessonCount += 1;
      caliStyles.add(lesson.style);
      caliCategories.add(lesson.category);
      for (const m of lesson.targetMusclesPrimary) caliMuscles.add(m);
      for (const m of lesson.targetMusclesSecondary) caliMuscles.add(m);
    }
  }

  return {
    yoga: {
      styles: Array.from(yogaStyles).sort(),
      categories: Array.from(yogaCategories).sort(),
      muscles:
        yogaLessonCount > 0
          ? CANONICAL_MUSCLE_KEYS.filter((k) => yogaMuscles.has(k))
          : [...CANONICAL_MUSCLE_KEYS],
    },
    calisthenics: {
      styles: Array.from(caliStyles).sort(),
      categories: Array.from(caliCategories).sort(),
      muscles:
        caliLessonCount > 0
          ? CALISTHENICS_MUSCLE_ORDER.filter((k) => caliMuscles.has(k))
          : [...CALISTHENICS_MUSCLE_ORDER],
    },
  };
}

export function countYogaFilters(yoga: YogaFilterState): number {
  let count = 0;
  if (yoga.yogaSubModule !== "ALL") count += 1;
  if (
    yoga.difficulty !== "ALL" ||
    (yoga.yogaSubModule === "ASANA" && yoga.asanaStage !== "ALL")
  ) {
    count += 1;
  }
  if (yoga.style !== "ALL") count += 1;
  if (yoga.category !== "ALL") count += 1;
  if (yoga.chakra !== "ALL") count += 1;
  if (yoga.muscle !== "ALL") count += 1;
  return count;
}

export function countCalisthenicsFilters(calisthenics: CalisthenicsFilterState): number {
  let count = 0;
  if (calisthenics.difficulty !== "ALL") count += 1;
  if (calisthenics.category !== "ALL") count += 1;
  if (calisthenics.style !== "ALL") count += 1;
  if (calisthenics.muscle !== "ALL") count += 1;
  if (calisthenics.prerequisite !== "ALL") count += 1;
  return count;
}

/**
 * Counts active filter dimensions strictly for the currently selected submodule.
 * Always returns 0 on `All Fitness` (`discipline === "ALL"`).
 */
export function countPopoverFilters(filters: GloFilterState): number {
  if (filters.discipline === "YOGA") {
    return countYogaFilters(filters.yoga);
  }
  if (filters.discipline === "CALISTHENICS") {
    return countCalisthenicsFilters(filters.calisthenics);
  }
  return 0;
}

/**
 * True only when the search query or the currently active module's filters are non-default.
 * Inactive module filter state never leaks into active checks.
 */
export function hasActiveGloFilters(filters: GloFilterState): boolean {
  if (filters.searchQuery.trim().length > 0) {
    return true;
  }
  return countPopoverFilters(filters) > 0;
}

/**
 * Resets only the active module's filter state (preserving `discipline`, `searchQuery`,
 * and the inactive module's isolated filter slice).
 */
export function clearActiveModuleFilters(filters: GloFilterState): GloFilterState {
  if (filters.discipline === "YOGA") {
    return {
      ...filters,
      yoga: { ...INITIAL_YOGA_FILTER_STATE },
    };
  }
  if (filters.discipline === "CALISTHENICS") {
    return {
      ...filters,
      calisthenics: { ...INITIAL_CALISTHENICS_FILTER_STATE },
    };
  }
  return filters;
}

/**
 * Clears `searchQuery` and resets only the currently active module's filter slice,
 * preserving the active `discipline` selection and the other module's isolated state.
 */
export function clearActiveGloFilters(filters: GloFilterState): GloFilterState {
  return {
    ...clearActiveModuleFilters(filters),
    searchQuery: "",
  };
}

export function describeActiveHierarchyTitle(filters: GloFilterState): {
  programsHeading: string;
  programsSubheading: string;
  classesHeading: string;
} {
  if (filters.discipline === "CALISTHENICS") {
    return {
      programsHeading: "Calisthenics Skill Programs",
      programsSubheading:
        "Independent peer bodyweight skill tree from scapular protraction and hollow body bracing to freestanding handstand.",
      classesHeading: "Calisthenics Skill Classes",
    };
  }

  if (filters.discipline === "YOGA") {
    const { yogaSubModule, asanaStage } = filters.yoga;
    if (yogaSubModule === "ASANA") {
      if (asanaStage !== "ALL") {
        const stageLabel = FITNESS_DIFFICULTY_LABELS[asanaStage].en;
        return {
          programsHeading: `Yoga • Asana • ${stageLabel} Stage`,
          programsSubheading: YOGA_SUBMODULE_CATALOG.ASANA.descriptionEn,
          classesHeading: `Yoga • Asana • ${stageLabel} Classes`,
        };
      }
      return {
        programsHeading: "Yoga • Asana Stage Programs (Beginner, Intermediate & Advanced)",
        programsSubheading: YOGA_SUBMODULE_CATALOG.ASANA.descriptionEn,
        classesHeading: "Yoga • Asana Classes",
      };
    }

    if (yogaSubModule !== "ALL") {
      const subMeta = YOGA_SUBMODULE_CATALOG[yogaSubModule];
      return {
        programsHeading: `Yoga • ${subMeta.titleEn} Program`,
        programsSubheading: subMeta.descriptionEn,
        classesHeading: `Yoga • ${subMeta.titleEn} Classes`,
      };
    }

    return {
      programsHeading: "Yoga Programs (Asana, Pranayama, Bandha, Mudra & Meditation)",
      programsSubheading:
        "Classical Hatha & Tantric Yoga organized across 5 dedicated sub-modules with cross-branch Bandha safety prerequisites.",
      classesHeading: "All Yoga Classes",
    };
  }

  return {
    programsHeading: "Yoga & Calisthenics Guided Programs",
    programsSubheading:
      "Hierarchical Yoga branches (Asana stages, Pranayama, Bandha, Mudra & Meditation) alongside the independent Calisthenics Skill Tree.",
    classesHeading: filters.searchQuery.trim().length > 0 ? "Filtered Classes" : "All Studio Classes",
  };
}

function matchesCalisthenicsPrerequisite(
  lesson: Pick<FitnessLessonCard, "primaryPrerequisiteId" | "isPrerequisiteLocked">,
  prerequisite: CalisthenicsPrerequisiteFilter,
): boolean {
  switch (prerequisite) {
    case "ALL":
      return true;
    case "ENTRY_FOUNDATION":
      return lesson.primaryPrerequisiteId === null;
    case "PROGRESSIVE_STEP":
      return lesson.primaryPrerequisiteId !== null;
    case "UNLOCKED":
      return !lesson.isPrerequisiteLocked;
  }
}

export function filterGloLessons(
  lessons: readonly FitnessLessonCard[],
  filters: GloFilterState,
): FitnessLessonCard[] {
  const q = filters.searchQuery.trim().toLowerCase();

  return lessons.filter((lesson) => {
    if (filters.discipline === "YOGA") {
      if (lesson.discipline !== "YOGA") {
        return false;
      }
      const { yoga } = filters;
      if (yoga.yogaSubModule !== "ALL" && lesson.yogaSubModule !== yoga.yogaSubModule) {
        return false;
      }
      if (
        yoga.yogaSubModule === "ASANA" &&
        yoga.asanaStage !== "ALL" &&
        lesson.difficulty !== yoga.asanaStage
      ) {
        return false;
      }
      if (yoga.difficulty !== "ALL" && lesson.difficulty !== yoga.difficulty) {
        return false;
      }
      if (yoga.style !== "ALL" && lesson.style.toLowerCase() !== yoga.style.toLowerCase()) {
        return false;
      }
      if (
        yoga.category !== "ALL" &&
        lesson.category.toLowerCase() !== yoga.category.toLowerCase()
      ) {
        return false;
      }
      if (
        yoga.muscle !== "ALL" &&
        !lesson.targetMusclesPrimary.includes(yoga.muscle) &&
        !lesson.targetMusclesSecondary.includes(yoga.muscle)
      ) {
        return false;
      }
      if (yoga.chakra !== "ALL" && !lesson.targetChakras.includes(yoga.chakra)) {
        return false;
      }
    } else if (filters.discipline === "CALISTHENICS") {
      if (lesson.discipline !== "CALISTHENICS" || lesson.yogaSubModule !== null) {
        return false;
      }
      const { calisthenics } = filters;
      if (
        calisthenics.difficulty !== "ALL" &&
        lesson.difficulty !== calisthenics.difficulty
      ) {
        return false;
      }
      if (
        calisthenics.category !== "ALL" &&
        lesson.category.toLowerCase() !== calisthenics.category.toLowerCase()
      ) {
        return false;
      }
      if (
        calisthenics.style !== "ALL" &&
        lesson.style.toLowerCase() !== calisthenics.style.toLowerCase()
      ) {
        return false;
      }
      if (
        calisthenics.muscle !== "ALL" &&
        !lesson.targetMusclesPrimary.includes(calisthenics.muscle) &&
        !lesson.targetMusclesSecondary.includes(calisthenics.muscle)
      ) {
        return false;
      }
      if (!matchesCalisthenicsPrerequisite(lesson, calisthenics.prerequisite)) {
        return false;
      }
    }

    if (q) {
      const searchableTokens = [
        lesson.titleEn,
        lesson.subtitleEn,
        lesson.sanskritOrAltName ?? "",
        lesson.practiceGroup,
        lesson.style,
        lesson.category,
        lesson.discipline,
        formatFitnessHierarchyBreadcrumb(lesson, "en"),
        lesson.pathTitleEn ?? "",
      ];
      if (filters.discipline !== "CALISTHENICS") {
        searchableTokens.push(lesson.yogaSubModule ?? "", ...lesson.targetChakras);
      }
      const hay = searchableTokens.join(" ").toLowerCase();
      if (!hay.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

export function filterGloPaths(
  paths: readonly FitnessPathSummary[],
  filters: GloFilterState,
): FitnessPathSummary[] {
  const q = filters.searchQuery.trim().toLowerCase();

  return paths.filter((path) => {
    if (filters.discipline === "YOGA") {
      if (path.discipline !== "YOGA") {
        return false;
      }
      const { yoga } = filters;
      if (yoga.yogaSubModule !== "ALL" && path.yogaSubModule !== yoga.yogaSubModule) {
        return false;
      }
      if (
        yoga.yogaSubModule === "ASANA" &&
        yoga.asanaStage !== "ALL" &&
        path.difficulty !== yoga.asanaStage
      ) {
        return false;
      }
      if (
        yoga.difficulty !== "ALL" &&
        path.difficulty !== yoga.difficulty &&
        !path.steps.some((s) => s.difficulty === yoga.difficulty)
      ) {
        return false;
      }
      if (
        yoga.style !== "ALL" &&
        path.style.toLowerCase() !== yoga.style.toLowerCase() &&
        !path.steps.some((s) => s.style.toLowerCase() === yoga.style.toLowerCase())
      ) {
        return false;
      }
      if (
        yoga.category !== "ALL" &&
        !path.steps.some((s) => s.category.toLowerCase() === yoga.category.toLowerCase())
      ) {
        return false;
      }
      if (
        yoga.muscle !== "ALL" &&
        !path.steps.some(
          (s) =>
            s.targetMusclesPrimary.includes(yoga.muscle as CanonicalMuscleKey) ||
            s.targetMusclesSecondary.includes(yoga.muscle as CanonicalMuscleKey),
        )
      ) {
        return false;
      }
      if (
        yoga.chakra !== "ALL" &&
        !path.steps.some((s) => s.targetChakras.includes(yoga.chakra as CanonicalChakraKey))
      ) {
        return false;
      }
    } else if (filters.discipline === "CALISTHENICS") {
      if (path.discipline !== "CALISTHENICS" || path.yogaSubModule !== null) {
        return false;
      }
      const { calisthenics } = filters;
      if (
        calisthenics.difficulty !== "ALL" &&
        path.difficulty !== calisthenics.difficulty &&
        !path.steps.some((s) => s.difficulty === calisthenics.difficulty)
      ) {
        return false;
      }
      if (
        calisthenics.category !== "ALL" &&
        !path.steps.some(
          (s) => s.category.toLowerCase() === calisthenics.category.toLowerCase(),
        )
      ) {
        return false;
      }
      if (
        calisthenics.style !== "ALL" &&
        path.style.toLowerCase() !== calisthenics.style.toLowerCase() &&
        !path.steps.some((s) => s.style.toLowerCase() === calisthenics.style.toLowerCase())
      ) {
        return false;
      }
      if (
        calisthenics.muscle !== "ALL" &&
        !path.steps.some(
          (s) =>
            s.targetMusclesPrimary.includes(calisthenics.muscle as CanonicalMuscleKey) ||
            s.targetMusclesSecondary.includes(calisthenics.muscle as CanonicalMuscleKey),
        )
      ) {
        return false;
      }
      if (
        calisthenics.prerequisite !== "ALL" &&
        !path.steps.some((s) => matchesCalisthenicsPrerequisite(s, calisthenics.prerequisite))
      ) {
        return false;
      }
    }

    if (q) {
      const searchableTokens = [
        path.titleEn,
        path.descriptionEn,
        path.pedagogicalFocusEn ?? "",
        path.style,
        path.discipline,
        formatFitnessHierarchyBreadcrumb(path, "en"),
        ...path.steps.flatMap((s) => [
          s.titleEn,
          s.sanskritOrAltName ?? "",
          s.practiceGroup,
          s.category,
        ]),
      ];
      if (filters.discipline !== "CALISTHENICS") {
        searchableTokens.push(path.yogaSubModule ?? "");
      }
      const hay = searchableTokens.join(" ").toLowerCase();
      if (!hay.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

// ============================================================================
// 3A. Dedicated Module-Specific Filter Panels (Yoga vs. Calisthenics)
// ============================================================================

interface YogaFilterPanelProps {
  yoga: YogaFilterState;
  catalog: ScopedFilterCatalog["yoga"];
  onChange: (nextYoga: YogaFilterState) => void;
  onClear: () => void;
  onClose: () => void;
}

export function YogaFilterPanel({
  yoga,
  catalog,
  onChange,
  onClear,
  onClose,
}: YogaFilterPanelProps) {
  const effectiveLevel =
    yoga.difficulty !== "ALL"
      ? yoga.difficulty
      : yoga.yogaSubModule === "ASANA" && yoga.asanaStage !== "ALL"
        ? yoga.asanaStage
        : "ALL";

  return (
    <div data-testid="glo-yoga-filter-panel">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
        <span className="text-sm font-semibold text-stone-900 dark:text-white">
          Refine yoga classes &amp; psychophysiology
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="glo-filter-panel-clear"
            onClick={onClear}
            className="text-xs font-medium text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-white"
          >
            Clear
          </button>
          <button
            type="button"
            data-testid="glo-filter-panel-done"
            onClick={onClose}
            className="rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950 dark:hover:bg-stone-200"
          >
            Done
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Level */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Level
          </label>
          <select
            aria-label="Filter Yoga by Level"
            value={effectiveLevel}
            onChange={(e) => {
              const nextLevel = e.target.value as FitnessDifficulty | "ALL";
              onChange({
                ...yoga,
                difficulty: nextLevel,
                asanaStage: yoga.yogaSubModule === "ASANA" ? nextLevel : "ALL",
              });
            }}
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All levels</option>
            {FITNESS_DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {FITNESS_DIFFICULTY_LABELS[diff].en} ({formatGloLevel(diff)})
              </option>
            ))}
          </select>
        </div>

        {/* Yoga Branch */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Yoga Branch
          </label>
          <select
            aria-label="Filter by Yoga Branch"
            value={yoga.yogaSubModule}
            onChange={(e) => {
              const nextBranch = e.target.value as YogaSubModule | "ALL";
              onChange({
                ...yoga,
                yogaSubModule: nextBranch,
                asanaStage: nextBranch === "ASANA" ? yoga.difficulty : "ALL",
              });
            }}
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All branches</option>
            {YOGA_SUB_MODULES.map((branchKey) => (
              <option key={branchKey} value={branchKey}>
                {YOGA_SUBMODULE_CATALOG[branchKey].titleEn}
              </option>
            ))}
          </select>
        </div>

        {/* Yoga Style / Tradition */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Yoga Style
          </label>
          <select
            aria-label="Filter by Yoga Style"
            value={yoga.style}
            onChange={(e) =>
              onChange({
                ...yoga,
                style: e.target.value,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All yoga styles</option>
            {catalog.styles.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Focus Area */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Focus Area
          </label>
          <select
            aria-label="Filter Yoga by Focus Area"
            value={yoga.category}
            onChange={(e) =>
              onChange({
                ...yoga,
                category: e.target.value,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All focus areas</option>
            {catalog.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Target Chakra / Nadi Selector */}
      <div className="mt-4 border-t border-stone-100 pt-3.5 dark:border-stone-800">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Target Chakra / Nadi
        </span>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...yoga, chakra: "ALL" })}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              yoga.chakra === "ALL"
                ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
            }`}
          >
            Any
          </button>
          {CANONICAL_CHAKRA_KEYS.map((key) => {
            const selected = yoga.chakra === key;
            return (
              <button
                key={key}
                type="button"
                title={CANONICAL_CHAKRA_CATALOG[key].labelEn}
                onClick={() =>
                  onChange({
                    ...yoga,
                    chakra: selected ? "ALL" : key,
                  })
                }
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  selected
                    ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                    : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                }`}
              >
                {YOGA_CHAKRA_FILTER_LABELS[key]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Yoga Target Muscle / Alignment Selector */}
      <div className="mt-4 border-t border-stone-100 pt-3.5 dark:border-stone-800">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Target Muscle / Alignment
        </span>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...yoga, muscle: "ALL" })}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              yoga.muscle === "ALL"
                ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
            }`}
          >
            Any
          </button>
          {catalog.muscles.map((key) => {
            const selected = yoga.muscle === key;
            return (
              <button
                key={key}
                type="button"
                title={CANONICAL_MUSCLE_CATALOG[key].labelEn}
                onClick={() =>
                  onChange({
                    ...yoga,
                    muscle: selected ? "ALL" : key,
                  })
                }
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  selected
                    ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                    : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                }`}
              >
                {YOGA_MUSCLE_FILTER_LABELS[key]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface CalisthenicsFilterPanelProps {
  calisthenics: CalisthenicsFilterState;
  catalog: ScopedFilterCatalog["calisthenics"];
  onChange: (nextCalisthenics: CalisthenicsFilterState) => void;
  onClear: () => void;
  onClose: () => void;
}

export function CalisthenicsFilterPanel({
  calisthenics,
  catalog,
  onChange,
  onClear,
  onClose,
}: CalisthenicsFilterPanelProps) {
  return (
    <div data-testid="glo-calisthenics-filter-panel">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
        <span className="text-sm font-semibold text-stone-900 dark:text-white">
          Refine calisthenics skills &amp; biomechanics
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="glo-filter-panel-clear"
            onClick={onClear}
            className="text-xs font-medium text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-white"
          >
            Clear
          </button>
          <button
            type="button"
            data-testid="glo-filter-panel-done"
            onClick={onClose}
            className="rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950 dark:hover:bg-stone-200"
          >
            Done
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Skill Level / Progression Stage */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Skill Level / Stage
          </label>
          <select
            aria-label="Filter Calisthenics by Skill Level"
            value={calisthenics.difficulty}
            onChange={(e) =>
              onChange({
                ...calisthenics,
                difficulty: e.target.value as FitnessDifficulty | "ALL",
              })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All progression stages</option>
            {FITNESS_DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {FITNESS_DIFFICULTY_LABELS[diff].en} ({formatGloLevel(diff)})
              </option>
            ))}
          </select>
        </div>

        {/* Movement Category */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Movement Category
          </label>
          <select
            aria-label="Filter by Movement Category"
            value={calisthenics.category}
            onChange={(e) =>
              onChange({
                ...calisthenics,
                category: e.target.value,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All movement categories</option>
            {catalog.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Skill Tree / Style */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Skill Tree / Style
          </label>
          <select
            aria-label="Filter by Skill Tree Style"
            value={calisthenics.style}
            onChange={(e) =>
              onChange({
                ...calisthenics,
                style: e.target.value,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All skill styles</option>
            {catalog.styles.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Prerequisites */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Prerequisites
          </label>
          <select
            aria-label="Filter by Skill Prerequisites"
            value={calisthenics.prerequisite}
            onChange={(e) =>
              onChange({
                ...calisthenics,
                prerequisite: e.target.value as CalisthenicsPrerequisiteFilter,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
          >
            <option value="ALL">All progression steps</option>
            <option value="ENTRY_FOUNDATION">Entry foundation (no prereq)</option>
            <option value="PROGRESSIVE_STEP">Builds on prerequisite</option>
            <option value="UNLOCKED">Unlocked &amp; ready</option>
          </select>
        </div>
      </div>

      {/* Target Muscle & Joint Mechanics Selector */}
      <div className="mt-4 border-t border-stone-100 pt-3.5 dark:border-stone-800">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Target Muscle &amp; Joint Mechanics
        </span>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...calisthenics, muscle: "ALL" })}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              calisthenics.muscle === "ALL"
                ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
            }`}
          >
            Any
          </button>
          {catalog.muscles.map((key) => {
            const selected = calisthenics.muscle === key;
            return (
              <button
                key={key}
                type="button"
                title={CANONICAL_MUSCLE_CATALOG[key].labelEn}
                onClick={() =>
                  onChange({
                    ...calisthenics,
                    muscle: selected ? "ALL" : key,
                  })
                }
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  selected
                    ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                    : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                }`}
              >
                {CALISTHENICS_MUSCLE_FILTER_LABELS[key]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface GloSearchHeroProps {
  filters: GloFilterState;
  onChange: (next: GloFilterState) => void;
  lessons: readonly FitnessLessonCard[];
  hierarchySummary?: FitnessHierarchySummary | null;
  showMasteryProgress?: boolean;
}

export function GloSearchHero({
  filters,
  onChange,
  lessons,
  hierarchySummary = null,
  showMasteryProgress = false,
}: GloSearchHeroProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  // Automatically close any open filter popover when returning to All Fitness
  useEffect(() => {
    if (filters.discipline === "ALL" && filtersOpen) {
      setFiltersOpen(false);
    }
  }, [filters.discipline, filtersOpen]);

  useEffect(() => {
    if (!filtersOpen) return;
    function handleOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setFiltersOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setFiltersOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [filtersOpen]);

  const scopedCatalog = useMemo(() => deriveScopedFilterCatalog(lessons), [lessons]);
  const popoverCount = countPopoverFilters(filters);

  const searchPlaceholder =
    filters.discipline === "CALISTHENICS"
      ? "Search Handstand, Pike Push-Ups, Hollow Body, Scapular Control, or muscles…"
      : filters.discipline === "YOGA"
        ? "Search Asana, Pranayama, Bandha, Mudra, Meditation, or Chakras…"
        : "Search Yoga, Calisthenics, Asana, Pranayama, or Handstand skills…";

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onDismiss: () => void }> = [];

    if (filters.discipline === "YOGA") {
      const { yoga } = filters;
      const effectiveLevel =
        yoga.difficulty !== "ALL"
          ? yoga.difficulty
          : yoga.yogaSubModule === "ASANA" && yoga.asanaStage !== "ALL"
            ? yoga.asanaStage
            : "ALL";

      if (effectiveLevel !== "ALL") {
        chips.push({
          key: "yoga-level",
          label: `Level: ${FITNESS_DIFFICULTY_LABELS[effectiveLevel].en}`,
          onDismiss: () =>
            onChange({
              ...filters,
              yoga: { ...yoga, difficulty: "ALL", asanaStage: "ALL" },
            }),
        });
      }
      if (yoga.style !== "ALL") {
        chips.push({
          key: "yoga-style",
          label: `Style: ${yoga.style}`,
          onDismiss: () => onChange({ ...filters, yoga: { ...yoga, style: "ALL" } }),
        });
      }
      if (yoga.category !== "ALL") {
        chips.push({
          key: "yoga-focus",
          label: `Focus: ${yoga.category}`,
          onDismiss: () => onChange({ ...filters, yoga: { ...yoga, category: "ALL" } }),
        });
      }
      if (yoga.chakra !== "ALL") {
        chips.push({
          key: "yoga-chakra",
          label: `Chakra/Nadi: ${YOGA_CHAKRA_FILTER_LABELS[yoga.chakra]}`,
          onDismiss: () => onChange({ ...filters, yoga: { ...yoga, chakra: "ALL" } }),
        });
      }
      if (yoga.muscle !== "ALL") {
        chips.push({
          key: "yoga-muscle",
          label: `Alignment: ${YOGA_MUSCLE_FILTER_LABELS[yoga.muscle]}`,
          onDismiss: () => onChange({ ...filters, yoga: { ...yoga, muscle: "ALL" } }),
        });
      }
    } else if (filters.discipline === "CALISTHENICS") {
      const { calisthenics } = filters;
      if (calisthenics.difficulty !== "ALL") {
        chips.push({
          key: "cali-level",
          label: `Stage: ${FITNESS_DIFFICULTY_LABELS[calisthenics.difficulty].en}`,
          onDismiss: () =>
            onChange({
              ...filters,
              calisthenics: { ...calisthenics, difficulty: "ALL" },
            }),
        });
      }
      if (calisthenics.category !== "ALL") {
        chips.push({
          key: "cali-category",
          label: `Category: ${calisthenics.category}`,
          onDismiss: () =>
            onChange({
              ...filters,
              calisthenics: { ...calisthenics, category: "ALL" },
            }),
        });
      }
      if (calisthenics.style !== "ALL") {
        chips.push({
          key: "cali-style",
          label: `Skill Tree: ${calisthenics.style}`,
          onDismiss: () =>
            onChange({
              ...filters,
              calisthenics: { ...calisthenics, style: "ALL" },
            }),
        });
      }
      if (calisthenics.prerequisite !== "ALL") {
        chips.push({
          key: "cali-prereq",
          label: CALISTHENICS_PREREQUISITE_LABELS[calisthenics.prerequisite],
          onDismiss: () =>
            onChange({
              ...filters,
              calisthenics: { ...calisthenics, prerequisite: "ALL" },
            }),
        });
      }
      if (calisthenics.muscle !== "ALL") {
        chips.push({
          key: "cali-muscle",
          label: `Mechanics: ${CALISTHENICS_MUSCLE_FILTER_LABELS[calisthenics.muscle]}`,
          onDismiss: () =>
            onChange({
              ...filters,
              calisthenics: { ...calisthenics, muscle: "ALL" },
            }),
        });
      }
    }

    return chips;
  }, [filters, onChange]);

  const chipBase =
    "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
  const chipIdle =
    "border-border-strong/75 bg-surface text-ink-secondary shadow-sm hover:border-emerald-500/45 hover:text-ink-primary dark:border-cyan-400/15 dark:bg-[#0B1D34] dark:text-slate-200 dark:hover:border-emerald-400/50";
  const chipActive =
    "border-emerald-500/50 bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-sm dark:border-emerald-400/60 dark:from-emerald-400 dark:to-teal-400 dark:text-[#03131A]";

  const asanaNode = hierarchySummary?.YOGA.subModules.ASANA ?? null;

  const formatStageSubcaption = (stats: FitnessHierarchyNodeStats | null | undefined): string => {
    if (!stats) return "";
    if (showMasteryProgress) {
      return `${stats.masteredCount}/${stats.lessonCount} mastered`;
    }
    return `${stats.lessonCount} ${stats.lessonCount === 1 ? "class" : "classes"}`;
  };

  return (
    <section
      aria-label="Search classes and guided programs"
      className="rounded-3xl border border-border-subtle/80 bg-secondary/75 px-5 py-7 shadow-glass backdrop-blur-xl sm:px-7 sm:py-8 dark:border-emerald-400/15 dark:bg-[#08172B]/85"
    >
      <div className="mx-auto max-w-4xl">
        {/* Centered Pill Search Input */}
        <div className="relative mx-auto flex max-w-3xl items-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-5 h-5 w-5 text-emerald-600 dark:text-emerald-400"
          >
            <circle cx="11" cy="11" r="7.5" />
            <path d="m20 20-3.5-3.5" />
          </svg>

          <input
            type="search"
            aria-label="What can we help you find?"
            data-testid="glo-search-input"
            value={filters.searchQuery}
            onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
            placeholder={searchPlaceholder}
            className="h-[50px] w-full rounded-full border border-border-strong/80 bg-surface py-3 pr-12 pl-12 text-sm text-ink-primary shadow-sm transition placeholder:text-ink-muted focus:border-emerald-500 focus:shadow-md focus:outline-none dark:border-cyan-400/20 dark:bg-[#0D2138] dark:text-slate-100"
          />

          {filters.searchQuery.length > 0 && (
            <button
              type="button"
              aria-label="Clear search query"
              onClick={() => onChange({ ...filters, searchQuery: "" })}
              className="absolute right-4 inline-flex h-7 w-7 items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
              </svg>
            </button>
          )}
        </div>

        {/* Progressive 3-Row Hierarchical Drill-Down */}
        <div ref={popoverRef} className="relative mt-4 space-y-3">
          {/* ROW 1 — Fitness Sub-Module Switcher: All Fitness | Yoga | Calisthenics (+ Scoped Filters) */}
          <div
            role="toolbar"
            aria-label="Fitness sub-modules"
            data-testid="glo-row1-discipline-bar"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            <button
              type="button"
              data-testid="glo-pill-all-fitness"
              aria-pressed={filters.discipline === "ALL"}
              onClick={() => {
                setFiltersOpen(false);
                onChange({
                  ...filters,
                  discipline: "ALL",
                });
              }}
              className={`${chipBase} ${filters.discipline === "ALL" ? chipActive : chipIdle}`}
            >
              <span>All Fitness</span>
              {hierarchySummary && (
                <span className="text-[11px] opacity-70">
                  ({hierarchySummary.totals.lessonCount})
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="glo-pill-yoga"
              aria-pressed={filters.discipline === "YOGA"}
              onClick={() => {
                if (filters.discipline !== "YOGA") {
                  setFiltersOpen(false);
                }
                onChange({
                  ...filters,
                  discipline: "YOGA",
                });
              }}
              className={`${chipBase} ${filters.discipline === "YOGA" ? chipActive : chipIdle}`}
            >
              <span>Yoga</span>
              {hierarchySummary && (
                <span className="text-[11px] opacity-70">
                  ({hierarchySummary.YOGA.lessonCount})
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="glo-pill-calisthenics"
              aria-pressed={filters.discipline === "CALISTHENICS"}
              onClick={() => {
                if (filters.discipline !== "CALISTHENICS") {
                  setFiltersOpen(false);
                }
                onChange({
                  ...filters,
                  discipline: "CALISTHENICS",
                });
              }}
              className={`${chipBase} ${
                filters.discipline === "CALISTHENICS" ? chipActive : chipIdle
              }`}
            >
              <span>Calisthenics</span>
              {hierarchySummary && (
                <span className="text-[11px] opacity-70">
                  ({hierarchySummary.CALISTHENICS.lessonCount})
                </span>
              )}
            </button>

            {/* Conditional Filters Trigger — Hidden completely on All Fitness ("ALL") */}
            {filters.discipline !== "ALL" && (
              <>
                <span
                  aria-hidden="true"
                  className="mx-0.5 hidden h-4 w-px bg-stone-300/80 sm:inline-block dark:bg-stone-700/80"
                />

                <button
                  type="button"
                  aria-expanded={filtersOpen}
                  data-testid="glo-chip-filters"
                  onClick={() => setFiltersOpen((prev) => !prev)}
                  className={`${chipBase} ${popoverCount > 0 || filtersOpen ? chipActive : chipIdle}`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    className="h-3.5 w-3.5"
                  >
                    <line x1="3" y1="5" x2="17" y2="5" />
                    <circle cx="7" cy="5" r="1.8" fill="currentColor" />
                    <line x1="3" y1="10" x2="17" y2="10" />
                    <circle cx="13" cy="10" r="1.8" fill="currentColor" />
                    <line x1="3" y1="15" x2="17" y2="15" />
                    <circle cx="9" cy="15" r="1.8" fill="currentColor" />
                  </svg>
                  <span>Filters</span>
                  {popoverCount > 0 && (
                    <span
                      data-testid="glo-chip-filters-count"
                      className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white/20 px-1 text-[10px] font-bold dark:bg-stone-900/20"
                    >
                      {popoverCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </div>

          {/* ROW 2 — Yoga Sub-Modules (rendered ONLY when discipline === "YOGA") */}
          {filters.discipline === "YOGA" && (
            <div
              role="toolbar"
              aria-label="Yoga sub-modules"
              data-testid="glo-row2-yoga-submodules"
              className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5"
            >
              <button
                type="button"
                data-testid="glo-yoga-pill-all"
                aria-pressed={filters.yoga.yogaSubModule === "ALL"}
                onClick={() =>
                  onChange({
                    ...filters,
                    discipline: "YOGA",
                    yoga: {
                      ...filters.yoga,
                      yogaSubModule: "ALL",
                      asanaStage: "ALL",
                    },
                  })
                }
                className={`rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                  filters.yoga.yogaSubModule === "ALL"
                    ? "border-stone-900 bg-stone-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-stone-950"
                    : "border-stone-200/90 bg-white/90 text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-[#141922] dark:text-stone-300 dark:hover:border-stone-700"
                }`}
              >
                All Yoga
              </button>

              {YOGA_SUB_MODULES.map((subKey) => {
                const subMeta = YOGA_SUBMODULE_CATALOG[subKey];
                const isSelected = filters.yoga.yogaSubModule === subKey;
                const branchCount = hierarchySummary?.YOGA.subModules[subKey]?.lessonCount;
                return (
                  <button
                    key={subKey}
                    type="button"
                    data-testid={`glo-yoga-pill-${subKey.toLowerCase()}`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      onChange({
                        ...filters,
                        discipline: "YOGA",
                        yoga: {
                          ...filters.yoga,
                          yogaSubModule: subKey,
                          asanaStage: subKey === "ASANA" ? filters.yoga.difficulty : "ALL",
                        },
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                      isSelected
                        ? "border-stone-900 bg-stone-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-stone-950"
                        : "border-stone-200/90 bg-white/90 text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-[#141922] dark:text-stone-300 dark:hover:border-stone-700"
                    }`}
                  >
                    <span>{subMeta.titleEn}</span>
                    {branchCount !== undefined && (
                      <span className="text-[10px] opacity-70">({branchCount})</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* ROW 3 — Asana Difficulty Stages (rendered ONLY when Yoga -> Asana is selected) */}
          {filters.discipline === "YOGA" && filters.yoga.yogaSubModule === "ASANA" && (
            <div
              role="toolbar"
              aria-label="Asana difficulty stages"
              data-testid="glo-row3-asana-stages"
              className="mx-auto grid max-w-3xl grid-cols-2 gap-2 pt-1 sm:grid-cols-4"
            >
              {(
                [
                  {
                    key: "ALL" as const,
                    label: "All Asana",
                    stats: asanaNode,
                  },
                  {
                    key: "BEGINNER" as const,
                    label: "Beginner",
                    stats: asanaNode?.stages.BEGINNER,
                  },
                  {
                    key: "INTERMEDIATE" as const,
                    label: "Intermediate",
                    stats: asanaNode?.stages.INTERMEDIATE,
                  },
                  {
                    key: "ADVANCED" as const,
                    label: "Advanced",
                    stats: asanaNode?.stages.ADVANCED,
                  },
                ] as const
              ).map((stageItem) => {
                const active = filters.yoga.asanaStage === stageItem.key;
                const subcaption = formatStageSubcaption(stageItem.stats);
                return (
                  <button
                    key={stageItem.key}
                    type="button"
                    data-testid={`glo-asana-stage-${stageItem.key.toLowerCase()}`}
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...filters,
                        discipline: "YOGA",
                        yoga: {
                          ...filters.yoga,
                          yogaSubModule: "ASANA",
                          asanaStage: stageItem.key,
                          difficulty: stageItem.key,
                        },
                      })
                    }
                    className={`flex flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? "border-stone-900 bg-stone-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-stone-950"
                        : "border-stone-200/90 bg-white/95 text-stone-800 hover:border-stone-300 dark:border-stone-800 dark:bg-[#141922] dark:text-stone-200 dark:hover:border-stone-700"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold">{stageItem.label}</span>
                      {stageItem.key !== "ALL" && (
                        <LevelBarsIcon difficulty={stageItem.key} className="h-3 w-3 opacity-80" />
                      )}
                    </div>
                    {subcaption && (
                      <span
                        className={`mt-0.5 text-[11px] ${
                          active
                            ? "text-white/80 dark:text-stone-700"
                            : "text-stone-500 dark:text-stone-400"
                        }`}
                      >
                        {subcaption}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Scoped Active Filter Chips (strictly for currently active submodule) */}
          {filters.discipline !== "ALL" && activeFilterChips.length > 0 && (
            <div
              data-testid="glo-active-filter-chips"
              className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5"
            >
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onDismiss}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-300/90 bg-white px-3 py-1 text-[11px] font-medium text-stone-700 shadow-sm transition hover:border-stone-400 hover:text-stone-950 dark:border-stone-700 dark:bg-[#161B24] dark:text-stone-200 dark:hover:border-stone-500 dark:hover:text-white"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true" className="text-stone-400 dark:text-stone-500">
                    &times;
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => onChange(clearActiveModuleFilters(filters))}
                className="px-2 py-1 text-[11px] font-medium text-stone-600 underline underline-offset-4 transition hover:text-stone-950 dark:text-stone-400 dark:hover:text-white"
              >
                Clear filters
              </button>
            </div>
          )}

          {/* Dynamic Module-Specific Filter Popover (Never rendered on All Fitness) */}
          {filtersOpen && filters.discipline !== "ALL" && (
            <div
              role="dialog"
              aria-label={
                filters.discipline === "YOGA"
                  ? "Yoga class filters"
                  : "Calisthenics skill filters"
              }
              data-testid="glo-filters-popover"
              data-filter-module={filters.discipline.toLowerCase()}
              className="absolute top-full left-1/2 z-30 mt-3 w-full max-w-2xl -translate-x-1/2 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-2xl dark:border-stone-800 dark:bg-[#161B26]"
            >
              {filters.discipline === "YOGA" ? (
                <YogaFilterPanel
                  yoga={filters.yoga}
                  catalog={scopedCatalog.yoga}
                  onChange={(nextYoga) => onChange({ ...filters, yoga: nextYoga })}
                  onClear={() => onChange(clearActiveModuleFilters(filters))}
                  onClose={() => setFiltersOpen(false)}
                />
              ) : (
                <CalisthenicsFilterPanel
                  calisthenics={filters.calisthenics}
                  catalog={scopedCatalog.calisthenics}
                  onChange={(nextCalisthenics) =>
                    onChange({ ...filters, calisthenics: nextCalisthenics })
                  }
                  onClear={() => onChange(clearActiveModuleFilters(filters))}
                  onClose={() => setFiltersOpen(false)}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 4. Glo.com Thumbnail-First Class Card with Hover Elevation
// ============================================================================

interface GloClassCardProps {
  lesson: FitnessLessonCard;
  onOpenLesson: (lessonId: string) => void;
  onQuickStatusChange?: (lessonId: string, status: FitnessMasteryStatus) => void;
  onOpenProgram?: (pathId: string) => void;
  preferNewBadge?: boolean;
}

export function GloClassCard({
  lesson,
  onOpenLesson,
  onQuickStatusChange,
  onOpenProgram,
  preferNewBadge = false,
}: GloClassCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const status = lesson.userProgress?.status ?? "NOT_STARTED";
  const isTheoryOnly = lesson.supervisionLevel === "IN_PERSON_GURU_ONLY";
  const canQuickLog = Boolean(onQuickStatusChange) && !isTheoryOnly && !lesson.isPrerequisiteLocked;
  const hierarchyBreadcrumb = useMemo(
    () => formatFitnessHierarchyBreadcrumb(lesson, "en"),
    [lesson],
  );

  const topBadge = useMemo(() => {
    if (isTheoryOnly) {
      return {
        text: "Theory Study Only",
        dotClass: "bg-amber-500",
      };
    }
    if (status === "MASTERED") {
      return {
        text: "Mastered",
        dotClass: "bg-emerald-500",
      };
    }
    if (lesson.isPrerequisiteLocked) {
      return {
        text: "Prerequisite Gate",
        dotClass: "bg-rose-500",
      };
    }
    if (status === "IN_PROGRESS") {
      return {
        text: "In Progress",
        dotClass: "bg-amber-500",
      };
    }
    if (preferNewBadge || !lesson.pathId || !lesson.isGlobal) {
      return {
        text: "New",
        dotClass: null,
      };
    }
    return {
      text: `Step ${lesson.stepOrder}`,
      dotClass: null,
    };
  }, [
    isTheoryOnly,
    lesson.isGlobal,
    lesson.isPrerequisiteLocked,
    lesson.pathId,
    lesson.stepOrder,
    preferNewBadge,
    status,
  ]);

  return (
    <article
      data-testid={`glo-class-card-${lesson.slug}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-card-menu]")) return;
        onOpenLesson(lesson.id);
      }}
      className="group relative flex cursor-pointer flex-col rounded-2xl border border-border-subtle/80 bg-surface/85 p-3.5 text-left shadow-glass backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/45 focus-within:border-emerald-500/45 dark:border-cyan-400/15 dark:bg-[#0D2035]/85 dark:hover:border-emerald-400/50"
    >
      {/* 16:9 Thumbnail Poster */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-stone-200/80 dark:bg-stone-800/80">
        <EditorialYoutubePoster
          youtubeVideoId={lesson.youtubeVideoId}
          discipline={lesson.discipline}
          yogaSubModule={lesson.yogaSubModule}
          alt={lesson.titleEn}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Subtle Top & Bottom Vignette for Crisp Overlay Contrast */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />

        {/* Top-Left Crisp Surface Pill */}
        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap text-stone-900 shadow-sm dark:bg-stone-950/90 dark:text-stone-100">
          {topBadge.dotClass && (
            <span className={`h-1.5 w-1.5 rounded-full ${topBadge.dotClass}`} />
          )}
          {topBadge.text}
        </span>

        {/* Bottom-Left Dark Translucent Level + Duration Pill */}
        <span className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white backdrop-blur-sm">
          <LevelBarsIcon difficulty={lesson.difficulty} className="h-3 w-3 shrink-0" />
          <span>{formatGloLevel(lesson.difficulty)}</span>
          <span aria-hidden="true" className="opacity-65">
            •
          </span>
          <span>{lesson.durationMinutes} mins</span>
        </span>
      </div>

      {/* Borderless Default Metadata -> Elevated Glo Hover Reveal */}
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p
            data-testid="card-hierarchy-breadcrumb"
            className="truncate text-[11px] font-medium tracking-wide text-stone-500 dark:text-stone-400"
          >
            {hierarchyBreadcrumb}
          </p>
          <h3 className="mt-0.5 truncate text-[15px] font-semibold leading-snug text-ink-primary">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLesson(lesson.id);
              }}
              className="truncate text-left focus-visible:underline focus-visible:outline-none"
            >
              {lesson.titleEn}
            </button>
          </h3>
          <p className="mt-0.5 truncate text-xs text-stone-500 dark:text-stone-400">
            {lesson.practiceGroup}
          </p>
        </div>

        {/* ••• Action Menu Button (Revealed on Hover / Focus) */}
        <div
          ref={menuRef}
          data-card-menu="true"
          className="relative shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label={`More options for ${lesson.titleEn}`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:opacity-100 focus-visible:outline-none dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white ${
              menuOpen
                ? "opacity-100 bg-stone-100 dark:bg-stone-800"
                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <circle cx="4.5" cy="10" r="1.4" />
              <circle cx="10" cy="10" r="1.4" />
              <circle cx="15.5" cy="10" r="1.4" />
            </svg>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-8 z-30 w-48 rounded-xl border border-stone-200 bg-white py-1.5 text-xs shadow-xl dark:border-stone-800 dark:bg-[#1A202C]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenLesson(lesson.id);
                }}
                className="flex w-full items-center px-3.5 py-2 text-left font-medium text-stone-800 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                {isTheoryOnly ? "Open reference study" : "Open class"}
              </button>
              {lesson.pathId && onOpenProgram && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProgram(lesson.pathId!);
                  }}
                  className="flex w-full items-center px-3.5 py-2 text-left text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  View stage curriculum
                </button>
              )}
              {canQuickLog && onQuickStatusChange && status !== "IN_PROGRESS" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onQuickStatusChange(lesson.id, "IN_PROGRESS");
                  }}
                  className="flex w-full items-center px-3.5 py-2 text-left text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  Save to In Progress
                </button>
              )}
              {canQuickLog && onQuickStatusChange && status !== "MASTERED" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onQuickStatusChange(lesson.id, "MASTERED");
                  }}
                  className="flex w-full items-center px-3.5 py-2 text-left text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  Mark as Mastered
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Smooth 2-Line Description Snippet Revealed on Hover / Focus */}
      <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-200 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100">
        <div className="overflow-hidden">
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
            {lesson.subtitleEn}
          </p>
        </div>
      </div>
    </article>
  );
}

// ============================================================================
// 5. Visual "6-Stage Classical Curriculum & Skill Programs" Card & Drawer
// ============================================================================

function selectProgramPosterVideoId(path: FitnessPathSummary): string | null {
  const nonTheorySteps = path.steps.filter(
    (s) => s.supervisionLevel !== "IN_PERSON_GURU_ONLY",
  );
  const targetStep =
    nonTheorySteps[nonTheorySteps.length - 1] ??
    path.steps[path.steps.length - 1] ??
    null;
  return targetStep?.youtubeVideoId ?? path.steps[0]?.youtubeVideoId ?? null;
}

export function GloProgramCard({
  path,
  onSelectProgram,
}: {
  path: FitnessPathSummary;
  onSelectProgram: (path: FitnessPathSummary) => void;
}) {
  const posterVideoId = selectProgramPosterVideoId(path);
  const hasStarted = path.completionPercent > 0 || path.inProgressCount > 0;
  const hierarchyBreadcrumb = formatFitnessHierarchyBreadcrumb(path, "en");

  return (
    <article
      data-testid={`glo-program-card-${path.slug}`}
      onClick={() => onSelectProgram(path)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelectProgram(path);
        }
      }}
      role="button"
      tabIndex={0}
      className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-2xl bg-stone-900 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
    >
      <EditorialYoutubePoster
        coverImageUrl={path.coverImageUrl}
        youtubeVideoId={posterVideoId}
        discipline={path.discipline}
        yogaSubModule={path.yogaSubModule}
        alt={path.titleEn}
        className="scale-[1.12] transition-transform duration-700 ease-out group-hover:scale-[1.17]"
      />

      {/* Rich Editorial Scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 to-black/15" />

      {/* Top Badges */}
      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-stone-950 shadow-sm">
          {path.estimatedWeeks} wks • {path.lessonCount} classes
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-white backdrop-blur-sm">
          <LevelBarsIcon difficulty={path.difficulty} className="h-2.5 w-2.5" />
          <span>{formatGloLevel(path.difficulty)}</span>
        </span>
      </div>

      {/* Bottom Program Info + Progress Bar */}
      <div className="absolute inset-x-4 bottom-4 text-white">
        <p
          data-testid="program-hierarchy-breadcrumb"
          className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/80"
        >
          {hierarchyBreadcrumb}
        </p>
        <h3 className="mt-1 line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-white">
          {path.titleEn}
        </h3>

        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-white/80">
            <span>
              {path.masteredCount} of {path.lessonCount} mastered
            </span>
            <span>{path.completionPercent}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${Math.max(path.completionPercent, hasStarted ? 8 : 0)}%` }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export function GloProgramDrawer({
  path,
  onClose,
  onOpenLesson,
}: {
  path: FitnessPathSummary | null;
  onClose: () => void;
  onOpenLesson: (lessonId: string) => void;
}) {
  useEffect(() => {
    if (!path) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose, path]);

  if (!path) return null;

  const posterVideoId = selectProgramPosterVideoId(path);
  const drawerBreadcrumb = formatFitnessHierarchyBreadcrumb(path, "en");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={path.titleEn}
      data-testid="glo-program-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border-subtle bg-surface shadow-2xl dark:border-cyan-400/20 dark:bg-[#071426]"
      >
        {/* Cover Header */}
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-stone-900">
          <EditorialYoutubePoster
            coverImageUrl={path.coverImageUrl}
            youtubeVideoId={posterVideoId}
            discipline={path.discipline}
            yogaSubModule={path.yogaSubModule}
            alt={path.titleEn}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/40 to-black/20" />

          <button
            type="button"
            aria-label="Close program drawer"
            onClick={onClose}
            className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>

          <div className="absolute inset-x-6 bottom-5 text-white">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
              <span
                data-testid="drawer-hierarchy-breadcrumb"
                className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-stone-950"
              >
                {drawerBreadcrumb}
              </span>
              <span>•</span>
              <span>{path.estimatedWeeks} weeks</span>
              <span>•</span>
              <span>{path.lessonCount} classes</span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{path.titleEn}</h2>
          </div>
        </div>

        {/* Program Description, Pedagogical Focus & Progress */}
        <div className="space-y-6 p-6">
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {path.descriptionEn}
            </p>

            {path.pedagogicalFocusEn && (
              <div className="rounded-xl border border-stone-200/90 bg-white/85 p-3.5 text-xs leading-relaxed text-stone-700 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-300">
                <span className="font-semibold text-stone-900 dark:text-white">
                  Pedagogical focus:{" "}
                </span>
                {path.pedagogicalFocusEn}
              </div>
            )}

            {path.prerequisitePathTitleEn && (
              <div className="text-xs text-stone-500 dark:text-stone-400">
                Recommended prior stage:{" "}
                <span className="font-medium text-stone-800 dark:text-stone-200">
                  {path.prerequisitePathTitleEn}
                </span>
              </div>
            )}

            <div className="rounded-xl border border-stone-200/90 bg-white p-4 dark:border-stone-800 dark:bg-[#161B24]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-stone-600 dark:text-stone-400">
                  Program progress
                </span>
                <span className="font-semibold text-stone-900 dark:text-white">
                  {path.masteredCount} of {path.lessonCount} classes mastered ({path.completionPercent}%)
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                <div
                  className="h-full rounded-full bg-stone-900 transition-all dark:bg-white"
                  style={{ width: `${path.completionPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Step-by-Step Progression List */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Sequential curriculum steps
            </h3>

            <div className="mt-3 space-y-3">
              {path.steps.map((step) => {
                const status = step.userProgress?.status ?? "NOT_STARTED";
                const isTheory = step.supervisionLevel === "IN_PERSON_GURU_ONLY";

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLesson(step.id);
                    }}
                    className="group flex w-full items-start gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-3 text-left transition hover:border-stone-400 hover:shadow-md dark:border-stone-800 dark:bg-[#161B24] dark:hover:border-stone-600"
                  >
                    <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-stone-200 dark:bg-stone-800">
                      <EditorialYoutubePoster
                        youtubeVideoId={step.youtubeVideoId}
                        discipline={step.discipline}
                        yogaSubModule={step.yogaSubModule}
                        alt={step.titleEn}
                        className="transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-1.5 left-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-stone-900">
                        Step {step.stepOrder}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="truncate text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          {formatFitnessHierarchyBreadcrumb(step, "en")}
                        </span>
                        {isTheory ? (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-200">
                            Theory Only
                          </span>
                        ) : status === "MASTERED" ? (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            Mastered
                          </span>
                        ) : step.isPrerequisiteLocked ? (
                          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                            Prereq Required
                          </span>
                        ) : status === "IN_PROGRESS" ? (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                            In Progress
                          </span>
                        ) : null}
                      </div>

                      <h4 className="mt-0.5 truncate text-sm font-semibold text-stone-900 group-hover:underline dark:text-white">
                        {step.titleEn}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs text-stone-500 dark:text-stone-400">
                        {step.subtitleEn}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-stone-400 dark:text-stone-500">
                        <span>{formatGloLevel(step.difficulty)}</span>
                        <span>•</span>
                        <span>{step.durationMinutes} mins</span>
                        {step.primaryPrerequisite && (
                          <>
                            <span>•</span>
                            <span className="truncate">
                              Prereq: Step {step.primaryPrerequisite.stepOrder}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
