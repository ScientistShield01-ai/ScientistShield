"use client";

import {
  CANONICAL_CHAKRA_CATALOG,
  CANONICAL_MUSCLE_CATALOG,
  CANONICAL_ORGAN_CATALOG,
  type CanonicalChakraKey,
  type CanonicalMuscleKey,
  type CanonicalOrganKey,
  type FitnessLanguage,
} from "@repo/contracts";
import { useEffect, useState } from "react";
import { useTheme } from "@/components/theme-provider";

type AnatomyLayerMode = "muscles" | "organs" | "chakras" | "custom";

interface AnatomyVisualizerProps {
  primaryMuscles: CanonicalMuscleKey[];
  secondaryMuscles: CanonicalMuscleKey[];
  targetOrgans: CanonicalOrganKey[];
  targetChakras?: CanonicalChakraKey[];
  anatomyImageUrl?: string | null;
  language: FitnessLanguage;
}

const SEVEN_CHAKRA_NODES: ReadonlyArray<{
  key: CanonicalChakraKey;
  cy: number;
  shortEn: string;
  shortHi: string;
  side: "left" | "right";
}> = [
  { key: "sahasrara", cy: 36, shortEn: "Sahasrara (Crown)", shortHi: "सहस्रार", side: "right" },
  { key: "ajna", cy: 56, shortEn: "Ajna (Brow)", shortHi: "आज्ञा", side: "left" },
  { key: "vishuddhi", cy: 84, shortEn: "Vishuddhi (Throat)", shortHi: "विशुद्धि", side: "right" },
  { key: "anahata", cy: 120, shortEn: "Anahata (Heart)", shortHi: "अनाहत", side: "left" },
  { key: "manipura", cy: 156, shortEn: "Manipura (Navel)", shortHi: "मणिपूर", side: "right" },
  { key: "swadhisthana", cy: 186, shortEn: "Swadhisthana (Sacral)", shortHi: "स्वाधिष्ठान", side: "left" },
  { key: "mooladhara", cy: 212, shortEn: "Mooladhara (Root)", shortHi: "मूलाधार", side: "right" },
];

export function AnatomyVisualizer({
  primaryMuscles,
  secondaryMuscles,
  targetOrgans,
  targetChakras = [],
  anatomyImageUrl,
  language,
}: AnatomyVisualizerProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [layerMode, setLayerMode] = useState<AnatomyLayerMode>("muscles");
  const [selectedMuscle, setSelectedMuscle] = useState<CanonicalMuscleKey | null>(
    primaryMuscles[0] ?? secondaryMuscles[0] ?? null,
  );
  const [selectedOrgan, setSelectedOrgan] = useState<CanonicalOrganKey | null>(
    targetOrgans[0] ?? null,
  );
  const [selectedChakra, setSelectedChakra] = useState<CanonicalChakraKey | null>(
    targetChakras[0] ?? "anahata",
  );

  useEffect(() => {
    setSelectedMuscle(primaryMuscles[0] ?? secondaryMuscles[0] ?? null);
    setSelectedOrgan(targetOrgans[0] ?? null);
    setSelectedChakra(targetChakras[0] ?? "anahata");
    setLayerMode("muscles");
  }, [primaryMuscles, secondaryMuscles, targetOrgans, targetChakras]);

  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles);
  const organSet = new Set(targetOrgans);
  const chakraSet = new Set(targetChakras);

  const neutralStroke = isDark ? "#334155" : "#94A3B8";
  const shellStroke = isDark ? "#475569" : "#94A3B8";

  function muscleFill(key: CanonicalMuscleKey): {
    fill: string;
    stroke: string;
    opacity: number;
    filter?: string;
  } {
    const isSelected = selectedMuscle === key;
    if (primarySet.has(key)) {
      return {
        fill: "url(#gradPrimaryMuscle)",
        stroke: isSelected ? (isDark ? "#FDE68A" : "#C2410C") : "#FB923C",
        opacity: isSelected ? 1 : 0.92,
        filter: "url(#anatomyGlow)",
      };
    }
    if (secondarySet.has(key)) {
      return {
        fill: "url(#gradSecondaryMuscle)",
        stroke: isSelected ? (isDark ? "#BAE6FD" : "#0369A1") : "#38BDF8",
        opacity: isSelected ? 0.95 : 0.85,
      };
    }
    return {
      fill: "url(#gradNeutralTissue)",
      stroke: neutralStroke,
      opacity: isDark ? 0.35 : 0.45,
    };
  }

  function organStyle(key: CanonicalOrganKey): {
    fill: string;
    stroke: string;
    opacity: number;
    filter?: string;
  } {
    const isSelected = selectedOrgan === key;
    if (organSet.has(key)) {
      return {
        fill: "url(#gradActiveOrgan)",
        stroke: isSelected ? (isDark ? "#FEF08A" : "#047857") : "#34D399",
        opacity: isSelected ? 1 : 0.92,
        filter: "url(#anatomyGlow)",
      };
    }
    return {
      fill: "url(#gradNeutralTissue)",
      stroke: neutralStroke,
      opacity: isDark ? 0.25 : 0.38,
    };
  }

  const activeMuscleMeta = selectedMuscle ? CANONICAL_MUSCLE_CATALOG[selectedMuscle] : null;
  const activeOrganMeta = selectedOrgan ? CANONICAL_ORGAN_CATALOG[selectedOrgan] : null;

  // Build ordered list of active chakras/nadis to display in detail cards
  const displayedChakraKeys: CanonicalChakraKey[] =
    targetChakras.length > 0
      ? selectedChakra && !chakraSet.has(selectedChakra)
        ? [selectedChakra, ...targetChakras]
        : targetChakras
      : selectedChakra
        ? [selectedChakra]
        : [];

  return (
    <section
      aria-label="3-Mode Anatomical Muscle, Organ, and Psychic Physiology Visualizer"
      data-testid="anatomy-visualizer"
      className="overflow-hidden rounded-3xl border border-stone-200/90 bg-gradient-to-b from-white via-stone-50/90 to-white p-6 text-stone-900 shadow-xl dark:border-stone-800 dark:from-stone-950 dark:via-[#0E1520] dark:to-stone-950 dark:text-stone-100 dark:shadow-2xl"
    >
      {/* Top 3-Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4 dark:border-stone-800/80">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700 dark:text-teal-300">
            {language === "hi"
              ? "शारीरिक संरचना एवं सूक्ष्म प्राण विज्ञान"
              : "Anatomy & Psychic Physiology Map"}
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-stone-900 dark:text-white">
            {layerMode === "muscles"
              ? language === "hi"
                ? "सक्रिय मांसपेशी समूह (Primary & Secondary)"
                : "Illuminated Muscle Activation"
              : layerMode === "organs"
                ? language === "hi"
                  ? "लक्षित आंतरिक अंग एवं अंतःस्रावी तंत्र"
                  : "Targeted Internal Organs & Systems"
                : layerMode === "chakras"
                  ? language === "hi"
                    ? "सप्त चक्र एवं इड़ा-पिंगला-सुषुम्ना नाड़ी अक्ष"
                    : "Chakras, Nadis & Neuro-Endocrine Plexuses"
                  : language === "hi"
                    ? "कस्टम शारीरिक चित्रण"
                    : "Custom Anatomical Illustration"}
          </h3>
        </div>

        <div className="inline-flex flex-wrap rounded-full border border-stone-300 bg-stone-100 p-1 text-xs font-semibold dark:border-stone-700/80 dark:bg-stone-900/90">
          <button
            type="button"
            data-testid="anatomy-tab-muscles"
            onClick={() => setLayerMode("muscles")}
            className={`rounded-full px-3.5 py-1 transition ${
              layerMode === "muscles"
                ? "bg-amber-400 text-stone-950 shadow"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
            }`}
          >
            {language === "hi" ? "मांसपेशियाँ" : "Muscles"} (
            {primaryMuscles.length + secondaryMuscles.length})
          </button>
          <button
            type="button"
            data-testid="anatomy-tab-organs"
            onClick={() => setLayerMode("organs")}
            className={`rounded-full px-3.5 py-1 transition ${
              layerMode === "organs"
                ? "bg-teal-400 text-stone-950 shadow"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
            }`}
          >
            {language === "hi" ? "अंग एवं तंत्र" : "Organs & Systems"} ({targetOrgans.length})
          </button>
          <button
            type="button"
            data-testid="anatomy-tab-chakras"
            onClick={() => setLayerMode("chakras")}
            className={`rounded-full px-3.5 py-1 transition ${
              layerMode === "chakras"
                ? "bg-violet-500 text-white shadow dark:bg-violet-400 dark:text-stone-950"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
            }`}
          >
            {language === "hi" ? "चक्र एवं नाड़ियाँ" : "Chakras & Nadis"} ({targetChakras.length})
          </button>
          {anatomyImageUrl && (
            <button
              type="button"
              onClick={() => setLayerMode("custom")}
              className={`rounded-full px-3.5 py-1 transition ${
                layerMode === "custom"
                  ? "bg-sky-400 text-stone-950 shadow"
                  : "text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
              }`}
            >
              {language === "hi" ? "3D प्लेट" : "Studio Plate"}
            </button>
          )}
        </div>
      </div>

      {/* Custom Illustration View if selected */}
      {layerMode === "custom" && anatomyImageUrl ? (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-900/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={anatomyImageUrl}
            alt="Custom 2D/3D Pose Anatomy"
            className="max-h-96 rounded-xl object-contain"
          />
        </div>
      ) : (
        <>
          {/* Color Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-stone-700 dark:text-stone-300">
            {layerMode === "muscles" ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_#fb923c] dark:bg-orange-400" />
                  {language === "hi" ? "प्राथमिक मांसपेशी" : "Primary Mover / Stabilizer"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-500 shadow-[0_0_8px_#38bdf8] dark:bg-sky-400" />
                  {language === "hi" ? "सहायक मांसपेशी" : "Secondary Synergist"}
                </span>
              </>
            ) : layerMode === "organs" ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#34d399] dark:bg-emerald-400" />
                {language === "hi"
                  ? "उद्दीप्त अंग, ग्रंथि एवं सुषुम्ना अक्ष"
                  : "Nourished Organ, Endocrine & Pranic Axis"}
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-500 shadow-[0_0_8px_#14b8a6]" />
                  {language === "hi" ? "सुषुम्ना (केंद्रीय अक्ष)" : "Sushumna Central Axis"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  {language === "hi" ? "इड़ा (चंद्र/वाम)" : "Ida (Lunar Left)"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  {language === "hi" ? "पिंगला (सूर्य/दक्षिण)" : "Pingala (Solar Right)"}
                </span>
              </>
            )}
          </div>

          {/* 3D-Shaded Layered SVG Body Map */}
          <div className="mt-5 rounded-2xl border border-stone-200 bg-[radial-gradient(ellipse_at_center,_rgba(20,184,166,0.1),_rgba(241,245,249,0.95))] p-4 dark:border-stone-800/80 dark:bg-[radial-gradient(ellipse_at_center,_rgba(76,29,149,0.15),_rgba(12,17,28,0.96))]">
            <svg
              viewBox="0 0 420 340"
              role="img"
              aria-label="Interactive Human Anatomy and Psychic Physiology Diagram"
              className="mx-auto h-auto w-full max-w-[460px] select-none"
            >
              <defs>
                <radialGradient id="gradBodyShell" cx="50%" cy="35%" r="65%">
                  <stop offset="0%" stopColor={isDark ? "#1E293B" : "#F8FAFC"} />
                  <stop offset="100%" stopColor={isDark ? "#0F172A" : "#E2E8F0"} />
                </radialGradient>
                <linearGradient id="gradPrimaryMuscle" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FDBA74" />
                  <stop offset="45%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#C2410C" />
                </linearGradient>
                <linearGradient id="gradSecondaryMuscle" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#7DD3FC" />
                  <stop offset="50%" stopColor="#0EA5E9" />
                  <stop offset="100%" stopColor="#0369A1" />
                </linearGradient>
                <radialGradient id="gradActiveOrgan" cx="45%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="#A7F3D0" />
                  <stop offset="50%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#047857" />
                </radialGradient>
                <linearGradient id="gradNeutralTissue" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={isDark ? "#334155" : "#CBD5E1"} />
                  <stop offset="100%" stopColor={isDark ? "#1E293B" : "#94A3B8"} />
                </linearGradient>
                <linearGradient id="gradSushumna" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#EF4444" />
                  <stop offset="35%" stopColor="#EAB308" />
                  <stop offset="65%" stopColor="#14B8A6" />
                  <stop offset="100%" stopColor="#A855F7" />
                </linearGradient>
                <filter id="anatomyGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {layerMode === "muscles" ? (
                <>
                  {/* ================= LEFT FIGURE: ANTERIOR (FRONT) ================= */}
                  <g transform="translate(15, 10)">
                    <text
                      x="95"
                      y="12"
                      textAnchor="middle"
                      fill={isDark ? "#94A3B8" : "#475569"}
                      fontSize="9"
                      fontWeight="700"
                      letterSpacing="1"
                    >
                      {language === "hi" ? "अग्र भाग (FRONT)" : "ANTERIOR (FRONT)"}
                    </text>

                    <circle
                      cx="95"
                      cy="36"
                      r="16"
                      fill="url(#gradBodyShell)"
                      stroke={shellStroke}
                      strokeWidth="1.2"
                    />
                    <rect x="89" y="51" width="12" height="12" rx="4" fill="url(#gradBodyShell)" />
                    <path
                      d="M65,64 Q95,58 125,64 L120,162 Q95,168 70,162 Z"
                      fill="url(#gradBodyShell)"
                      stroke={shellStroke}
                      strokeWidth="1.2"
                    />

                    {/* Shoulders */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("shoulders")}
                      {...muscleFill("shoulders")}
                    >
                      <ellipse cx="59" cy="74" rx="11" ry="13" strokeWidth="1.3" />
                      <ellipse cx="131" cy="74" rx="11" ry="13" strokeWidth="1.3" />
                    </g>

                    {/* Chest */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("chest")}
                      {...muscleFill("chest")}
                    >
                      <path d="M71,68 Q94,65 94,88 Q75,92 69,80 Z" strokeWidth="1.3" />
                      <path d="M119,68 Q96,65 96,88 Q115,92 121,80 Z" strokeWidth="1.3" />
                    </g>

                    {/* Arms */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("arms")}
                      {...muscleFill("arms")}
                    >
                      <rect x="46" y="88" width="13" height="34" rx="6" strokeWidth="1.2" />
                      <rect x="131" y="88" width="13" height="34" rx="6" strokeWidth="1.2" />
                    </g>

                    {/* Forearms & Wrists */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("forearms_wrists")}
                      {...muscleFill("forearms_wrists")}
                    >
                      <rect x="42" y="124" width="12" height="36" rx="5" strokeWidth="1.2" />
                      <rect x="136" y="124" width="12" height="36" rx="5" strokeWidth="1.2" />
                    </g>

                    {/* Core */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("core")}
                      {...muscleFill("core")}
                    >
                      <rect x="78" y="92" width="34" height="54" rx="9" strokeWidth="1.4" />
                      <line
                        x1="95"
                        y1="95"
                        x2="95"
                        y2="143"
                        stroke="#0F172A"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                      />
                      <line
                        x1="80"
                        y1="110"
                        x2="110"
                        y2="110"
                        stroke="#0F172A"
                        strokeOpacity="0.35"
                        strokeWidth="1"
                      />
                      <line
                        x1="80"
                        y1="126"
                        x2="110"
                        y2="126"
                        stroke="#0F172A"
                        strokeOpacity="0.35"
                        strokeWidth="1"
                      />
                    </g>

                    {/* Hip Flexors */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("hip_flexors")}
                      {...muscleFill("hip_flexors")}
                    >
                      <polygon points="73,148 93,148 89,174 71,168" strokeWidth="1.2" />
                      <polygon points="117,148 97,148 101,174 119,168" strokeWidth="1.2" />
                    </g>

                    {/* Quadriceps */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("quads")}
                      {...muscleFill("quads")}
                    >
                      <rect x="70" y="175" width="21" height="62" rx="9" strokeWidth="1.3" />
                      <rect x="99" y="175" width="21" height="62" rx="9" strokeWidth="1.3" />
                    </g>

                    {/* Calves */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("calves")}
                      {...muscleFill("calves")}
                    >
                      <rect x="72" y="242" width="16" height="58" rx="7" strokeWidth="1.2" />
                      <rect x="102" y="242" width="16" height="58" rx="7" strokeWidth="1.2" />
                    </g>
                  </g>

                  {/* ================= RIGHT FIGURE: POSTERIOR (BACK) ================= */}
                  <g transform="translate(215, 10)">
                    <text
                      x="95"
                      y="12"
                      textAnchor="middle"
                      fill={isDark ? "#94A3B8" : "#475569"}
                      fontSize="9"
                      fontWeight="700"
                      letterSpacing="1"
                    >
                      {language === "hi" ? "पश्च भाग (BACK)" : "POSTERIOR (BACK)"}
                    </text>

                    <circle
                      cx="95"
                      cy="36"
                      r="16"
                      fill="url(#gradBodyShell)"
                      stroke={shellStroke}
                      strokeWidth="1.2"
                    />
                    <path
                      d="M65,64 Q95,58 125,64 L120,162 Q95,168 70,162 Z"
                      fill="url(#gradBodyShell)"
                      stroke={shellStroke}
                      strokeWidth="1.2"
                    />

                    {/* Neck & Traps */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("neck_traps")}
                      {...muscleFill("neck_traps")}
                    >
                      <polygon points="95,48 73,66 95,86 117,66" strokeWidth="1.3" />
                    </g>

                    {/* Posterior Shoulders */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("shoulders")}
                      {...muscleFill("shoulders")}
                    >
                      <ellipse cx="59" cy="74" rx="11" ry="13" strokeWidth="1.3" />
                      <ellipse cx="131" cy="74" rx="11" ry="13" strokeWidth="1.3" />
                    </g>

                    {/* Upper Back */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("upper_back")}
                      {...muscleFill("upper_back")}
                    >
                      <path d="M69,75 L93,86 L92,120 L73,114 Z" strokeWidth="1.3" />
                      <path d="M121,75 L97,86 L98,120 L117,114 Z" strokeWidth="1.3" />
                    </g>

                    {/* Lower Back */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("lower_back")}
                      {...muscleFill("lower_back")}
                    >
                      <rect x="81" y="121" width="28" height="28" rx="6" strokeWidth="1.3" />
                    </g>

                    {/* Triceps */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("arms")}
                      {...muscleFill("arms")}
                    >
                      <rect x="46" y="88" width="13" height="34" rx="6" strokeWidth="1.2" />
                      <rect x="131" y="88" width="13" height="34" rx="6" strokeWidth="1.2" />
                    </g>

                    {/* Posterior Forearms */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("forearms_wrists")}
                      {...muscleFill("forearms_wrists")}
                    >
                      <rect x="42" y="124" width="12" height="36" rx="5" strokeWidth="1.2" />
                      <rect x="136" y="124" width="12" height="36" rx="5" strokeWidth="1.2" />
                    </g>

                    {/* Glutes */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("glutes")}
                      {...muscleFill("glutes")}
                    >
                      <ellipse cx="83" cy="162" rx="14" ry="15" strokeWidth="1.3" />
                      <ellipse cx="107" cy="162" rx="14" ry="15" strokeWidth="1.3" />
                    </g>

                    {/* Hamstrings */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("hamstrings")}
                      {...muscleFill("hamstrings")}
                    >
                      <rect x="70" y="179" width="21" height="58" rx="9" strokeWidth="1.3" />
                      <rect x="99" y="179" width="21" height="58" rx="9" strokeWidth="1.3" />
                    </g>

                    {/* Calves */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("calves")}
                      {...muscleFill("calves")}
                    >
                      <ellipse cx="80" cy="268" rx="9" ry="26" strokeWidth="1.3" />
                      <ellipse cx="110" cy="268" rx="9" ry="26" strokeWidth="1.3" />
                    </g>
                  </g>
                </>
              ) : layerMode === "organs" ? (
                /* ================= INTERNAL ORGANS & SUSHUMNA AXIS VIEW ================= */
                <g transform="translate(110, 8)">
                  <text
                    x="100"
                    y="12"
                    textAnchor="middle"
                    fill={isDark ? "#6EE7B7" : "#047857"}
                    fontSize="9.5"
                    fontWeight="700"
                    letterSpacing="1"
                  >
                    {language === "hi"
                      ? "आंतरिक अंग एवं अंतःस्रावी तंत्र"
                      : "INTERNAL ORGANS & ENDOCRINE SYSTEMS"}
                  </text>

                  <circle
                    cx="100"
                    cy="42"
                    r="21"
                    fill="url(#gradBodyShell)"
                    stroke={shellStroke}
                    strokeWidth="1.3"
                  />
                  <rect x="92" y="62" width="16" height="16" rx="5" fill="url(#gradBodyShell)" />
                  <path
                    d="M55,80 Q100,72 145,80 L138,215 Q100,224 62,215 Z"
                    fill="url(#gradBodyShell)"
                    stroke={shellStroke}
                    strokeWidth="1.3"
                  />
                  <rect
                    x="68"
                    y="216"
                    width="24"
                    height="92"
                    rx="11"
                    fill="url(#gradBodyShell)"
                    opacity="0.7"
                  />
                  <rect
                    x="108"
                    y="216"
                    width="24"
                    height="92"
                    rx="11"
                    fill="url(#gradBodyShell)"
                    opacity="0.7"
                  />

                  {/* Spinal Column & Sushumna Energy Axis */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedOrgan("spine_chakra")}
                    {...organStyle("spine_chakra")}
                  >
                    <rect x="96.5" y="62" width="7" height="148" rx="3.5" strokeWidth="1.2" />
                    <circle cx="100" cy="76" r="4" />
                    <circle cx="100" cy="118" r="4" />
                    <circle cx="100" cy="162" r="4" />
                    <circle cx="100" cy="202" r="4" />
                  </g>

                  {/* Brain & Nervous System */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedOrgan("brain_nervous")}
                    {...organStyle("brain_nervous")}
                  >
                    <ellipse cx="100" cy="40" rx="15" ry="12" strokeWidth="1.4" />
                  </g>

                  {/* Thyroid Gland */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedOrgan("thyroid")}
                    {...organStyle("thyroid")}
                  >
                    <path
                      d="M92,67 Q100,72 108,67 Q105,76 100,73 Q95,76 92,67 Z"
                      strokeWidth="1.3"
                    />
                  </g>

                  {/* Lungs & Respiratory System */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedOrgan("lungs_respiratory")}
                    {...organStyle("lungs_respiratory")}
                  >
                    <path d="M68,92 Q88,85 93,104 L92,134 Q70,136 66,118 Z" strokeWidth="1.3" />
                    <path d="M132,92 Q112,85 107,104 L108,134 Q130,136 134,118 Z" strokeWidth="1.3" />
                  </g>

                  {/* Heart & Circulation */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedOrgan("heart_circulation")}
                    {...organStyle("heart_circulation")}
                  >
                    <circle cx="105" cy="115" r="10.5" strokeWidth="1.5" />
                  </g>

                  {/* Adrenal & Endocrine */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedOrgan("adrenal_endocrine")}
                    {...organStyle("adrenal_endocrine")}
                  >
                    <ellipse cx="84" cy="152" rx="7" ry="5" strokeWidth="1.2" />
                    <ellipse cx="116" cy="152" rx="7" ry="5" strokeWidth="1.2" />
                  </g>

                  {/* Digestive Core */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setSelectedOrgan("digestive")}
                    {...organStyle("digestive")}
                  >
                    <rect x="75" y="160" width="50" height="40" rx="14" strokeWidth="1.4" />
                  </g>
                </g>
              ) : (
                /* ================= CHAKRAS & NADIS SUBTLE PHYSIOLOGY VIEW ================= */
                <g transform="translate(0, 8)" data-testid="anatomy-chakras-svg">
                  <text
                    x="210"
                    y="12"
                    textAnchor="middle"
                    fill={isDark ? "#C4B5FD" : "#5B21B6"}
                    fontSize="9.5"
                    fontWeight="700"
                    letterSpacing="1"
                  >
                    {language === "hi"
                      ? "सप्त चक्र एवं इड़ा • पिंगला • सुषुम्ना नाड़ी पथ"
                      : "SEVEN CHAKRAS & IDA • PINGALA • SUSHUMNA NADIS"}
                  </text>

                  {/* Meditative Seated Lotus Silhouette */}
                  <circle
                    cx="210"
                    cy="52"
                    r="21"
                    fill="url(#gradBodyShell)"
                    stroke={shellStroke}
                    strokeWidth="1.3"
                  />
                  <rect x="202" y="72" width="16" height="14" rx="5" fill="url(#gradBodyShell)" />
                  <path
                    d="M158,88 Q210,78 262,88 L252,208 Q210,218 168,208 Z"
                    fill="url(#gradBodyShell)"
                    stroke={shellStroke}
                    strokeWidth="1.3"
                  />
                  {/* Crossed Padmasana / Siddhasana Base */}
                  <path
                    d="M128,224 Q165,202 210,212 Q255,202 292,224 Q266,246 210,242 Q154,246 128,224 Z"
                    fill="url(#gradBodyShell)"
                    stroke={shellStroke}
                    strokeWidth="1.3"
                  />

                  {/* Ida Nadi (Lunar Left Helical Channel) */}
                  <path
                    d="M210,212 C178,198 178,170 210,156 C242,142 242,132 210,120 C178,106 178,96 210,84 C236,72 192,64 210,56"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={chakraSet.has("ida_nadi") || selectedChakra === "ida_nadi" ? "3" : "1.7"}
                    strokeDasharray={chakraSet.has("ida_nadi") ? undefined : "3 2"}
                    opacity={chakraSet.has("ida_nadi") || selectedChakra === "ida_nadi" ? 1 : 0.55}
                    filter={chakraSet.has("ida_nadi") ? "url(#anatomyGlow)" : undefined}
                    className="cursor-pointer"
                    onClick={() => setSelectedChakra("ida_nadi")}
                  />

                  {/* Pingala Nadi (Solar Right Helical Channel) */}
                  <path
                    d="M210,212 C242,198 242,170 210,156 C178,142 178,132 210,120 C242,106 242,96 210,84 C184,72 228,64 210,56"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth={
                      chakraSet.has("pingala_nadi") || selectedChakra === "pingala_nadi" ? "3" : "1.7"
                    }
                    strokeDasharray={chakraSet.has("pingala_nadi") ? undefined : "3 2"}
                    opacity={
                      chakraSet.has("pingala_nadi") || selectedChakra === "pingala_nadi" ? 1 : 0.55
                    }
                    filter={chakraSet.has("pingala_nadi") ? "url(#anatomyGlow)" : undefined}
                    className="cursor-pointer"
                    onClick={() => setSelectedChakra("pingala_nadi")}
                  />

                  {/* Sushumna Nadi (Central Spinal Channel) */}
                  <line
                    x1="210"
                    y1="214"
                    x2="210"
                    y2="36"
                    stroke={
                      chakraSet.has("sushumna_nadi") || selectedChakra === "sushumna_nadi"
                        ? "url(#gradSushumna)"
                        : isDark
                          ? "#64748B"
                          : "#94A3B8"
                    }
                    strokeWidth={
                      chakraSet.has("sushumna_nadi") || selectedChakra === "sushumna_nadi" ? "5.5" : "3"
                    }
                    strokeLinecap="round"
                    filter={
                      chakraSet.has("sushumna_nadi") || selectedChakra === "sushumna_nadi"
                        ? "url(#anatomyGlow)"
                        : undefined
                    }
                    className="cursor-pointer"
                    onClick={() => setSelectedChakra("sushumna_nadi")}
                  />

                  {/* Nadi Quick Pills in Lower SVG Canvas */}
                  {(
                    [
                      { key: "ida_nadi" as const, x: 96, labelEn: "Ida Nadi", labelHi: "इड़ा नाड़ी", color: "#38BDF8" },
                      { key: "sushumna_nadi" as const, x: 210, labelEn: "Sushumna", labelHi: "सुषुम्ना", color: "#14B8A6" },
                      { key: "pingala_nadi" as const, x: 324, labelEn: "Pingala Nadi", labelHi: "पिंगला नाड़ी", color: "#F59E0B" },
                    ] as const
                  ).map((nadi) => {
                    const active = chakraSet.has(nadi.key) || selectedChakra === nadi.key;
                    return (
                      <g
                        key={nadi.key}
                        className="cursor-pointer"
                        onClick={() => setSelectedChakra(nadi.key)}
                      >
                        <rect
                          x={nadi.x - 46}
                          y={274}
                          width={92}
                          height={24}
                          rx={12}
                          fill={active ? nadi.color : isDark ? "#1E293B" : "#FFFFFF"}
                          fillOpacity={active ? 0.22 : 0.85}
                          stroke={active ? nadi.color : shellStroke}
                          strokeWidth={active ? "1.6" : "1"}
                        />
                        <text
                          x={nadi.x}
                          y={289}
                          textAnchor="middle"
                          fill={active ? (isDark ? "#F8FAFC" : "#0F172A") : isDark ? "#94A3B8" : "#475569"}
                          fontSize="9.5"
                          fontWeight={active ? "700" : "600"}
                        >
                          {language === "hi" ? nadi.labelHi : nadi.labelEn}
                        </text>
                      </g>
                    );
                  })}

                  {/* 7 Chakra Nodes Along Sushumna */}
                  {SEVEN_CHAKRA_NODES.map((node) => {
                    const meta = CANONICAL_CHAKRA_CATALOG[node.key];
                    const isTargeted = chakraSet.has(node.key);
                    const isSelected = selectedChakra === node.key;
                    const labelX = node.side === "left" ? 135 : 285;
                    const anchor = node.side === "left" ? "end" : "start";

                    return (
                      <g
                        key={node.key}
                        className="cursor-pointer"
                        onClick={() => setSelectedChakra(node.key)}
                      >
                        {/* Connector tick */}
                        <line
                          x1={node.side === "left" ? 140 : 222}
                          y1={node.cy}
                          x2={node.side === "left" ? 198 : 280}
                          y2={node.cy}
                          stroke={isTargeted || isSelected ? meta.accentHex : shellStroke}
                          strokeWidth={isTargeted || isSelected ? "1.4" : "0.8"}
                          strokeOpacity={isTargeted || isSelected ? 0.85 : 0.4}
                        />

                        {/* Outer Halo Ring when active */}
                        {(isTargeted || isSelected) && (
                          <circle
                            cx="210"
                            cy={node.cy}
                            r={isSelected ? "13.5" : "11"}
                            fill={meta.accentHex}
                            fillOpacity={isDark ? 0.28 : 0.22}
                            stroke={meta.accentHex}
                            strokeWidth="1.2"
                            filter="url(#anatomyGlow)"
                          />
                        )}

                        {/* Inner Chakra Lotus Node */}
                        <circle
                          cx="210"
                          cy={node.cy}
                          r={isTargeted || isSelected ? "7.5" : "5.5"}
                          fill={isTargeted || isSelected ? meta.accentHex : isDark ? "#334155" : "#CBD5E1"}
                          stroke={isSelected ? (isDark ? "#FFFFFF" : "#0F172A") : meta.accentHex}
                          strokeWidth={isSelected ? "2" : "1.3"}
                        />

                        {/* Side Label */}
                        <text
                          x={labelX}
                          y={node.cy + 3}
                          textAnchor={anchor}
                          fill={
                            isTargeted || isSelected
                              ? isDark
                                ? "#F8FAFC"
                                : "#0F172A"
                              : isDark
                                ? "#94A3B8"
                                : "#64748B"
                          }
                          fontSize="9.5"
                          fontWeight={isTargeted || isSelected ? "700" : "500"}
                        >
                          {language === "hi" ? node.shortHi : node.shortEn}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}
            </svg>
          </div>

          {/* Interactive Bilingual Anatomy / Psychic Physiology Callout Cards */}
          {layerMode === "muscles" && activeMuscleMeta && (
            <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-50/70 p-4 dark:border-amber-500/25 dark:bg-stone-900/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  {language === "hi" ? activeMuscleMeta.labelHi : activeMuscleMeta.labelEn}
                </h4>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    primarySet.has(activeMuscleMeta.key)
                      ? "border-orange-500/40 bg-orange-500/15 text-orange-800 dark:border-orange-400/40 dark:text-orange-200"
                      : "border-sky-600/40 bg-sky-500/15 text-sky-800 dark:border-sky-400/40 dark:text-sky-200"
                  }`}
                >
                  {primarySet.has(activeMuscleMeta.key)
                    ? language === "hi"
                      ? "प्राथमिक सक्रियता"
                      : "Primary Muscle"
                    : language === "hi"
                      ? "सहायक स्थिरता"
                      : "Secondary Muscle"}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                {language === "hi" ? activeMuscleMeta.roleHi : activeMuscleMeta.roleEn}
              </p>
            </div>
          )}

          {layerMode === "organs" && activeOrganMeta && (
            <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-50/70 p-4 dark:border-emerald-500/25 dark:bg-stone-900/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  {language === "hi" ? activeOrganMeta.labelHi : activeOrganMeta.labelEn}
                </h4>
                <span className="rounded-full border border-emerald-600/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:border-emerald-400/40 dark:text-emerald-200">
                  {language === "hi" ? "आंतरिक लाभ" : "Systemic Benefit"}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                {language === "hi" ? activeOrganMeta.benefitHi : activeOrganMeta.benefitEn}
              </p>
            </div>
          )}

          {layerMode === "chakras" && (
            <div className="mt-4 space-y-3" data-testid="chakra-cards-list">
              {displayedChakraKeys.map((key) => {
                const meta = CANONICAL_CHAKRA_CATALOG[key];
                const isTargeted = chakraSet.has(key);
                const isSelected = selectedChakra === key;

                return (
                  <div
                    key={key}
                    onClick={() => setSelectedChakra(key)}
                    className={`cursor-pointer rounded-2xl border p-4 transition ${
                      isSelected
                        ? "border-violet-500/50 bg-violet-50/80 shadow-sm dark:border-violet-400/45 dark:bg-stone-900/95"
                        : "border-stone-200/90 bg-white/80 hover:border-stone-300 dark:border-stone-800 dark:bg-stone-900/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: meta.accentHex }}
                        />
                        <h4 className="text-sm font-bold text-stone-900 dark:text-white">
                          {meta.sanskritName}
                        </h4>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isTargeted
                            ? "border-violet-500/40 bg-violet-500/15 text-violet-900 dark:border-violet-400/40 dark:text-violet-200"
                            : "border-stone-300 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                        }`}
                      >
                        {isTargeted
                          ? language === "hi"
                            ? "सक्रिय प्राण केंद्र"
                            : "Active Lesson Focus"
                          : language === "hi"
                            ? "संदर्भ केंद्र"
                            : "Reference Node"}
                      </span>
                    </div>

                    <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                      <div className="rounded-xl border border-stone-200/80 bg-white/90 p-2.5 dark:border-stone-800 dark:bg-stone-950/70">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          {language === "hi" ? "स्थान (Location)" : "Location"}
                        </dt>
                        <dd className="mt-0.5 font-medium text-stone-800 dark:text-stone-200">
                          {language === "hi" ? meta.locationHi : meta.locationEn}
                        </dd>
                      </div>

                      <div className="rounded-xl border border-stone-200/80 bg-white/90 p-2.5 dark:border-stone-800 dark:bg-stone-950/70">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          {language === "hi" ? "अंतःस्रावी ग्रंथि" : "Endocrine Gland"}
                        </dt>
                        <dd className="mt-0.5 font-medium text-stone-800 dark:text-stone-200">
                          {language === "hi" ? meta.endocrineGlandHi : meta.endocrineGlandEn}
                        </dd>
                      </div>

                      <div className="rounded-xl border border-stone-200/80 bg-white/90 p-2.5 dark:border-stone-800 dark:bg-stone-950/70">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          {language === "hi" ? "तंत्रिका जाल" : "Nerve Plexus"}
                        </dt>
                        <dd className="mt-0.5 font-medium text-stone-800 dark:text-stone-200">
                          {language === "hi" ? meta.nervePlexusHi : meta.nervePlexusEn}
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-2.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                      {language === "hi" ? meta.benefitHi : meta.benefitEn}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Clickable Bilingual Selector Chips */}
          <div className="mt-4 flex flex-wrap gap-2">
            {layerMode === "muscles"
              ? [...primaryMuscles, ...secondaryMuscles].map((key) => {
                  const meta = CANONICAL_MUSCLE_CATALOG[key];
                  const isPrimary = primarySet.has(key);
                  const isSelected = selectedMuscle === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedMuscle(key)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isSelected
                          ? isPrimary
                            ? "border-orange-500 bg-orange-500/20 text-orange-900 dark:border-orange-400 dark:bg-orange-500/25 dark:text-orange-100"
                            : "border-sky-500 bg-sky-500/20 text-sky-900 dark:border-sky-400 dark:bg-sky-500/25 dark:text-sky-100"
                          : "border-stone-300 bg-white text-stone-700 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900/70 dark:text-stone-300 dark:hover:border-stone-600"
                      }`}
                    >
                      {isPrimary ? "● " : "○ "}
                      {language === "hi" ? meta.labelHi : meta.labelEn}
                    </button>
                  );
                })
              : layerMode === "organs"
                ? targetOrgans.map((key) => {
                    const meta = CANONICAL_ORGAN_CATALOG[key];
                    const isSelected = selectedOrgan === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedOrgan(key)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          isSelected
                            ? "border-emerald-500 bg-emerald-500/20 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-100"
                            : "border-stone-300 bg-white text-stone-700 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900/70 dark:text-stone-300 dark:hover:border-stone-600"
                        }`}
                      >
                        ✦ {language === "hi" ? meta.labelHi : meta.labelEn}
                      </button>
                    );
                  })
                : targetChakras.map((key) => {
                    const meta = CANONICAL_CHAKRA_CATALOG[key];
                    const isSelected = selectedChakra === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedChakra(key)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          isSelected
                            ? "border-violet-500 bg-violet-500/20 text-violet-950 dark:border-violet-400 dark:bg-violet-500/25 dark:text-violet-100"
                            : "border-stone-300 bg-white text-stone-700 hover:border-stone-400 dark:border-stone-800 dark:bg-stone-900/70 dark:text-stone-300 dark:hover:border-stone-600"
                        }`}
                      >
                        ☸ {language === "hi" ? meta.labelHi : meta.labelEn}
                      </button>
                    );
                  })}
          </div>
        </>
      )}
    </section>
  );
}
