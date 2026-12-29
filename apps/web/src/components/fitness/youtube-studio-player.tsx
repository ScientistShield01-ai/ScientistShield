"use client";

import {
  formatFitnessHierarchyBreadcrumb,
  type FitnessDifficulty,
  type FitnessDiscipline,
  type FitnessLanguage,
  type YogaSubModule,
} from "@repo/contracts";
import { useState } from "react";

interface YoutubeStudioPlayerProps {
  youtubeVideoId: string;
  title: string;
  sanskritOrAltName?: string | null;
  discipline: FitnessDiscipline;
  yogaSubModule?: YogaSubModule | null;
  difficulty?: FitnessDifficulty;
  style: string;
  durationMinutes: number;
  isTheaterMode: boolean;
  onToggleTheaterMode: () => void;
  language: FitnessLanguage;
}

const DISCIPLINE_BADGE_MAP: Record<
  FitnessDiscipline,
  { en: string; hi: string; classes: string }
> = {
  YOGA: {
    en: "Yoga Studio",
    hi: "योग साधना",
    classes:
      "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:border-amber-400/35 dark:text-amber-200",
  },
  CALISTHENICS: {
    en: "Calisthenics Skill Lab",
    hi: "कैलिस्थेनिक्स कौशल",
    classes:
      "border-teal-600/40 bg-teal-500/15 text-teal-800 dark:border-teal-400/35 dark:text-teal-200",
  },
};

export function YoutubeStudioPlayer({
  youtubeVideoId,
  title,
  sanskritOrAltName,
  discipline,
  yogaSubModule = null,
  difficulty = "BEGINNER",
  style,
  durationMinutes,
  isTheaterMode,
  onToggleTheaterMode,
  language,
}: YoutubeStudioPlayerProps) {
  const [autoplay, setAutoplay] = useState(false);

  const badge = DISCIPLINE_BADGE_MAP[discipline];
  const badgeLabel = formatFitnessHierarchyBreadcrumb(
    { discipline, yogaSubModule, difficulty },
    language,
  );
  const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
    youtubeVideoId,
  )}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3${autoplay ? "&autoplay=1" : ""}`;

  return (
    <section
      aria-label="Studio Video Player"
      className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm dark:border-stone-800/90 dark:bg-[#12161F]"
    >
      {/* Top Editorial Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 bg-stone-50/80 px-5 py-3 dark:border-stone-800/80 dark:bg-[#161B26]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold tracking-wide ${badge.classes}`}
          >
            {badgeLabel}
          </span>
          <span className="text-xs font-medium text-stone-700 dark:text-stone-300">{style}</span>
          <span className="text-stone-400 dark:text-stone-600">•</span>
          <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
            {durationMinutes} {language === "hi" ? "मिनट" : "min"}
          </span>
          {sanskritOrAltName && (
            <span className="hidden truncate text-xs text-amber-800/85 md:inline dark:text-amber-200/85">
              — {sanskritOrAltName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-medium text-stone-700 transition hover:border-stone-400 dark:border-stone-700/80 dark:bg-stone-950/80 dark:text-stone-300 dark:hover:border-stone-600">
            <input
              type="checkbox"
              checked={autoplay}
              onChange={(e) => setAutoplay(e.target.checked)}
              className="h-3 w-3 rounded border-stone-400 bg-white text-amber-500 focus:ring-0 dark:border-stone-600 dark:bg-stone-900 dark:text-amber-400"
            />
            {language === "hi" ? "ऑटो-प्ले" : "Autoplay"}
          </label>

          <button
            type="button"
            onClick={onToggleTheaterMode}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold text-stone-800 transition hover:border-amber-500/50 hover:text-amber-800 dark:border-stone-700/80 dark:bg-stone-950/80 dark:text-stone-200 dark:hover:border-amber-400/50 dark:hover:text-amber-200"
          >
            {isTheaterMode
              ? language === "hi"
                ? "स्प्लिट स्टूडियो व्यू"
                : "Split Reader View"
              : language === "hi"
                ? "थिएटर वाइड व्यू"
                : "Theater View"}
          </button>
        </div>
      </div>

      {/* Clean Distraction-Free 16:9 YouTube IFrame */}
      <div className="relative aspect-video w-full bg-black">
        <iframe
          key={`${youtubeVideoId}-${autoplay ? "auto" : "manual"}`}
          src={embedSrc}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
    </section>
  );
}
