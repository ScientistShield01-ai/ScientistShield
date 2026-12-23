"use client";

import {
  CANONICAL_CHAKRA_CATALOG,
  CANONICAL_CHAKRA_KEYS,
  CANONICAL_MUSCLE_CATALOG,
  CANONICAL_MUSCLE_KEYS,
  FITNESS_DIFFICULTIES,
  type CanonicalChakraKey,
  type CanonicalMuscleKey,
  type FitnessDifficulty,
  type FitnessDiscipline,
  type FitnessLessonCard,
  type FitnessMasteryStatus,
  type FitnessPathSummary,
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
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white transition-transform duration-200 group-hover:scale-105 dark:bg-white dark:text-stone-950">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-4 w-4"
        >
          <circle cx="12" cy="12" r="7.5" />
          <path d="M7.5 14.5c2.2-2.8 6.8-2.8 9 0" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-[19px] font-semibold tracking-[-0.03em] text-stone-900 dark:text-white">
        glo<span className="font-normal text-stone-400 dark:text-stone-500">.studio</span>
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
  alt,
  className = "",
}: {
  youtubeVideoId?: string | null;
  coverImageUrl?: string | null;
  discipline: FitnessDiscipline;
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

  if (!src || failed) {
    const palette =
      discipline === "YOGA"
        ? "from-[#E8E2D7] via-[#DCD3C4] to-[#C9BEAC] dark:from-[#1E222B] dark:via-[#252A34] dark:to-[#181C24]"
        : discipline === "CALISTHENICS"
          ? "from-[#DCE5E2] via-[#CBD8D4] to-[#B7C8C3] dark:from-[#192426] dark:via-[#1F2E30] dark:to-[#141D1F]"
          : "from-[#E2E1EA] via-[#D4D2E0] to-[#C3C0D3] dark:from-[#1D1F2B] dark:via-[#242736] dark:to-[#171923]";

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${palette} p-6 text-stone-700 dark:text-stone-300 ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 64 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          className="h-10 w-16 opacity-55"
        >
          <circle cx="32" cy="14" r="7" />
          <path d="M16 32c5-7 27-7 32 0" strokeLinecap="round" />
          <line x1="8" y1="35" x2="56" y2="35" strokeOpacity="0.4" />
        </svg>
        <span className="mt-2 text-[10px] font-medium uppercase tracking-[0.2em] opacity-65">
          {discipline}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

// ============================================================================
// 3. Glo.com Centered Search Bar & Horizontal Pill Filter Row
// ============================================================================

export type GloPracticeCluster =
  | "ALL"
  | "PAWANMUKTASANA"
  | "PRANAYAMA"
  | "BANDHA_MUDRA"
  | "INVERSIONS";

export interface GloFilterState {
  searchQuery: string;
  discipline: FitnessDiscipline | "ALL";
  stageNumber: number | "ALL";
  practiceCluster: GloPracticeCluster;
  style: string;
  difficulty: FitnessDifficulty | "ALL";
  category: string;
  muscle: CanonicalMuscleKey | "ALL";
  chakra: CanonicalChakraKey | "ALL";
}

export const INITIAL_GLO_FILTER_STATE: GloFilterState = {
  searchQuery: "",
  discipline: "ALL",
  stageNumber: "ALL",
  practiceCluster: "ALL",
  style: "ALL",
  difficulty: "ALL",
  category: "ALL",
  muscle: "ALL",
  chakra: "ALL",
};

export function hasActiveGloFilters(filters: GloFilterState): boolean {
  return (
    filters.searchQuery.trim().length > 0 ||
    filters.discipline !== "ALL" ||
    filters.stageNumber !== "ALL" ||
    filters.practiceCluster !== "ALL" ||
    filters.style !== "ALL" ||
    filters.difficulty !== "ALL" ||
    filters.category !== "ALL" ||
    filters.muscle !== "ALL" ||
    filters.chakra !== "ALL"
  );
}

export function countPopoverFilters(filters: GloFilterState): number {
  let count = 0;
  if (filters.difficulty !== "ALL") count += 1;
  if (filters.style !== "ALL") count += 1;
  if (filters.category !== "ALL") count += 1;
  if (filters.muscle !== "ALL") count += 1;
  if (filters.chakra !== "ALL") count += 1;
  return count;
}

function matchesPracticeCluster(
  lesson: Pick<FitnessLessonCard, "practiceGroup" | "style" | "category" | "titleEn">,
  cluster: GloPracticeCluster,
): boolean {
  if (cluster === "ALL") return true;
  const hay = `${lesson.practiceGroup} ${lesson.style} ${lesson.category} ${lesson.titleEn}`.toLowerCase();

  switch (cluster) {
    case "PAWANMUKTASANA":
      return hay.includes("pawanmuktasana") || hay.includes("shakti bandha");
    case "PRANAYAMA":
      return (
        hay.includes("pranayama") ||
        hay.includes("breath") ||
        hay.includes("kumbhaka")
      );
    case "BANDHA_MUDRA":
      return hay.includes("bandha") || hay.includes("mudra");
    case "INVERSIONS":
      return (
        hay.includes("inversion") ||
        hay.includes("inverted") ||
        hay.includes("sirshasana") ||
        hay.includes("sarvangasana") ||
        hay.includes("handstand")
      );
  }
}

export function filterGloLessons(
  lessons: readonly FitnessLessonCard[],
  filters: GloFilterState,
): FitnessLessonCard[] {
  const q = filters.searchQuery.trim().toLowerCase();

  return lessons.filter((lesson) => {
    if (filters.discipline !== "ALL" && lesson.discipline !== filters.discipline) {
      return false;
    }
    if (
      filters.stageNumber !== "ALL" &&
      lesson.pathStageNumber !== filters.stageNumber
    ) {
      return false;
    }
    if (!matchesPracticeCluster(lesson, filters.practiceCluster)) {
      return false;
    }
    if (filters.style !== "ALL" && lesson.style.toLowerCase() !== filters.style.toLowerCase()) {
      return false;
    }
    if (filters.difficulty !== "ALL" && lesson.difficulty !== filters.difficulty) {
      return false;
    }
    if (
      filters.category !== "ALL" &&
      lesson.category.toLowerCase() !== filters.category.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.muscle !== "ALL" &&
      !lesson.targetMusclesPrimary.includes(filters.muscle) &&
      !lesson.targetMusclesSecondary.includes(filters.muscle)
    ) {
      return false;
    }
    if (filters.chakra !== "ALL" && !lesson.targetChakras.includes(filters.chakra)) {
      return false;
    }
    if (q) {
      const hay = [
        lesson.titleEn,
        lesson.subtitleEn,
        lesson.sanskritOrAltName ?? "",
        lesson.practiceGroup,
        lesson.style,
        lesson.category,
        lesson.discipline,
        lesson.pathTitleEn ?? "",
        ...lesson.targetChakras,
      ]
        .join(" ")
        .toLowerCase();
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
    if (filters.discipline !== "ALL" && path.discipline !== filters.discipline) {
      return false;
    }
    if (filters.stageNumber !== "ALL" && path.stageNumber !== filters.stageNumber) {
      return false;
    }
    if (
      filters.practiceCluster !== "ALL" &&
      !path.steps.some((step) => matchesPracticeCluster(step, filters.practiceCluster))
    ) {
      return false;
    }
    if (
      filters.style !== "ALL" &&
      path.style.toLowerCase() !== filters.style.toLowerCase() &&
      !path.steps.some((s) => s.style.toLowerCase() === filters.style.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.difficulty !== "ALL" &&
      path.difficulty !== filters.difficulty &&
      !path.steps.some((s) => s.difficulty === filters.difficulty)
    ) {
      return false;
    }
    if (
      filters.category !== "ALL" &&
      !path.steps.some((s) => s.category.toLowerCase() === filters.category.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.muscle !== "ALL" &&
      !path.steps.some(
        (s) =>
          s.targetMusclesPrimary.includes(filters.muscle as CanonicalMuscleKey) ||
          s.targetMusclesSecondary.includes(filters.muscle as CanonicalMuscleKey),
      )
    ) {
      return false;
    }
    if (
      filters.chakra !== "ALL" &&
      !path.steps.some((s) => s.targetChakras.includes(filters.chakra as CanonicalChakraKey))
    ) {
      return false;
    }
    if (q) {
      const hay = [
        path.titleEn,
        path.descriptionEn,
        path.pedagogicalFocusEn ?? "",
        path.style,
        path.discipline,
        `stage ${path.stageNumber}`,
        ...path.steps.flatMap((s) => [
          s.titleEn,
          s.sanskritOrAltName ?? "",
          s.practiceGroup,
          s.category,
        ]),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

interface GloSearchHeroProps {
  filters: GloFilterState;
  onChange: (next: GloFilterState) => void;
  availableStyles: string[];
  availableCategories: string[];
}

export function GloSearchHero({
  filters,
  onChange,
  availableStyles,
  availableCategories,
}: GloSearchHeroProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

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

  const popoverCount = countPopoverFilters(filters);

  const chipBase =
    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400";
  const chipIdle =
    "border-stone-200/90 bg-white text-stone-700 shadow-sm hover:border-stone-300 hover:bg-stone-50 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-200 dark:hover:border-stone-700 dark:hover:bg-[#1D2430]";
  const chipActive =
    "border-stone-900 bg-stone-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-stone-950";

  const isYogaActive =
    filters.discipline === "YOGA" && filters.practiceCluster === "ALL";
  const isCalisthenicsActive = filters.discipline === "CALISTHENICS";
  const isMeditationActive =
    filters.discipline === "MEDITATION" && filters.practiceCluster === "ALL";

  return (
    <section
      aria-label="Search classes and guided programs"
      className="border-b border-stone-200/75 bg-[#F3F1EC]/85 px-6 py-10 sm:py-11 dark:border-stone-800/80 dark:bg-[#10141C]"
    >
      <div className="mx-auto max-w-4xl">
        {/* Centered Pill Search Input */}
        <div className="mx-auto max-w-3xl relative flex items-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-5 h-5 w-5 text-stone-400 dark:text-stone-500"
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
            placeholder="Search Pawanmuktasana, Pranayama, Bandhas, Inversions, Handstand, or Chakras…"
            className="h-[52px] w-full rounded-full border border-stone-200/95 bg-white py-3.5 pr-12 pl-12 text-[15px] text-stone-900 shadow-sm transition placeholder:text-stone-400 focus:border-stone-400 focus:shadow-md focus:outline-none dark:border-stone-800 dark:bg-[#171C26] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-600"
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

        {/* Centered Horizontal Pill Chip Rows: Disciplines & Classical Groups + Stage 1-6 */}
        <div ref={popoverRef} className="relative mt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* 1. Filters Popover Trigger */}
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
                <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white/20 px-1 text-[10px] font-bold dark:bg-stone-900/20">
                  {popoverCount}
                </span>
              )}
            </button>

            {/* 2. Yoga */}
            <button
              type="button"
              data-testid="glo-chip-yoga"
              onClick={() =>
                onChange({
                  ...filters,
                  discipline: isYogaActive ? "ALL" : "YOGA",
                  practiceCluster: "ALL",
                })
              }
              className={`${chipBase} ${isYogaActive ? chipActive : chipIdle}`}
            >
              <span>Yoga</span>
            </button>

            {/* 3. Calisthenics */}
            <button
              type="button"
              data-testid="glo-chip-calisthenics"
              onClick={() =>
                onChange({
                  ...filters,
                  discipline: isCalisthenicsActive ? "ALL" : "CALISTHENICS",
                  practiceCluster: "ALL",
                })
              }
              className={`${chipBase} ${isCalisthenicsActive ? chipActive : chipIdle}`}
            >
              <span>Calisthenics</span>
            </button>

            {/* 4. Meditation */}
            <button
              type="button"
              data-testid="glo-chip-meditation"
              onClick={() =>
                onChange({
                  ...filters,
                  discipline: isMeditationActive ? "ALL" : "MEDITATION",
                  practiceCluster: "ALL",
                })
              }
              className={`${chipBase} ${isMeditationActive ? chipActive : chipIdle}`}
            >
              <span>Meditation</span>
            </button>

            {/* 5. Pawanmuktasana */}
            <button
              type="button"
              data-testid="glo-chip-pawanmuktasana"
              onClick={() =>
                onChange({
                  ...filters,
                  discipline: "ALL",
                  practiceCluster:
                    filters.practiceCluster === "PAWANMUKTASANA"
                      ? "ALL"
                      : "PAWANMUKTASANA",
                })
              }
              className={`${chipBase} ${
                filters.practiceCluster === "PAWANMUKTASANA" ? chipActive : chipIdle
              }`}
            >
              <span>Pawanmuktasana</span>
            </button>

            {/* 6. Pranayama */}
            <button
              type="button"
              data-testid="glo-chip-pranayama"
              onClick={() =>
                onChange({
                  ...filters,
                  discipline: "ALL",
                  practiceCluster:
                    filters.practiceCluster === "PRANAYAMA" ? "ALL" : "PRANAYAMA",
                })
              }
              className={`${chipBase} ${
                filters.practiceCluster === "PRANAYAMA" ? chipActive : chipIdle
              }`}
            >
              <span>Pranayama</span>
            </button>

            {/* 7. Bandha & Mudra */}
            <button
              type="button"
              data-testid="glo-chip-bandha-mudra"
              onClick={() =>
                onChange({
                  ...filters,
                  discipline: "ALL",
                  practiceCluster:
                    filters.practiceCluster === "BANDHA_MUDRA"
                      ? "ALL"
                      : "BANDHA_MUDRA",
                })
              }
              className={`${chipBase} ${
                filters.practiceCluster === "BANDHA_MUDRA" ? chipActive : chipIdle
              }`}
            >
              <span>Bandha &amp; Mudra</span>
            </button>

            {/* 8. Inversions */}
            <button
              type="button"
              data-testid="glo-chip-inversions"
              onClick={() =>
                onChange({
                  ...filters,
                  discipline: "ALL",
                  practiceCluster:
                    filters.practiceCluster === "INVERSIONS" ? "ALL" : "INVERSIONS",
                })
              }
              className={`${chipBase} ${
                filters.practiceCluster === "INVERSIONS" ? chipActive : chipIdle
              }`}
            >
              <span>Inversions</span>
            </button>
          </div>

          {/* Progressive Stage 1-6 Quick Filter Strip */}
          <div
            aria-label="Filter by 6-stage curriculum"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            {([1, 2, 3, 4, 5, 6] as const).map((stage) => {
              const active = filters.stageNumber === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  data-testid={`glo-chip-stage-${stage}`}
                  onClick={() =>
                    onChange({
                      ...filters,
                      stageNumber: active ? "ALL" : stage,
                    })
                  }
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                    active
                      ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                      : "border-stone-200/90 bg-white/80 text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-[#141922] dark:text-stone-300 dark:hover:border-stone-700"
                  }`}
                >
                  Stage {stage}
                </button>
              );
            })}
          </div>

          {/* Sleek Filters Popover */}
          {filtersOpen && (
            <div
              role="dialog"
              aria-label="Class filters"
              data-testid="glo-filters-popover"
              className="absolute top-20 left-1/2 z-30 w-full max-w-2xl -translate-x-1/2 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-2xl dark:border-stone-800 dark:bg-[#161B26]"
            >
              <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
                <span className="text-sm font-semibold text-stone-900 dark:text-white">
                  Refine classes &amp; psychic physiology
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...INITIAL_GLO_FILTER_STATE,
                        searchQuery: filters.searchQuery,
                      })
                    }
                    className="text-xs font-medium text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-white"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950 dark:hover:bg-stone-200"
                  >
                    Done
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {/* Level */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Level
                  </label>
                  <select
                    aria-label="Filter by Level"
                    value={filters.difficulty}
                    onChange={(e) =>
                      onChange({
                        ...filters,
                        difficulty: e.target.value as FitnessDifficulty | "ALL",
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
                  >
                    <option value="ALL">All levels</option>
                    {FITNESS_DIFFICULTIES.map((diff) => (
                      <option key={diff} value={diff}>
                        {formatGloLevel(diff)} ({diff.charAt(0) + diff.slice(1).toLowerCase()})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Style */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Style
                  </label>
                  <select
                    aria-label="Filter by Style"
                    value={filters.style}
                    onChange={(e) =>
                      onChange({
                        ...filters,
                        style: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
                  >
                    <option value="ALL">All styles</option>
                    {availableStyles.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Focus / Category */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Focus
                  </label>
                  <select
                    aria-label="Filter by Focus"
                    value={filters.category}
                    onChange={(e) =>
                      onChange({
                        ...filters,
                        category: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none dark:border-stone-700 dark:bg-[#0F131B] dark:text-stone-100"
                  >
                    <option value="ALL">All focus areas</option>
                    {availableCategories.map((cat) => (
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
                    onClick={() => onChange({ ...filters, chakra: "ALL" })}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      filters.chakra === "ALL"
                        ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                        : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                    }`}
                  >
                    Any
                  </button>
                  {CANONICAL_CHAKRA_KEYS.map((key) => {
                    const selected = filters.chakra === key;
                    const shortLabel =
                      CANONICAL_CHAKRA_CATALOG[key].labelEn.split("(")[0]?.trim() ?? key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...filters,
                            chakra: selected ? "ALL" : key,
                          })
                        }
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          selected
                            ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                            : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Muscle Selector */}
              <div className="mt-4 border-t border-stone-100 pt-3.5 dark:border-stone-800">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  Target Muscle
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChange({ ...filters, muscle: "ALL" })}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      filters.muscle === "ALL"
                        ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                        : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                    }`}
                  >
                    Any
                  </button>
                  {CANONICAL_MUSCLE_KEYS.map((key) => {
                    const selected = filters.muscle === key;
                    const shortLabel =
                      CANONICAL_MUSCLE_CATALOG[key].labelEn.split("&")[0]?.trim() ?? key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...filters,
                            muscle: selected ? "ALL" : key,
                          })
                        }
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          selected
                            ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                            : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300 dark:border-stone-800 dark:bg-[#0F131B] dark:text-stone-300"
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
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
    if (lesson.pathStageNumber) {
      return {
        text: `Stage ${lesson.pathStageNumber} • Step ${lesson.stepOrder}`,
        dotClass: null,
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
    lesson.pathStageNumber,
    lesson.stepOrder,
    preferNewBadge,
    status,
  ]);

  return (
    <article
      data-testid={`glo-class-card-${lesson.slug}`}
      onClick={() => onOpenLesson(lesson.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          if ((e.target as HTMLElement).closest("[data-card-menu]")) return;
          e.preventDefault();
          onOpenLesson(lesson.id);
        }
      }}
      role="button"
      tabIndex={0}
      className="group relative -m-3 flex cursor-pointer flex-col rounded-2xl p-3 text-left transition-all duration-200 hover:bg-white hover:shadow-xl focus-within:bg-white focus-within:shadow-xl focus-visible:outline-none dark:hover:bg-[#161B26] dark:hover:shadow-2xl dark:hover:ring-1 dark:hover:ring-stone-800 dark:focus-within:bg-[#161B26] dark:focus-within:ring-1 dark:focus-within:ring-stone-800"
    >
      {/* 16:9 Thumbnail Poster */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-stone-200/80 dark:bg-stone-800/80">
        <EditorialYoutubePoster
          youtubeVideoId={lesson.youtubeVideoId}
          discipline={lesson.discipline}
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
          <h3 className="truncate text-[15px] font-semibold leading-snug text-stone-900 dark:text-stone-100">
            {lesson.titleEn}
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
        alt={path.titleEn}
        className="scale-[1.12] transition-transform duration-700 ease-out group-hover:scale-[1.17]"
      />

      {/* Rich Editorial Scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 to-black/15" />

      {/* Top Badges */}
      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-stone-950 shadow-sm">
          Stage {path.stageNumber} • {path.estimatedWeeks} wks
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-white backdrop-blur-sm">
          <LevelBarsIcon difficulty={path.difficulty} className="h-2.5 w-2.5" />
          <span>{path.lessonCount} steps</span>
        </span>
      </div>

      {/* Bottom Program Info + Progress Bar */}
      <div className="absolute inset-x-4 bottom-4 text-white">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
          {path.discipline} • {path.style} • {formatGloLevel(path.difficulty)}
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
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-[#FAF8F5] shadow-2xl dark:bg-[#0F131B]"
      >
        {/* Cover Header */}
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-stone-900">
          <EditorialYoutubePoster
            coverImageUrl={path.coverImageUrl}
            youtubeVideoId={posterVideoId}
            discipline={path.discipline}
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
              <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-stone-950">
                Stage {path.stageNumber} • {path.estimatedWeeks} weeks
              </span>
              <span>•</span>
              <span>{path.style}</span>
              <span>•</span>
              <span>{formatGloLevel(path.difficulty)}</span>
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
                          {step.practiceGroup}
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
