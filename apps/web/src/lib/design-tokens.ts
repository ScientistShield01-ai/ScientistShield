import type { SaasModuleKey } from "@repo/contracts";

/**
 * ============================================================================
 * SCIENTIST SHIELD — CENTRALIZED SEMANTIC DESIGN SYSTEM & EXTENSIBLE REGISTRY
 * ============================================================================
 * Single source of truth for semantic colors, module accents, typography,
 * spacing, radii, glassmorphism surfaces, shadows, z-index layers, breakpoints,
 * animation durations, and extensible domain module metadata.
 *
 * Adding a 5th or 6th SaaS module in the future requires ONLY registering an
 * entry in `MODULE_DESIGN_REGISTRY` (and its CSS `--module-<key>-*` variables)
 * — all Bento grids, Module cards, Sidebar trees, Badges, and Command Palette
 * items automatically inherit the module's visual identity.
 */

export const DESIGN_TOKENS = {
  colors: {
    dark: {
      bgPrimary: "#030B18",
      bgSecondary: "#071426",
      surfaceCard: "#0D2035",
      surfaceElevated: "#122B47",
      accentPrimary: "#00D9FF",
      accentSecondary: "#2563EB",
      textPrimary: "#F8FAFC",
      textSecondary: "#94A3B8",
      borderSubtle: "rgba(148, 163, 184, 0.16)",
      borderGlow: "rgba(0, 217, 255, 0.34)",
    },
    light: {
      bgPrimary: "#F5F7FB",
      bgSecondary: "#EEF2F7",
      surfaceCard: "#FFFFFF",
      surfaceElevated: "#FFFFFF",
      accentPrimary: "#2563EB",
      accentSecondary: "#0891B2",
      textPrimary: "#0F172A",
      textSecondary: "#475569",
      borderSubtle: "rgba(15, 23, 42, 0.09)",
      borderGlow: "rgba(37, 99, 235, 0.28)",
    },
    status: {
      success: { dark: "#34D399", light: "#047857" },
      warning: { dark: "#FBBF24", light: "#B45309" },
      danger: { dark: "#FB7185", light: "#BE123C" },
      info: { dark: "#38BDF8", light: "#0369A1" },
    },
  },
  typography: {
    fontSans: "var(--font-sans), 'Inter', system-ui, -apple-system, sans-serif",
    fontDisplay: "var(--font-display), 'Plus Jakarta Sans', var(--font-sans), sans-serif",
    fontMono: "var(--font-mono), 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
    sizes: {
      xs: "0.75rem", // 12px
      sm: "0.875rem", // 14px
      base: "1rem", // 16px
      lg: "1.125rem", // 18px
      xl: "1.25rem", // 20px
      "2xl": "1.5rem", // 24px
      "3xl": "1.875rem", // 30px
      "4xl": "2.25rem", // 36px
      "5xl": "3rem", // 48px
      hero: "clamp(2.35rem, 5vw, 3.85rem)",
    },
    weights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
    },
  },
  spacing: {
    pageMaxWidth: "1440px",
    landingMaxWidth: "1280px",
    sidebarExpanded: "268px",
    sidebarCollapsed: "78px",
    topbarHeight: "68px",
  },
  radii: {
    sm: "0.5rem", // 8px
    md: "0.75rem", // 12px
    lg: "1rem", // 16px
    xl: "1.25rem", // 20px
    "2xl": "1.5rem", // 24px
    pill: "9999px",
  },
  zIndex: {
    base: 1,
    sticky: 30,
    sidebar: 40,
    dropdown: 50,
    drawer: 60,
    modal: 70,
    commandPalette: 80,
    toast: 90,
  },
  breakpoints: {
    xs: 320,
    sm: 375,
    mobileLg: 390,
    md: 768,
    lg: 1024,
    xl: 1280,
    desktop: 1440,
    hd: 1920,
    ultrawide: 2560,
  },
  motion: {
    fast: "150ms",
    normal: "220ms",
    smooth: "320ms",
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  icons: {
    xs: 14,
    sm: 16,
    md: 18,
    lg: 20,
    xl: 24,
    hero: 32,
  },
} as const;

export interface ModuleVisualTheme {
  key: SaasModuleKey;
  name: string;
  shortName: string;
  tagline: string;
  landingDescription: string;
  dashboardSubtitle: string;
  schemaName: string;
  publicHref: string;
  workspaceHref: string;
  ctaLabel: string;
  illustrationPath: string;
  /** Semantic Tailwind utility tokens so Light & Dark mode contrast is always WCAG 2.2 AA compliant */
  accentHexDark: string;
  accentHexLight: string;
  badgeClasses: string;
  iconBoxClasses: string;
  cardBorderClasses: string;
  cardGlowClasses: string;
  ctaButtonClasses: string;
  progressBarClasses: string;
  dotClasses: string;
  subLinks: ReadonlyArray<{
    label: string;
    href: string;
    description: string;
  }>;
}

export const MODULE_DESIGN_REGISTRY: Record<SaasModuleKey, ModuleVisualTheme> = {
  fitness: {
    key: "fitness",
    name: "Fitness",
    shortName: "Fitness",
    tagline: "Yoga · Calisthenics · Meditation · Pranayama",
    landingDescription:
      "Yoga, Calisthenics, Meditation and Pranic Conditioning for a stronger, healthier life.",
    dashboardSubtitle: "Yoga · Calisthenics · Meditation · Pranayama",
    schemaName: "fitness",
    publicHref: "/fitness",
    workspaceHref: "/dashboard/fitness",
    ctaLabel: "Explore Fitness",
    illustrationPath: "/images/modules/fitness-card.png",
    accentHexDark: "#10B981",
    accentHexLight: "#047857",
    badgeClasses:
      "border-emerald-500/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
    iconBoxClasses:
      "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 shadow-[0_0_20px_rgba(16,185,129,0.18)] dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300",
    cardBorderClasses:
      "border-emerald-500/25 hover:border-emerald-500/55 dark:border-emerald-400/25 dark:hover:border-emerald-400/60",
    cardGlowClasses:
      "from-emerald-500/12 via-teal-500/5 to-transparent dark:from-emerald-500/18 dark:via-teal-500/8 dark:to-transparent",
    ctaButtonClasses:
      "border-emerald-600/40 bg-emerald-500/10 text-emerald-900 hover:bg-emerald-500/20 dark:border-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-400/25",
    progressBarClasses: "bg-gradient-to-r from-emerald-500 to-teal-400",
    dotClasses: "bg-emerald-500 dark:bg-emerald-400",
    subLinks: [
      {
        label: "Yoga",
        href: "/dashboard/fitness?discipline=YOGA",
        description: "Classical Hatha Asana, Beginner to Advanced stages",
      },
      {
        label: "Calisthenics",
        href: "/dashboard/fitness?discipline=CALISTHENICS",
        description: "Bodyweight skill tree & freestanding handstand path",
      },
      {
        label: "Meditation",
        href: "/dashboard/fitness?discipline=YOGA&sub=MEDITATION",
        description: "Trataka, Pratyahara stillness & Chakra Dhyana",
      },
      {
        label: "Pranayama & Bandha",
        href: "/dashboard/fitness?discipline=YOGA&sub=PRANAYAMA",
        description: "Nadi Shodhana, Kumbhaka & psychic energy locks",
      },
    ],
  },
  programming: {
    key: "programming",
    name: "Programming",
    shortName: "Programming",
    tagline: "Languages · DSA · Algorithms · Projects",
    landingDescription:
      "Learn programming languages, DSA, algorithms and build real-world applications.",
    dashboardSubtitle: "Languages · DSA · Algorithms · Submissions",
    schemaName: "programming",
    publicHref: "/dashboard/programming",
    workspaceHref: "/dashboard/programming",
    ctaLabel: "Explore Programming",
    illustrationPath: "/images/modules/programming-card.png",
    accentHexDark: "#A855F7",
    accentHexLight: "#6D28D9",
    badgeClasses:
      "border-violet-500/35 bg-violet-500/12 text-violet-800 dark:border-violet-400/35 dark:bg-violet-400/12 dark:text-violet-300",
    iconBoxClasses:
      "border-violet-500/35 bg-violet-500/15 text-violet-700 shadow-[0_0_20px_rgba(139,92,246,0.2)] dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-300",
    cardBorderClasses:
      "border-violet-500/25 hover:border-violet-500/55 dark:border-violet-400/25 dark:hover:border-violet-400/60",
    cardGlowClasses:
      "from-violet-500/12 via-purple-500/5 to-transparent dark:from-violet-500/20 dark:via-purple-500/8 dark:to-transparent",
    ctaButtonClasses:
      "border-violet-600/40 bg-violet-500/10 text-violet-900 hover:bg-violet-500/20 dark:border-violet-400/45 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-400/25",
    progressBarClasses: "bg-gradient-to-r from-violet-500 to-purple-400",
    dotClasses: "bg-violet-500 dark:bg-violet-400",
    subLinks: [
      {
        label: "Programming Hub",
        href: "/dashboard/programming",
        description: "Polyglot engineering tracks & architecture overview",
      },
      {
        label: "Data Structures & DSA",
        href: "/dashboard/programming?tab=dsa",
        description: "Arrays, graphs, trees & complexity study guides",
      },
      {
        label: "Algorithms & Patterns",
        href: "/dashboard/programming?tab=algorithms",
        description: "Dynamic programming, search & system design patterns",
      },
      {
        label: "Code Examples & Labs",
        href: "/dashboard/programming?tab=examples",
        description: "Distraction-free annotated TypeScript, Python & Rust blocks",
      },
    ],
  },
  ai: {
    key: "ai",
    name: "Artificial Intelligence",
    shortName: "AI",
    tagline: "AI Tools · Models · Agents · Knowledge RAG",
    landingDescription:
      "Explore AI tools, models, agents and grounded RAG workflows to build AI-powered solutions.",
    dashboardSubtitle: "AI Tools · RAG Chat · pgvector · Corpus",
    schemaName: "ai",
    publicHref: "/dashboard/ai",
    workspaceHref: "/dashboard/ai",
    ctaLabel: "Explore AI",
    illustrationPath: "/images/modules/ai-card.png",
    accentHexDark: "#00D9FF",
    accentHexLight: "#0369A1",
    badgeClasses:
      "border-sky-500/35 bg-sky-500/12 text-sky-800 dark:border-cyan-400/35 dark:bg-cyan-400/12 dark:text-cyan-300",
    iconBoxClasses:
      "border-sky-500/35 bg-sky-500/15 text-sky-700 shadow-[0_0_20px_rgba(0,217,255,0.2)] dark:border-cyan-400/40 dark:bg-cyan-500/15 dark:text-cyan-300",
    cardBorderClasses:
      "border-sky-500/25 hover:border-sky-500/55 dark:border-cyan-400/25 dark:hover:border-cyan-400/60",
    cardGlowClasses:
      "from-sky-500/12 via-blue-500/5 to-transparent dark:from-cyan-500/18 dark:via-blue-500/8 dark:to-transparent",
    ctaButtonClasses:
      "border-sky-600/40 bg-sky-500/10 text-sky-900 hover:bg-sky-500/20 dark:border-cyan-400/45 dark:bg-cyan-500/15 dark:text-cyan-200 dark:hover:bg-cyan-400/25",
    progressBarClasses: "bg-gradient-to-r from-cyan-400 to-blue-500",
    dotClasses: "bg-sky-600 dark:bg-cyan-400",
    subLinks: [
      {
        label: "RAG Chat Assistant",
        href: "/dashboard/ai?tab=chat",
        description: "Grounded multi-turn chat via internal FastAPI proxy",
      },
      {
        label: "Knowledge Corpus",
        href: "/dashboard/ai?tab=corpus",
        description: "MinIO document ingestion & 1536-dim pgvector chunking",
      },
      {
        label: "Semantic Vector Search",
        href: "/dashboard/ai?tab=search",
        description: "Cosine similarity retrieval & citation inspector",
      },
      {
        label: "Models & Agents Guide",
        href: "/dashboard/ai?tab=models",
        description: "Embedding architecture & internal gateway telemetry",
      },
    ],
  },
  robotics: {
    key: "robotics",
    name: "Robotics",
    shortName: "Robotics",
    tagline: "Fundamentals · Hardware · Simulations · Control",
    landingDescription:
      "Learn robotics from basics, inspect kinematics simulations and manage hardware profiles step by step.",
    dashboardSubtitle: "Hardware · Firmware · Kinematics · Labs",
    schemaName: "robotics",
    publicHref: "/dashboard/robotics",
    workspaceHref: "/dashboard/robotics",
    ctaLabel: "Explore Robotics",
    illustrationPath: "/images/modules/robotics-card.png",
    accentHexDark: "#F59E0B",
    accentHexLight: "#B45309",
    badgeClasses:
      "border-amber-500/35 bg-amber-500/12 text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-300",
    iconBoxClasses:
      "border-amber-500/35 bg-amber-500/15 text-amber-800 shadow-[0_0_20px_rgba(245,158,11,0.2)] dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300",
    cardBorderClasses:
      "border-amber-500/25 hover:border-amber-500/55 dark:border-amber-400/25 dark:hover:border-amber-400/60",
    cardGlowClasses:
      "from-amber-500/12 via-orange-500/5 to-transparent dark:from-amber-500/18 dark:via-orange-500/8 dark:to-transparent",
    ctaButtonClasses:
      "border-amber-600/40 bg-amber-500/10 text-amber-950 hover:bg-amber-500/20 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-400/25",
    progressBarClasses: "bg-gradient-to-r from-amber-500 to-orange-500",
    dotClasses: "bg-amber-500 dark:bg-amber-400",
    subLinks: [
      {
        label: "Robotics Overview",
        href: "/dashboard/robotics",
        description: "Embedded control architecture & domain overview",
      },
      {
        label: "Kinematics & Control",
        href: "/dashboard/robotics?tab=fundamentals",
        description: "DOF kinematics, PID control loops & sensor fusion",
      },
      {
        label: "Interactive Simulation",
        href: "/dashboard/robotics?tab=simulation",
        description: "2-link robotic arm forward kinematics visualizer",
      },
      {
        label: "Hardware Profiles",
        href: "/dashboard/robotics?tab=profiles",
        description: "Firmware blueprints & RobotProfile schema registry",
      },
    ],
  },
};

export const ORDERED_MODULE_KEYS: readonly SaasModuleKey[] = [
  "fitness",
  "programming",
  "ai",
  "robotics",
] as const;
