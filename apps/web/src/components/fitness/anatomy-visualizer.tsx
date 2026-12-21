"use client";

import {
  CANONICAL_MUSCLE_CATALOG,
  CANONICAL_ORGAN_CATALOG,
  type CanonicalMuscleKey,
  type CanonicalOrganKey,
  type FitnessLanguage,
} from "@repo/contracts";
import { useEffect, useState } from "react";
import { useTheme } from "@/components/theme-provider";

type AnatomyLayerMode = "muscles" | "organs" | "custom";

interface AnatomyVisualizerProps {
  primaryMuscles: CanonicalMuscleKey[];
  secondaryMuscles: CanonicalMuscleKey[];
  targetOrgans: CanonicalOrganKey[];
  anatomyImageUrl?: string | null;
  language: FitnessLanguage;
}

export function AnatomyVisualizer({
  primaryMuscles,
  secondaryMuscles,
  targetOrgans,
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

  useEffect(() => {
    setSelectedMuscle(primaryMuscles[0] ?? secondaryMuscles[0] ?? null);
    setSelectedOrgan(targetOrgans[0] ?? null);
    setLayerMode("muscles");
  }, [primaryMuscles, secondaryMuscles, targetOrgans]);

  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles);
  const organSet = new Set(targetOrgans);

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

  return (
    <section
      aria-label="2D/3D Anatomical Muscle and Organ Visualizer"
      data-testid="anatomy-visualizer"
      className="overflow-hidden rounded-3xl border border-stone-200/90 bg-gradient-to-b from-white via-stone-50/90 to-white p-6 text-stone-900 shadow-xl dark:border-stone-800 dark:from-stone-950 dark:via-[#0E1520] dark:to-stone-950 dark:text-stone-100 dark:shadow-2xl"
    >
      {/* Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4 dark:border-stone-800/80">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700 dark:text-teal-300">
            {language === "hi"
              ? "2D / 3D शारीरिक संरचना एवं अंग मानचित्र"
              : "2D / 3D Anatomical Muscle & Organ Map"}
          </span>
          <h3 className="mt-0.5 text-lg font-bold text-stone-900 dark:text-white">
            {layerMode === "muscles"
              ? language === "hi"
                ? "सक्रिय मांसपेशी समूह (Primary & Secondary)"
                : "Illuminated Muscle Activation"
              : layerMode === "organs"
                ? language === "hi"
                  ? "लक्षित आंतरिक अंग एवं प्राण तंत्र"
                  : "Targeted Internal Organs & Systems"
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
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#34d399] dark:bg-emerald-400" />
                {language === "hi"
                  ? "उद्दीप्त अंग, ग्रंथि एवं सुषुम्ना अक्ष"
                  : "Nourished Organ, Endocrine & Pranic Axis"}
              </span>
            )}
          </div>

          {/* 3D-Shaded Layered SVG Body Map (Anterior + Posterior / Internal Axis) */}
          <div className="mt-5 rounded-2xl border border-stone-200 bg-[radial-gradient(ellipse_at_center,_rgba(20,184,166,0.1),_rgba(241,245,249,0.95))] p-4 dark:border-stone-800/80 dark:bg-[radial-gradient(ellipse_at_center,_rgba(20,83,45,0.12),_rgba(12,17,28,0.95))]">
            <svg
              viewBox="0 0 420 340"
              role="img"
              aria-label="Interactive Human Anatomy Diagram"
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
                <filter id="anatomyGlow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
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

                    {/* Base 3D Silhouette */}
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

                    {/* Shoulders (Anterior Deltoids) */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("shoulders")}
                      {...muscleFill("shoulders")}
                    >
                      <ellipse cx="59" cy="74" rx="11" ry="13" strokeWidth="1.3" />
                      <ellipse cx="131" cy="74" rx="11" ry="13" strokeWidth="1.3" />
                    </g>

                    {/* Chest (Pectorals) */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("chest")}
                      {...muscleFill("chest")}
                    >
                      <path d="M71,68 Q94,65 94,88 Q75,92 69,80 Z" strokeWidth="1.3" />
                      <path d="M119,68 Q96,65 96,88 Q115,92 121,80 Z" strokeWidth="1.3" />
                    </g>

                    {/* Arms (Biceps) */}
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

                    {/* Core (Abdominals & Obliques) */}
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

                    {/* Hip Flexors (Iliopsoas) */}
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

                    {/* Anterior Shins / Calves */}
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

                    {/* Upper Back (Lats & Rhomboids) */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedMuscle("upper_back")}
                      {...muscleFill("upper_back")}
                    >
                      <path d="M69,75 L93,86 L92,120 L73,114 Z" strokeWidth="1.3" />
                      <path d="M121,75 L97,86 L98,120 L117,114 Z" strokeWidth="1.3" />
                    </g>

                    {/* Lower Back (Erector Spinae) */}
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

                    {/* Calves (Gastrocnemius) */}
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
              ) : (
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
                      ? "आंतरिक अंग एवं सुषुम्ना अक्ष"
                      : "INTERNAL ORGANS & PRANIC AXIS"}
                  </text>

                  {/* Translucent 3D Upper/Full Body Outline */}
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
              )}
            </svg>
          </div>

          {/* Interactive Bilingual Anatomy Callout Card */}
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
              : targetOrgans.map((key) => {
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
                })}
          </div>
        </>
      )}
    </section>
  );
}
