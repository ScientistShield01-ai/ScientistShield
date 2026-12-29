"use client";

import type { SaasModuleKey } from "@repo/contracts";
import Link from "next/link";

/**
 * ============================================================================
 * SCIENTIST SHIELD — BRAND EMBLEM & FUTURISTIC HOLOGRAPHIC ILLUSTRATIONS
 * ============================================================================
 * Resolution-independent, zero-CLS, GPU-friendly vector & layered illustrations
 * closely faithful to the approved Landing Page and Main Dashboard visual references.
 */

export function ScientistShieldLogo({
  subtitle = "Learn · Build · Evolve",
  compact = false,
  href = "/",
}: {
  subtitle?: string | null;
  compact?: boolean;
  href?: string | null;
}) {
  const inner = (
    <span className="group inline-flex items-center gap-3 select-none">
      <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-600/15 via-cyan-500/10 to-indigo-600/15 shadow-sm transition-transform duration-200 group-hover:scale-[1.03] dark:border-cyan-400/35 dark:from-cyan-400/20 dark:via-blue-500/15 dark:to-[#071426] dark:shadow-[0_0_22px_rgba(0,217,255,0.28)]">
        <svg
          aria-hidden="true"
          viewBox="0 0 40 40"
          fill="none"
          className="h-7 w-7 text-blue-600 dark:text-cyan-300"
        >
          <defs>
            <linearGradient id="ssLogoGrad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00E5FF" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          {/* Outer Shield Crest */}
          <path
            d="M20 4.5L32.5 9.2V19.4C32.5 27.6 27.1 33.4 20 36.2C12.9 33.4 7.5 27.6 7.5 19.4V9.2L20 4.5Z"
            stroke="url(#ssLogoGrad)"
            strokeWidth="2.1"
            fill="rgba(0, 217, 255, 0.08)"
          />
          {/* Atomic Orbit Ellipses */}
          <ellipse
            cx="20"
            cy="19.5"
            rx="8.2"
            ry="3.6"
            transform="rotate(-28 20 19.5)"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeOpacity="0.82"
          />
          <ellipse
            cx="20"
            cy="19.5"
            rx="8.2"
            ry="3.6"
            transform="rotate(28 20 19.5)"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeOpacity="0.82"
          />
          {/* Central Core Node */}
          <circle cx="20" cy="19.5" r="2.3" fill="url(#ssLogoGrad)" />
        </svg>
      </span>

      {!compact && (
        <span className="flex flex-col text-left leading-tight">
          <span className="font-display text-[17px] font-bold tracking-tight text-ink-primary">
            Scientist Shield
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[11px] font-medium tracking-wide text-ink-muted">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {inner}
      </Link>
    );
  }

  return inner;
}

/**
 * Centerpiece Landing Page Hero Illustration:
 * Glowing "S" Shield hovering above concentric holographic projection rings,
 * orbited by 4 floating glassmorphic domain badges (Meditation, Code </>, AI Chip, Robotic Arm).
 */
export function HeroHolographicShield() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex aspect-[16/12] w-full max-w-[540px] select-none items-center justify-center"
    >
      {/* Ambient Radial Halo */}
      <div className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-tr from-blue-600/20 via-cyan-400/20 to-violet-500/15 blur-3xl dark:from-blue-600/30 dark:via-cyan-400/28 dark:to-indigo-500/25" />

      <svg
        viewBox="0 0 540 410"
        fill="none"
        className="relative z-10 h-full w-full drop-shadow-[0_18px_40px_rgba(0,217,255,0.22)]"
      >
        <defs>
          <radialGradient id="heroSphereGlow" cx="50%" cy="46%" r="48%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#2563EB" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#030B18" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="shieldBorderGrad" x1="185" y1="80" x2="355" y2="305" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="35%" stopColor="#00E5FF" />
            <stop offset="75%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id="shieldBodyGrad" x1="270" y1="85" x2="270" y2="310" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B2948" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#051326" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="letterSGrad" x1="240" y1="140" x2="305" y2="255" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F9FF" />
            <stop offset="45%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <filter id="cyanNeonGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Translucent Planetary Halo Dome */}
        <circle cx="270" cy="188" r="148" fill="url(#heroSphereGlow)" />
        <path
          d="M142 152 A134 134 0 0 1 398 152"
          stroke="#38BDF8"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />

        {/* Orbital Trajectory Rings */}
        <ellipse
          cx="270"
          cy="226"
          rx="192"
          ry="44"
          stroke="#38BDF8"
          strokeOpacity="0.24"
          strokeWidth="1.3"
          strokeDasharray="5 6"
        />
        <ellipse
          cx="270"
          cy="205"
          rx="165"
          ry="64"
          transform="rotate(-11 270 205)"
          stroke="#60A5FA"
          strokeOpacity="0.2"
          strokeWidth="1.2"
        />

        {/* Base Holographic Pedestal Rings */}
        <ellipse cx="270" cy="346" rx="116" ry="20" fill="#00D9FF" fillOpacity="0.08" />
        <ellipse
          cx="270"
          cy="346"
          rx="96"
          ry="15"
          stroke="#00E5FF"
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />
        <ellipse
          cx="270"
          cy="346"
          rx="62"
          ry="9.5"
          stroke="#7DD3FC"
          strokeOpacity="0.8"
          strokeWidth="1.8"
        />
        <ellipse cx="270" cy="346" rx="26" ry="4.5" fill="#00E5FF" fillOpacity="0.85" />
        {/* Vertical Energy Beam */}
        <path
          d="M254 305 L270 346 L286 305 Z"
          fill="#00E5FF"
          fillOpacity="0.24"
        />
        <line
          x1="270"
          y1="304"
          x2="270"
          y2="346"
          stroke="#7DD3FC"
          strokeWidth="2.5"
          filter="url(#cyanNeonGlow)"
        />

        {/* Central Futuristic Shield */}
        <g filter="url(#cyanNeonGlow)">
          <path
            d="M270 84 L354 114 V196 C354 252 318 290 270 310 C222 290 186 252 186 196 V114 L270 84 Z"
            fill="url(#shieldBodyGrad)"
            stroke="url(#shieldBorderGrad)"
            strokeWidth="4"
          />
          <path
            d="M270 98 L340 123 V194 C340 242 309 275 270 293 C231 275 200 242 200 194 V123 L270 98 Z"
            stroke="#38BDF8"
            strokeOpacity="0.38"
            strokeWidth="1.5"
          />
          {/* Stylized Futuristic "S" Emblem */}
          <path
            d="M296 156 C296 141 283 134 268 134 C249 134 237 144 237 159 C237 173 248 180 269 185 C288 190 298 197 298 213 C298 231 283 242 264 242 C245 242 233 233 232 217"
            stroke="url(#letterSGrad)"
            strokeWidth="14"
            strokeLinecap="round"
          />
        </g>

        {/* Orbital Node 1 (Top-Left): Fitness / Meditation */}
        <g transform="translate(82, 86)">
          <circle
            cx="44"
            cy="44"
            r="42"
            fill="#0A1E36"
            fillOpacity="0.88"
            stroke="#2DD4BF"
            strokeOpacity="0.65"
            strokeWidth="1.8"
          />
          <circle cx="44" cy="25" r="5.5" fill="#2DD4BF" />
          <path
            d="M44 33 C36 33 31 39 29 47 L38 49 L44 39 L50 49 L59 47 C57 39 52 33 44 33 Z"
            fill="#2DD4BF"
          />
          <path
            d="M24 56 C30 51 58 51 64 56 C59 61 29 61 24 56 Z"
            fill="#14B8A6"
          />
        </g>

        {/* Orbital Node 2 (Top-Right): Programming </> */}
        <g transform="translate(374, 84)">
          <circle
            cx="44"
            cy="44"
            r="42"
            fill="#111936"
            fillOpacity="0.88"
            stroke="#A855F7"
            strokeOpacity="0.7"
            strokeWidth="1.8"
          />
          <path
            d="M33 34 L23 44 L33 54 M55 34 L65 44 L55 54 M48 30 L40 58"
            stroke="#C084FC"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Orbital Node 3 (Bottom-Left): AI Microchip */}
        <g transform="translate(68, 206)">
          <circle
            cx="44"
            cy="44"
            r="42"
            fill="#081E36"
            fillOpacity="0.9"
            stroke="#00E5FF"
            strokeOpacity="0.7"
            strokeWidth="1.8"
          />
          <rect
            x="28"
            y="28"
            width="32"
            height="32"
            rx="6"
            stroke="#22D3EE"
            strokeWidth="2.4"
            fill="#062846"
          />
          {/* Chip Pins */}
          <path
            d="M35 22V28M44 22V28M53 22V28M35 60V66M44 60V66M53 60V66M22 35H28M22 44H28M22 53H28M60 35H66M60 44H66M60 53H66"
            stroke="#22D3EE"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <text
            x="44"
            y="48"
            textAnchor="middle"
            fill="#67E8F9"
            fontSize="12"
            fontWeight="700"
            fontFamily="monospace"
          >
            AI
          </text>
        </g>

        {/* Orbital Node 4 (Bottom-Right): Robotics Arm */}
        <g transform="translate(384, 206)">
          <circle
            cx="44"
            cy="44"
            r="42"
            fill="#0A1E36"
            fillOpacity="0.9"
            stroke="#38BDF8"
            strokeOpacity="0.65"
            strokeWidth="1.8"
          />
          <rect x="27" y="58" width="24" height="5" rx="2.5" fill="#38BDF8" />
          <path
            d="M36 58 L32 41 L49 30 L58 36"
            stroke="#38BDF8"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="41" r="4" fill="#F59E0B" />
          <circle cx="49" cy="30" r="3.6" fill="#00E5FF" />
          <path
            d="M58 32 L64 35 M57 40 L63 39"
            stroke="#7DD3FC"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Rich Module Visual Artwork for the 4 Core SaaS Modules:
 * - `fitness`: Generated mountain yoga artwork + fallback vector silhouette
 * - `programming`: Sleek dark laptop with glowing syntax code & violet rim glow
 * - `ai`: Luminous cyan holographic neural brain network
 * - `robotics`: Precision articulated amber-orange robotic arm
 */
export function ModuleArtwork({
  moduleKey,
  compact = false,
  className = "",
}: {
  moduleKey: SaasModuleKey;
  compact?: boolean;
  className?: string;
}) {
  if (moduleKey === "fitness") {
    return (
      <div
        aria-hidden="true"
        className={`relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0B2629] via-[#13383B] to-[#071426] ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/modules/fitness-card.jpg"
          alt=""
          loading="lazy"
          className={`h-full w-full object-cover ${compact ? "object-center" : "object-center"} opacity-90 transition-transform duration-500 group-hover:scale-105`}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D2035] via-transparent to-transparent opacity-70 dark:opacity-85" />
      </div>
    );
  }

  if (moduleKey === "programming") {
    return (
      <div
        aria-hidden="true"
        className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#171136] via-[#211548] to-[#091224] ${className}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_68%_40%,rgba(168,85,247,0.34),transparent_65%)]" />
        <svg viewBox="0 0 260 130" fill="none" className="relative z-10 h-full w-full p-2">
          {/* Sleek Angled Developer Laptop */}
          <rect
            x="66"
            y="18"
            width="132"
            height="80"
            rx="7"
            fill="#0A0F24"
            stroke="#A855F7"
            strokeOpacity="0.65"
            strokeWidth="2"
          />
          <rect x="73" y="25" width="118" height="66" rx="4" fill="#060B19" />
          {/* Glowing Code Lines inside Screen */}
          <rect x="81" y="33" width="34" height="4" rx="2" fill="#C084FC" />
          <rect x="119" y="33" width="22" height="4" rx="2" fill="#38BDF8" />
          <rect x="89" y="43" width="52" height="3.5" rx="1.75" fill="#34D399" fillOpacity="0.9" />
          <rect x="145" y="43" width="28" height="3.5" rx="1.75" fill="#F472B6" fillOpacity="0.85" />
          <rect x="89" y="52" width="38" height="3.5" rx="1.75" fill="#60A5FA" />
          <rect x="131" y="52" width="44" height="3.5" rx="1.75" fill="#A78BFA" />
          <rect x="97" y="61" width="60" height="3.5" rx="1.75" fill="#22D3EE" fillOpacity="0.85" />
          <rect x="89" y="70" width="28" height="3.5" rx="1.75" fill="#C084FC" />
          <rect x="81" y="79" width="18" height="3.5" rx="1.75" fill="#38BDF8" />
          {/* Laptop Base Deck */}
          <path
            d="M46 99 H218 L206 109 H58 L46 99 Z"
            fill="#1E1B4B"
            stroke="#8B5CF6"
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
          <rect x="118" y="100" width="28" height="2.5" rx="1.25" fill="#C084FC" />
        </svg>
      </div>
    );
  }

  if (moduleKey === "ai") {
    return (
      <div
        aria-hidden="true"
        className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#06203B] via-[#0A2D52] to-[#061326] ${className}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_65%_45%,rgba(0,217,255,0.34),transparent_65%)]" />
        <svg viewBox="0 0 260 130" fill="none" className="relative z-10 h-full w-full p-2">
          {/* Holographic Neural Brain Contour + Synaptic Mesh */}
          <ellipse cx="145" cy="108" rx="54" ry="8" fill="#00E5FF" fillOpacity="0.16" />
          <path
            d="M112 86 C94 85 84 73 87 58 C84 44 95 31 111 31 C118 20 137 17 150 24 C166 19 184 27 188 42 C201 48 204 66 193 77 C189 88 174 93 159 89 C152 96 138 97 131 89 Z"
            fill="#00D9FF"
            fillOpacity="0.14"
            stroke="#00E5FF"
            strokeWidth="2.2"
          />
          {/* Inner Gyri & Neural Connections */}
          <path
            d="M104 56 C116 48 128 54 140 45 C152 36 168 42 178 52 M108 71 C124 65 138 73 155 66 C167 61 177 67 184 72 M125 32 C131 44 127 59 135 76 M156 28 C151 43 160 56 154 78"
            stroke="#7DD3FC"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Glowing Neural Nodes */}
          {[
            [106, 55],
            [125, 36],
            [144, 46],
            [162, 35],
            [179, 53],
            [115, 72],
            [139, 68],
            [164, 67],
            [150, 84],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="3.2" fill="#E0F9FF" stroke="#00E5FF" strokeWidth="1.5" />
          ))}
        </svg>
      </div>
    );
  }

  // Robotics articulated arm
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#291A08] via-[#1F160C] to-[#091220] ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_65%_50%,rgba(245,158,11,0.32),transparent_65%)]" />
      <svg viewBox="0 0 260 130" fill="none" className="relative z-10 h-full w-full p-2">
        {/* Pedestal Shadow */}
        <ellipse cx="118" cy="108" rx="64" ry="8" fill="#F59E0B" fillOpacity="0.18" />
        {/* Base Turret */}
        <rect x="78" y="96" width="52" height="11" rx="4" fill="#D97706" stroke="#FBBF24" strokeWidth="1.5" />
        <rect x="90" y="84" width="28" height="13" rx="3" fill="#334155" stroke="#F59E0B" strokeWidth="1.5" />
        {/* Lower Boom Link */}
        <path d="M104 86 L124 38" stroke="#F59E0B" strokeWidth="13" strokeLinecap="round" />
        <path d="M104 86 L124 38" stroke="#FDE68A" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />
        {/* Upper Forearm Link */}
        <path d="M124 38 L178 52" stroke="#D97706" strokeWidth="10" strokeLinecap="round" />
        <path d="M178 52 L192 74" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
        {/* Precision End-Effector Claw */}
        <path
          d="M192 74 L184 89 M192 74 L202 87"
          stroke="#FBBF24"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Illuminated Servo Joints */}
        <circle cx="104" cy="86" r="7.5" fill="#1E293B" stroke="#FBBF24" strokeWidth="2.5" />
        <circle cx="124" cy="38" r="7" fill="#1E293B" stroke="#FBBF24" strokeWidth="2.5" />
        <circle cx="178" cy="52" r="5.5" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.2" />
      </svg>
    </div>
  );
}

/**
 * Dashboard Welcome Header Backdrop:
 * Panoramic futuristic mountain silhouette + glowing cyan moon + serene meditating silhouette.
 */
export function WelcomeMountainBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 900 170"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-35 dark:opacity-90"
    >
      <defs>
        <radialGradient id="welcomeMoonGlow" cx="68%" cy="42%" r="36%">
          <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.55" />
          <stop offset="48%" stopColor="#0284C7" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#030B18" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mountainRidgeA" x1="450" y1="55" x2="450" y2="170" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0E345A" />
          <stop offset="100%" stopColor="#041022" />
        </linearGradient>
      </defs>

      <rect width="900" height="170" fill="url(#welcomeMoonGlow)" />
      {/* Glowing Cyan Full Moon */}
      <circle cx="612" cy="76" r="52" fill="#00E5FF" fillOpacity="0.24" />
      <circle cx="612" cy="76" r="40" fill="#67E8F9" fillOpacity="0.32" stroke="#A5F3FC" strokeOpacity="0.55" strokeWidth="1.5" />

      {/* Distant Mountain Ridges */}
      <path
        d="M320 170 L415 92 L478 132 L548 78 L612 114 L685 72 L762 124 L835 66 L900 118 V170 H320 Z"
        fill="url(#mountainRidgeA)"
        fillOpacity="0.82"
      />
      <path
        d="M390 170 L470 108 L530 144 L612 96 L695 142 L778 94 L865 148 L900 128 V170 H390 Z"
        fill="#051326"
      />

      {/* Meditating Silhouette on Central Peak in front of Moon */}
      <g transform="translate(592, 54)">
        <circle cx="20" cy="12" r="5.5" fill="#041122" />
        <path
          d="M20 19 C13 19 9 25 7 33 L14 35 L20 26 L26 35 L33 33 C31 25 27 19 20 19 Z"
          fill="#041122"
        />
        <path d="M4 40 C10 35 30 35 36 40 C31 44 9 44 4 40 Z" fill="#041122" />
      </g>
    </svg>
  );
}

/**
 * Landing Page Final CTA Panoramic Mountain Dawn Explorer Backdrop
 */
export function SunriseExplorerBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1100 220"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-25 dark:opacity-90"
    >
      <defs>
        <radialGradient id="dawnSunGlow" cx="84%" cy="48%" r="42%">
          <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.55" />
          <stop offset="38%" stopColor="#C084FC" stopOpacity="0.32" />
          <stop offset="75%" stopColor="#1E3A8A" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#030B18" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1100" height="220" fill="url(#dawnSunGlow)" />
      {/* Dawn Sun */}
      <circle cx="925" cy="96" r="26" fill="#FDE68A" fillOpacity="0.65" />
      {/* Layered Mountain Ridges */}
      <path
        d="M420 220 L535 128 L612 168 L715 104 L798 154 L886 108 L975 156 L1055 96 L1100 135 V220 H420 Z"
        fill="#152244"
        fillOpacity="0.85"
      />
      <path
        d="M490 220 L608 148 L690 185 L775 130 L856 184 L952 132 L1042 186 L1100 156 V220 H490 Z"
        fill="#071226"
      />
      {/* Explorer Silhouette on Peak */}
      <g transform="translate(765, 92)">
        <circle cx="10" cy="7" r="3.5" fill="#030B18" />
        <path
          d="M7 12 H13 L15 25 L13 39 H10.5 L9.5 27 L8 39 H5.5 L7 25 Z"
          fill="#030B18"
        />
        <rect x="4.5" y="13" width="4" height="9" rx="1.5" fill="#030B18" />
      </g>
    </svg>
  );
}
