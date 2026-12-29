import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Database,
  Headphones,
  LayoutGrid,
  Lock,
  Rocket,
  Shield,
  Sparkles,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OverviewModalTrigger } from "@/components/landing/overview-modal-trigger";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import {
  HeroHolographicShield,
  SunriseExplorerBackdrop,
} from "@/components/ui/brand-illustrations";
import { LandingModuleCard } from "@/components/ui/module-card";
import { Badge, GlassPanel } from "@/components/ui/primitives";
import { fetchSystemHealth } from "@/lib/api";
import { ORDERED_MODULE_KEYS } from "@/lib/design-tokens";
import { fetchPublicFitnessShowcase } from "@/lib/fitness-api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scientist Shield — Learn. Build. Evolve.",
  description:
    "A unified modular technology and human performance platform to master Fitness, Programming, Artificial Intelligence, and Robotics — learn, practice, build real projects, and grow yourself.",
  alternates: {
    canonical: "/",
  },
};

export default async function LandingPage() {
  const [health, fitnessShowcase] = await Promise.all([
    fetchSystemHealth(),
    fetchPublicFitnessShowcase(),
  ]);

  const featuredPaths = fitnessShowcase?.paths.slice(0, 4) ?? [];
  const totalSeededClasses = fitnessShowcase?.hierarchySummary.totals.lessonCount ?? 0;
  const totalSeededPrograms = fitnessShowcase?.hierarchySummary.totals.pathCount ?? 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Scientist Shield",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    description:
      "Unified modular SaaS platform for Fitness (Yoga & Calisthenics), Programming, Artificial Intelligence Knowledge RAG, and Robotics.",
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <PublicNavbar />

      <main id="main-content" className="relative overflow-hidden">
        {/* ================================================================ */}
        {/* 1. FUTURISTIC HERO SECTION (APPROVED LANDING MOCKUP)             */}
        {/* ================================================================ */}
        <section
          aria-label="Hero"
          className="relative overflow-hidden border-b border-border-subtle/60 pt-10 pb-16 sm:pt-14 sm:pb-20 dark:border-cyan-400/10"
        >
          {/* Ambient Futuristic Horizon & Mountain Ridges */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_65%_35%,rgba(0,217,255,0.14),transparent_68%),radial-gradient(ellipse_50%_45%_at_18%_20%,rgba(37,99,235,0.12),transparent_65%)]"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 240"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full opacity-20 sm:h-44 dark:opacity-70"
          >
            <path
              d="M0 240 L0 135 L95 78 L185 152 L275 112 L380 210 L1060 210 L1165 115 L1265 155 L1355 74 L1440 135 L1440 240 Z"
              fill="currentColor"
              className="text-slate-300 dark:text-[#081C36]"
            />
            <path
              d="M0 240 L0 175 L125 118 L240 190 L355 240 L1095 240 L1205 182 L1320 118 L1440 178 L1440 240 Z"
              fill="currentColor"
              className="text-slate-200 dark:text-[#041022]"
            />
          </svg>

          <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8">
            {/* Hero Copy Column */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold text-blue-800 backdrop-blur-md dark:border-cyan-400/35 dark:bg-[#0A1E38]/90 dark:text-cyan-200">
                <Rocket aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                <span>All-in-One Learning Platform</span>
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-ink-primary sm:text-5xl xl:text-[56px] xl:leading-[1.08]">
                Learn.{" "}
                <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400 bg-clip-text text-transparent dark:from-[#00E5FF] dark:via-[#38BDF8] dark:to-[#2DD4BF]">
                  Build.
                </span>{" "}
                Evolve.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                A unified platform to master{" "}
                <strong className="font-semibold text-ink-primary">Fitness</strong>,{" "}
                <strong className="font-semibold text-ink-primary">Programming</strong>,{" "}
                <strong className="font-semibold text-ink-primary">
                  Artificial Intelligence
                </strong>{" "}
                and <strong className="font-semibold text-ink-primary">Robotics</strong> — learn,
                practice, build real projects and grow yourself.
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/register"
                  data-testid="hero-get-started-cta"
                  className="ss-btn-primary px-6 py-3 text-sm font-bold"
                >
                  <span>Get Started Free</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>

                <OverviewModalTrigger />
              </div>

              {/* Four Feature Trust Checks (Approved Landing Mockup Strip) */}
              <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-ink-secondary">
                {[
                  "Structured Learning",
                  "Hands-on Projects",
                  "Track Progress",
                  "All-in-One Platform",
                ].map((feature) => (
                  <li key={feature} className="inline-flex items-center gap-1.5">
                    <CheckCircle2
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-emerald-600 dark:text-cyan-400"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Futuristic Holographic "S" Shield + 4 Orbital Nodes */}
            <div className="lg:col-span-6">
              <HeroHolographicShield />
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. FOUR CORE MODULE CARDS (APPROVED LANDING MOCKUP BENTO ROW)    */}
        {/* ================================================================ */}
        <section
          id="modules"
          aria-labelledby="core-modules-heading"
          className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16"
        >
          <div className="sr-only">
            <h2 id="core-modules-heading">Four Core Domain Modules</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {ORDERED_MODULE_KEYS.map((moduleKey) => (
              <LandingModuleCard key={moduleKey} moduleKey={moduleKey} />
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. HOW IT WORKS: 1 LEARN → 2 PRACTICE → 3 BUILD                  */}
        {/* ================================================================ */}
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14"
        >
          <div className="text-center">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-accent">
              <span aria-hidden="true" className="h-px w-6 bg-accent/50" />
              <span>How It Works</span>
              <span aria-hidden="true" className="h-px w-6 bg-accent/50" />
            </div>
            <h2
              id="how-it-works-heading"
              className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl"
            >
              A Simple Learning Flow
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Go from learning to building, with a clear and practical path.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 items-stretch gap-4 md:grid-cols-11">
            {/* Step 1: Learn */}
            <GlassPanel
              as="article"
              interactive
              className="flex items-start gap-4 md:col-span-3 lg:p-6"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-500/35 bg-sky-500/12 text-sky-700 dark:border-cyan-400/40 dark:bg-cyan-400/12 dark:text-cyan-300">
                <BookOpen aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-ink-primary">
                  <span className="mr-1.5 text-accent">1</span>
                  Learn
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Follow structured, high-quality content and sequential prerequisites at your own
                  pace.
                </p>
              </div>
            </GlassPanel>

            {/* Arrow Connector 1 -> 2 */}
            <div
              aria-hidden="true"
              className="hidden items-center justify-center text-accent md:flex md:col-span-1"
            >
              <ArrowRight className="h-5 w-5" />
            </div>

            {/* Step 2: Practice */}
            <GlassPanel
              as="article"
              interactive
              className="flex items-start gap-4 md:col-span-3 lg:p-6"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-500/35 bg-blue-500/12 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300">
                <Code2 aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-ink-primary">
                  <span className="mr-1.5 text-blue-600 dark:text-sky-400">2</span>
                  Practice
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Apply what you learn with guided sessions, bilingual study tools, and interactive
                  exercises.
                </p>
              </div>
            </GlassPanel>

            {/* Arrow Connector 2 -> 3 */}
            <div
              aria-hidden="true"
              className="hidden items-center justify-center text-accent md:flex md:col-span-1"
            >
              <ArrowRight className="h-5 w-5" />
            </div>

            {/* Step 3: Build */}
            <GlassPanel
              as="article"
              interactive
              className="flex items-start gap-4 md:col-span-3 lg:p-6"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-violet-500/35 bg-violet-500/12 text-violet-700 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-300">
                <Rocket aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-ink-primary">
                  <span className="mr-1.5 text-violet-600 dark:text-violet-400">3</span>
                  Build
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Ingest knowledge bases, run experiments, and track real mastery across domains.
                </p>
              </div>
            </GlassPanel>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 4. PLATFORM BENEFITS & REAL LEARNING RESOURCES BENTO             */}
        {/* ================================================================ */}
        <section
          id="resources"
          aria-labelledby="platform-benefits-heading"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge tone="accent" dot>
                Unified Ecosystem Capabilities
              </Badge>
              <h2
                id="platform-benefits-heading"
                className="mt-2.5 font-display text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl"
              >
                Engineered for Deep Mastery &amp; Production Security
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
                Every module runs inside a unified design and security architecture — combining
                immersive learning tools with strict tenant isolation.
              </p>
            </div>
            <Link
              href="/status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
            >
              <Activity aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                {health.reachable && health.payload?.status === "ok"
                  ? "All Core Services Operational"
                  : "View Live System Status"}{" "}
                &rarr;
              </span>
            </Link>
          </div>

          {/* Platform Benefits Bento Grid */}
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <GlassPanel interactive className="flex flex-col justify-between">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                  <Headphones aria-hidden="true" className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-ink-primary">
                  Bilingual Audio &amp; Anatomy Studio
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Distraction-free video player paired with a Hindi/English Kindle + Speechify
                  word-highlighted reader and 3-mode muscle, organ &amp; chakra map.
                </p>
              </div>
              <Link
                href="/fitness"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
              >
                <span>Preview Fitness Studio</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </GlassPanel>

            <GlassPanel interactive className="flex flex-col justify-between">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/12 text-sky-700 dark:border-cyan-400/35 dark:text-cyan-300">
                  <Sparkles aria-hidden="true" className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-ink-primary">
                  Grounded pgvector Knowledge RAG
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Ingest technical Markdown into MinIO, index 1536-dimensional embeddings in
                  PostgreSQL 17, and query citations through our internal FastAPI proxy.
                </p>
              </div>
              <Link
                href="/dashboard/ai"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <span>Explore AI Workspace</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </GlassPanel>

            <GlassPanel interactive className="flex flex-col justify-between">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/35 bg-violet-500/12 text-violet-700 dark:text-violet-300">
                  <Database aria-hidden="true" className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-ink-primary">
                  Schema-Isolated Modular Monolith
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Five bounded PostgreSQL schemas (<code className="font-mono">core</code>,{" "}
                  <code className="font-mono">fitness</code>,{" "}
                  <code className="font-mono">programming</code>,{" "}
                  <code className="font-mono">ai</code>,{" "}
                  <code className="font-mono">robotics</code>) with zero cross-schema foreign keys.
                </p>
              </div>
              <Link
                href="/status"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-300"
              >
                <span>Inspect Architecture</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </GlassPanel>

            <GlassPanel interactive className="flex flex-col justify-between">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300">
                  <Lock aria-hidden="true" className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-ink-primary">
                  Multi-Tenant RBAC &amp; Entitlements
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Granular <code className="font-mono">OWNER</code>,{" "}
                  <code className="font-mono">ADMIN</code>,{" "}
                  <code className="font-mono">MEMBER</code>, and{" "}
                  <code className="font-mono">VIEWER</code> roles with per-module entitlement
                  guards and rotating JWT refresh families.
                </p>
              </div>
              <Link
                href="/login"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-300"
              >
                <span>Try Seeded Accounts</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </GlassPanel>
          </div>

          {/* Live Curriculum Learning Tracks (Real Seeded Showcase Data when Online) */}
          {featuredPaths.length > 0 && (
            <div className="mt-10">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-ink-primary">
                  Live Curriculum Tracks ({totalSeededPrograms} Programs • {totalSeededClasses}{" "}
                  Guided Classes)
                </h3>
                <Link
                  href="/fitness"
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Browse Full Studio Catalog &rarr;
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featuredPaths.map((path) => (
                  <Link
                    key={path.id}
                    href="/fitness"
                    className="group rounded-2xl border border-border-subtle bg-surface/80 p-4 transition hover:-translate-y-0.5 hover:border-accent/50 dark:bg-[#0B1C31]/85"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={path.discipline === "CALISTHENICS" ? "accent" : "fitness"}>
                        {path.discipline === "CALISTHENICS"
                          ? "Calisthenics"
                          : `Yoga • ${path.yogaSubModule ?? "Asana"}`}
                      </Badge>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {path.lessonCount} steps
                      </span>
                    </div>
                    <h4 className="mt-3 line-clamp-1 font-display text-sm font-bold text-ink-primary group-hover:text-accent">
                      {path.titleEn}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                      {path.descriptionEn}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ================================================================ */}
        {/* 5. FINAL CALL TO ACTION BANNER (APPROVED LANDING MOCKUP)         */}
        {/* ================================================================ */}
        <section
          aria-labelledby="final-cta-heading"
          className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-6 sm:pb-20"
        >
          <div className="relative overflow-hidden rounded-3xl border border-blue-500/30 bg-gradient-to-r from-white via-blue-50/70 to-indigo-50/80 p-7 shadow-glass sm:p-10 dark:border-cyan-400/30 dark:from-[#07162B] dark:via-[#0B1E3B] dark:to-[#19163C]">
            <SunriseExplorerBackdrop />

            <div className="relative z-10 max-w-2xl">
              <h2
                id="final-cta-heading"
                className="font-display text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl"
              >
                Start Your Learning Journey Today
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
                Join Scientist Shield and build the skills for a healthier, smarter and more
                advanced you.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <Link href="/register" className="ss-btn-primary px-6 py-3 text-xs sm:text-sm">
                  <span>Create Free Account</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <a href="#modules" className="ss-btn-secondary px-5 py-3 text-xs sm:text-sm">
                  <LayoutGrid aria-hidden="true" className="h-4 w-4 text-accent" />
                  <span>View All Modules</span>
                </a>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:text-accent"
                >
                  <Shield aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Sign in to existing workspace</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter apiOnline={health.reachable && health.payload?.status === "ok"} />
    </div>
  );
}
