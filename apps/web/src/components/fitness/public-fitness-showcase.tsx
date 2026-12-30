"use client";

import {
  formatFitnessHierarchyBreadcrumb,
  type FitnessLanguage,
  type FitnessLessonCard,
  type FitnessLessonDetail,
  type FitnessPathSummary,
  type FitnessPublicShowcaseResponse,
  type FitnessReaderSection,
} from "@repo/contracts";
import Link from "next/link";
import yogaStyles from "@/components/fitness/yoga.module.css";
import { YogaHub, yogaUrl } from "@/components/fitness/yoga-hub";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Badge } from "@/components/ui/primitives";
import { AnatomyVisualizer } from "./anatomy-visualizer";
import {
  clearActiveGloFilters,
  describeActiveHierarchyTitle,
  filterGloLessons,
  filterGloPaths,
  formatGloLevel,
  GloBrandMark,
  GloClassCard,
  type GloFilterState,
  GloProgramCard,
  GloProgramDrawer,
  GloSearchHero,
  hasActiveGloFilters,
  INITIAL_GLO_FILTER_STATE,
  LevelBarsIcon,
} from "./glo-studio-primitives";
import { KindleSpeechifyReader } from "./kindle-speechify-reader";
import { YoutubeStudioPlayer } from "./youtube-studio-player";

interface PublicFitnessShowcaseProps {
  showcase: FitnessPublicShowcaseResponse | null;
}

type PublicNavTab = "today" | "search" | "practice";

function buildPreviewSectionsFromCard(lesson: FitnessLessonCard): {
  en: FitnessReaderSection[];
  hi: FitnessReaderSection[];
} {
  return {
    en: [
      {
        heading: "1. Posture & Technique (Studio Preview)",
        body: `${lesson.subtitleEn} This ${lesson.durationMinutes}-minute ${lesson.practiceGroup} session guides you through Step ${lesson.stepOrder} with mindful breath coordination and joint-safe structural alignment.`,
        cues: [
          "Move with steady nasal breathing rather than momentum.",
          "Sign in to the Member Studio to unlock the complete 5-part classical study guide and log practice sessions.",
        ],
      },
    ],
    hi: [
      {
        heading: "1. आसन एवं अभ्यास विधि (स्टूडियो पूर्वावलोकन)",
        body: `${lesson.subtitleHi} यह ${lesson.durationMinutes} मिनट का अभ्यास शांत श्वसन समन्वय और सुरक्षित शारीरिक संरेखण के साथ चरण ${lesson.stepOrder} का मार्गदर्शन करता है।`,
        cues: [
          "झटके के बजाय शांत और संतुलित श्वास के साथ अभ्यास करें।",
          "संपूर्ण 5-अध्याय पठन और व्यक्तिगत अभ्यास प्रगति सहेजने के लिए स्टूडियो में साइन इन करें।",
        ],
      },
    ],
  };
}

export function PublicFitnessShowcase({ showcase }: PublicFitnessShowcaseProps) {
  const [activeTab, setActiveTab] = useState<PublicNavTab>("search");
  const [filters, setFilters] = useState<GloFilterState>(INITIAL_GLO_FILTER_STATE);
  const [drawerProgramId, setDrawerProgramId] = useState<string | null>(null);
  const [openedLessonId, setOpenedLessonId] = useState<string | null>(null);

  // Reader-only bilingual state (strictly inside KindleSpeechifyReader toolbar)
  const [readerLanguage, setReaderLanguage] = useState<FitnessLanguage>("en");
  const [theaterMode, setTheaterMode] = useState(false);

  const paths = useMemo(() => showcase?.paths ?? [], [showcase]);
  const sampleLessons = useMemo(() => showcase?.sampleLessons ?? [], [showcase]);

  // Deduplicate all global lessons across progression paths & sample lessons
  const allPublicLessons = useMemo((): FitnessLessonCard[] => {
    const map = new Map<string, FitnessLessonCard>();
    for (const path of paths) {
      for (const step of path.steps) {
        map.set(step.id, step);
      }
    }
    for (const sample of sampleLessons) {
      if (!map.has(sample.id)) {
        map.set(sample.id, sample);
      }
    }
    return Array.from(map.values());
  }, [paths, sampleLessons]);

  const lessonBySlug = useMemo(() => {
    const map = new Map<string, FitnessLessonCard>();
    for (const lesson of allPublicLessons) {
      map.set(lesson.slug, lesson);
    }
    return map;
  }, [allPublicLessons]);

  const sampleDetailMap = useMemo(() => {
    const map = new Map<string, FitnessLessonDetail>();
    for (const sample of sampleLessons) {
      map.set(sample.id, sample);
    }
    return map;
  }, [sampleLessons]);

  const router = useRouter();
  const params = useSearchParams();
  const yoga = params.get("discipline") === "YOGA";
  useEffect(() => {
    if (!yoga && params.get("tab") !== "search") return;
    const tab = params.get("tab");
    setActiveTab(tab === "today" || tab === "practice" ? tab : "search");
    setReaderLanguage("en");
    const card = lessonBySlug.get(params.get("lesson") ?? "");
    setOpenedLessonId(yoga && card?.discipline === "YOGA" ? card.id : null);
  }, [params, yoga, lessonBySlug]);

  const filteredLessons = useMemo(
    () => filterGloLessons(allPublicLessons, filters),
    [allPublicLessons, filters],
  );

  const filteredPaths = useMemo(
    () => filterGloPaths(paths, filters),
    [paths, filters],
  );

  const activeDrawerProgram: FitnessPathSummary | null = useMemo(() => {
    if (!drawerProgramId) return null;
    return paths.find((p) => p.id === drawerProgramId) ?? null;
  }, [drawerProgramId, paths]);

  const openedCard: FitnessLessonCard | null = useMemo(() => {
    if (!openedLessonId) return null;
    return allPublicLessons.find((l) => l.id === openedLessonId) ?? null;
  }, [allPublicLessons, openedLessonId]);

  const openedFullDetail: FitnessLessonDetail | null = useMemo(() => {
    if (!openedLessonId) return null;
    return sampleDetailMap.get(openedLessonId) ?? null;
  }, [openedLessonId, sampleDetailMap]);

  const openedPathSteps = useMemo(() => {
    if (!openedCard?.pathId) return [];
    return paths.find((p) => p.id === openedCard.pathId)?.steps ?? [];
  }, [openedCard, paths]);

  const resolvedCounterposeCard = useMemo(() => {
    if (!openedCard?.counterposeSlug) return null;
    return lessonBySlug.get(openedCard.counterposeSlug) ?? null;
  }, [lessonBySlug, openedCard]);

  const resolvedComplementaryCards = useMemo(() => {
    if (!openedCard) return [];
    return openedCard.complementarySlugs
      .map((slug) => lessonBySlug.get(slug))
      .filter((item): item is FitnessLessonCard => item !== undefined && item.id !== openedCard.id && (openedCard.discipline !== "YOGA" || item.discipline === "YOGA"));
  }, [lessonBySlug, openedCard]);

  const activeHeadings = useMemo(
    () => describeActiveHierarchyTitle(filters),
    [filters],
  );

  const practicePaths = yoga ? paths.filter((p) => p.discipline === "YOGA") : paths;
  const openLessonPreview = (lessonId: string) => {
    if (yoga) {
      const card = allPublicLessons.find((lesson) => lesson.id === lessonId);
      if (card?.discipline === "YOGA") router.push(yogaUrl(params.get("group")?.split("/"), card.slug));
      return;
    }
    setOpenedLessonId(lessonId);
    setReaderLanguage("en");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary ss-mesh-backdrop">
      <PublicNavbar />

      {/* ================================================================== */}
      {/* UNIFIED FITNESS MODULE SUB-HEADER BAR                              */}
      {/* ================================================================== */}
      <div className="border-b border-border-subtle/80 bg-secondary/75 backdrop-blur-md dark:border-emerald-400/15 dark:bg-[#061325]/85">
        <div className={yoga ? "mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6" : "mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6"}>
          <div className={yoga ? "flex flex-wrap items-center gap-3" : "flex h-full items-center gap-6 sm:gap-8"}>
            {yoga ? <Link className="font-display font-bold text-ink-primary" href="?tab=search">Fitness Studio</Link> : <GloBrandMark
              onClick={() => {
                setOpenedLessonId(null);
                setActiveTab("search");
              }}
            />}

            <nav aria-label="Public studio navigation" className="flex h-full items-center gap-4 sm:gap-6">
              {(
                [
                  { key: "today" as const, label: "Today" },
                  { key: "search" as const, label: "Search" },
                  { key: "practice" as const, label: "Practice" },
                ] as const
              ).map((tab) => {
                const isActive = !openedCard && activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    data-testid={`public-glo-nav-${tab.key}`}
                    onClick={() => {
                      if (yoga) router.push(yogaUrl(params.get("group")?.split("/")) + "&tab=" + tab.key);
                      setOpenedLessonId(null);
                      setActiveTab(tab.key);
                    }}
                    className={`relative inline-flex ${yoga ? "min-h-7" : ""} h-full items-center text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none ${
                      isActive
                        ? "text-emerald-700 after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-emerald-500 dark:text-emerald-300 dark:after:bg-emerald-400"
                        : "text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge tone="fitness" className="hidden md:inline-flex">
              Public Preview • Bilingual Reader
            </Badge>

            <Link
              href="/dashboard/fitness"
              className="rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 dark:from-emerald-400 dark:to-teal-400 dark:text-[#03131A]"
            >
              Open Member Studio
            </Link>
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* INTERACTIVE CLASS PREVIEW STUDIO WHEN A CARD IS CLICKED            */}
      {/* ================================================================== */}
      {openedCard ? (
        <main
          data-testid="public-interactive-lesson-studio"
          className={`mx-auto max-w-7xl space-y-7 px-6 py-7 ${openedCard.discipline === "YOGA" ? yogaStyles.lesson : ""}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200/80 pb-4 dark:border-stone-800/80">
            <button
              type="button"
              data-testid="public-back-to-search-btn"
              onClick={() => {
                if (yoga && openedCard) router.push(yogaUrl(params.get("group")?.split("/")));
                setOpenedLessonId(null);
                setActiveTab("search");
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 transition hover:text-stone-950 dark:text-stone-300 dark:hover:text-white"
            >
              <span aria-hidden="true">&larr;</span>
              <span>Back to Search</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {openedCard.supervisionLevel === "IN_PERSON_GURU_ONLY" && (
                <span className="rounded-full border border-amber-500/45 bg-amber-500/15 px-3 py-1 font-semibold text-amber-900 dark:border-amber-400/40 dark:text-amber-200">
                  Reference &amp; Theory Study Only — Guru Supervision Required
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 font-medium text-white dark:bg-stone-800">
                <LevelBarsIcon difficulty={openedCard.difficulty} className="h-3 w-3" />
                <span>{formatGloLevel(openedCard.difficulty)}</span>
                <span>•</span>
                <span>{openedCard.durationMinutes} mins</span>
              </span>
              <Link
                href="/login"
                className="rounded-full border border-stone-300 bg-white px-3.5 py-1 font-semibold text-stone-800 transition hover:border-stone-400 dark:border-stone-700 dark:bg-[#161B26] dark:text-stone-200"
              >
                Sign in to save progress
              </Link>
            </div>
          </div>

          <section className="space-y-4">
            <div className="max-w-3xl">
              <p
                data-testid="studio-hierarchy-breadcrumb"
                className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-600 dark:text-stone-300"
              >
                {formatFitnessHierarchyBreadcrumb(openedCard, "en")}
                <span className="font-normal text-stone-400 dark:text-stone-500">
                  {" "}
                  • {openedCard.practiceGroup} • Step {openedCard.stepOrder}
                </span>
              </p>
              <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl dark:text-white">
                {openedCard.titleEn}
              </h1>
              {openedCard.sanskritOrAltName && (
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  {openedCard.sanskritOrAltName}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                {openedCard.subtitleEn}
              </p>
            </div>

            {openedPathSteps.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="mr-1 text-xs font-medium text-stone-500 dark:text-stone-400">
                  Stage steps:
                </span>
                {openedPathSteps.map((step) => {
                  const isCurrent = step.id === openedCard.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        if (!isCurrent) {
                          openLessonPreview(step.id);
                        }
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isCurrent
                          ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-950"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-300"
                      }`}
                    >
                      {step.stepOrder}. {step.titleEn}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Safety & Contra-Indication Callout above YouTube Player */}
          {(openedCard.supervisionLevel !== "SELF_PRACTICE" ||
            openedCard.contraindicationsEn.length > 0) && (
            <section
              data-testid="public-lesson-safety-callout"
              className={`rounded-2xl border p-4 text-xs ${
                openedCard.supervisionLevel === "IN_PERSON_GURU_ONLY"
                  ? "border-amber-500/45 bg-amber-50/90 text-amber-950 dark:border-amber-400/40 dark:bg-amber-950/30 dark:text-amber-100"
                  : "border-stone-300/90 bg-white/95 text-stone-800 dark:border-stone-700 dark:bg-[#141923] dark:text-stone-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold uppercase tracking-wider">
                  {openedCard.supervisionLevel === "IN_PERSON_GURU_ONLY"
                    ? "Reference & Theory Study Only — Requires Qualified In-Person Guru Supervision"
                    : openedCard.supervisionLevel === "CAUTION_REQUIRED"
                      ? "Practice Precaution — Strict Adherence to Prerequisites & Contra-indications"
                      : "Contra-indications & Mindful Safety"}
                </span>
                {openedCard.requiresMasteryOfPrerequisite && openedCard.primaryPrerequisite && (
                  <span className="rounded-full border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] font-medium text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
                    Prerequisite: {openedCard.primaryPrerequisite.titleEn}
                  </span>
                )}
              </div>
              {openedCard.contraindicationsEn.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed opacity-95">
                  {openedCard.contraindicationsEn.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Split / Theater Studio Grid: YouTube Player + Kindle/Speechify Reader */}
          {(() => {
            const fallbackSections = openedCard.discipline === "YOGA"
              ? {
                  en: [{ heading: "Preview", body: openedCard.subtitleEn, cues: [] }],
                  hi: [{ heading: "पूर्वावलोकन", body: openedCard.subtitleHi, cues: [] }],
                }
              : buildPreviewSectionsFromCard(openedCard);
            const sectionsEn = openedFullDetail?.readerSectionsEn ?? fallbackSections.en;
            const sectionsHi = openedFullDetail?.readerSectionsHi ?? fallbackSections.hi;

            return (
              <div className={`grid gap-6 ${theaterMode ? "grid-cols-1" : "lg:grid-cols-12"}`}>
                <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
                  <YoutubeStudioPlayer
                    youtubeVideoId={openedCard.youtubeVideoId}
                    title={openedCard.titleEn}
                    sanskritOrAltName={openedCard.sanskritOrAltName}
                    discipline={openedCard.discipline}
                    yogaSubModule={openedCard.yogaSubModule}
                    difficulty={openedCard.difficulty}
                    style={openedCard.style}
                    durationMinutes={openedCard.durationMinutes}
                    isTheaterMode={theaterMode}
                    onToggleTheaterMode={() => setTheaterMode((v) => !v)}
                    language="en"
                  />
                </div>

                <div className={theaterMode ? "col-span-1" : "lg:col-span-6"}>
                  <KindleSpeechifyReader
                    sectionsEn={sectionsEn}
                    sectionsHi={sectionsHi}
                    language={readerLanguage}
                    onLanguageChange={setReaderLanguage}
                    audioUrlEn={openedFullDetail?.audioUrlEn}
                    audioUrlHi={openedFullDetail?.audioUrlHi}
                    lessonTitleEn={openedCard.titleEn}
                    lessonTitleHi={openedCard.titleHi}
                    compactPreview={!theaterMode}
                  />
                </div>
              </div>
            );
          })()}

          {/* Recommended Counterpose & Cross-Discipline Bridge Cards */}
          {(resolvedCounterposeCard || resolvedComplementaryCards.length > 0) && (
            <div className="grid gap-4 md:grid-cols-2">
              {resolvedCounterposeCard && (
                <button
                  type="button"
                  onClick={() => openLessonPreview(resolvedCounterposeCard.id)}
                  className="rounded-2xl border border-stone-200/90 bg-white p-5 text-left shadow-sm transition hover:border-stone-400 dark:border-stone-800 dark:bg-[#141923] dark:hover:border-stone-600"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    Recommended Counterpose
                  </span>
                  <h3 className="mt-1 text-sm font-semibold text-stone-900 dark:text-white">
                    {resolvedCounterposeCard.titleEn}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-stone-500 dark:text-stone-400">
                    {resolvedCounterposeCard.subtitleEn}
                  </p>
                </button>
              )}

              {resolvedComplementaryCards.length > 0 && (
                <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-[#141923]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    Cross-Discipline &amp; Complementary Bridges
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {resolvedComplementaryCards.map((bridge) => (
                      <button
                        key={bridge.id}
                        type="button"
                        onClick={() => openLessonPreview(bridge.id)}
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-left text-xs transition hover:border-stone-400 dark:border-stone-800 dark:bg-[#0F131B] dark:hover:border-stone-600"
                      >
                        <span className="font-semibold text-stone-900 dark:text-white">
                          [{formatFitnessHierarchyBreadcrumb(bridge, "en")}] {bridge.titleEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3-Mode Anatomy + Psychic Physiology Visualizer */}
          <AnatomyVisualizer
            primaryMuscles={openedCard.targetMusclesPrimary}
            secondaryMuscles={openedCard.targetMusclesSecondary}
            targetOrgans={openedCard.targetOrgans}
            targetChakras={openedCard.targetChakras}
            anatomyImageUrl={openedCard.anatomyImageUrl}
            language="en"
          />
        </main>
      ) : (
        <>
          {/* ---------------- VIEW: SEARCH (DEFAULT ACTIVE) ---------------- */}
          {activeTab === "search" && yoga && (
            <main id="main-content" className="px-4 sm:px-6">
              <YogaHub lessons={allPublicLessons} />
            </main>
          )}
          {activeTab === "search" && !yoga && (
            <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
              <GloSearchHero
                filters={filters}
                onChange={(next) => {
                  if (next.discipline === "YOGA") router.push(yogaUrl());
                  else setFilters(next);
                }}
                lessons={allPublicLessons}
                hierarchySummary={showcase?.hierarchySummary ?? null}
              />

              <main id="main-content" className="space-y-14 py-10">
                {/* 1. Hierarchical Guided Programs & Skill Trees Row */}
                {filteredPaths.length > 0 && (
                  <section aria-label={activeHeadings.programsHeading}>
                    <div className="mb-6 flex items-baseline justify-between gap-4">
                      <div>
                        <h1 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                          {activeHeadings.programsHeading}
                        </h1>
                        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                          {activeHeadings.programsSubheading}
                        </p>
                      </div>
                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        {filteredPaths.length}{" "}
                        {filteredPaths.length === 1 ? "program" : "programs"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                      {filteredPaths.map((path) => (
                        <GloProgramCard
                          key={path.id}
                          path={path}
                          onSelectProgram={(selected) => setDrawerProgramId(selected.id)}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* 2. Thumbnail-First 3-Column Class Grid */}
                <section aria-label="Studio classes">
                  <div className="mb-6 flex items-baseline justify-between gap-4">
                    <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                      {activeHeadings.classesHeading}
                    </h2>

                    <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                      <span>
                        {filteredLessons.length}{" "}
                        {filteredLessons.length === 1 ? "class" : "classes"}
                      </span>
                      {hasActiveGloFilters(filters) && (
                        <button
                          type="button"
                          onClick={() => setFilters(clearActiveGloFilters(filters))}
                          className="font-medium text-stone-900 underline underline-offset-4 dark:text-white"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredLessons.length > 0 ? (
                    <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                      {filteredLessons.map((lesson, idx) => (
                        <GloClassCard
                          key={lesson.id}
                          lesson={lesson}
                          preferNewBadge={!hasActiveGloFilters(filters) && idx < 3}
                          onOpenLesson={openLessonPreview}
                          onOpenProgram={(pathId) => setDrawerProgramId(pathId)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-12 text-center dark:border-stone-800 dark:bg-[#141923]">
                      <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
                        {allPublicLessons.length === 0
                          ? "Studio catalog is offline. Start the API service to browse live classes."
                          : "No classes matched your current search or filters."}
                      </p>
                      {hasActiveGloFilters(filters) && (
                        <button
                          type="button"
                          onClick={() => setFilters(clearActiveGloFilters(filters))}
                          className="mt-4 rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950"
                        >
                          Reset filters
                        </button>
                      )}
                    </div>
                  )}
                </section>
              </main>
            </div>
          )}

          {/* ---------------- VIEW: TODAY ---------------- */}
          {activeTab === "today" && (
            <main className="mx-auto max-w-7xl space-y-12 px-6 py-10">
              <section className="flex flex-col justify-between gap-6 border-b border-stone-200/80 pb-8 sm:flex-row sm:items-end dark:border-stone-800/80">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-stone-500 dark:text-stone-400">
                    Today
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl dark:text-white">
                    Welcome to Glo Studio
                  </h1>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {yoga ? "Explore guided Hatha Yoga practices." : "Hierarchical Yoga branches (Asana stages, Pranayama, Bandha, Mudra & Meditation) alongside the independent Calisthenics Skill Tree."}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Link
                    href="/login"
                    className="rounded-full border border-stone-300 bg-white px-5 py-2 text-xs font-semibold text-stone-800 transition hover:border-stone-400 dark:border-stone-700 dark:bg-[#161B26] dark:text-stone-200"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950"
                  >
                    Create free account
                  </Link>
                </div>
              </section>

              {allPublicLessons.length > 0 && (
                <section aria-label="Featured Stage 1 foundational classes">
                  <div className="mb-6 flex items-baseline justify-between">
                    <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                      Begin at Stage 1 Foundation
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("search")}
                      className="text-xs font-medium text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                    >
                      Explore full 6-stage curriculum &rarr;
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                    {allPublicLessons
                      .filter((l) => (!yoga || l.discipline === "YOGA") && (l.pathStageNumber === 1 || l.stepOrder === 1))
                      .slice(0, 3)
                      .map((lesson) => (
                        <GloClassCard
                          key={lesson.id}
                          lesson={lesson}
                          preferNewBadge
                          onOpenLesson={openLessonPreview}
                          onOpenProgram={(pathId) => setDrawerProgramId(pathId)}
                        />
                      ))}
                  </div>
                </section>
              )}
            </main>
          )}

          {/* ---------------- VIEW: PRACTICE ---------------- */}
          {activeTab === "practice" && (
            <main className="mx-auto max-w-7xl space-y-12 px-6 py-10">
              <section className="flex flex-col justify-between gap-4 border-b border-stone-200/80 pb-6 sm:flex-row sm:items-end dark:border-stone-800/80">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-stone-950 dark:text-white">
                    {yoga ? "Yoga programs" : "Yoga & Calisthenics Guided Programs"}
                  </h1>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {yoga ? "Explore guided Hatha Yoga practices." : "Explore Asana (Beginner, Intermediate & Advanced), Pranayama, Bandha, Mudra, Meditation, and the peer Calisthenics Skill Tree."}
                  </p>
                </div>
                <Link
                  href="/login"
                  className="rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-white dark:text-stone-950"
                >
                  Sign in to track practice
                </Link>
              </section>

              {practicePaths.length > 0 && (
                <section aria-label="All guided programs">
                  <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                    {practicePaths.map((path) => (
                      <GloProgramCard
                        key={path.id}
                        path={path}
                        onSelectProgram={(selected) => setDrawerProgramId(selected.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </main>
          )}
        </>
      )}

      {/* Step-by-Step Guided Program Drawer */}
      <GloProgramDrawer
        path={activeDrawerProgram}
        onClose={() => setDrawerProgramId(null)}
        onOpenLesson={openLessonPreview}
      />

      <PublicFooter apiOnline={showcase !== null} />
    </div>
  );
}
