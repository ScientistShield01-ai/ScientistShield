"use client";

import type { SaasModuleKey } from "@repo/contracts";
import { ArrowRight, Bot, Code2, Cpu, Dumbbell, Lock } from "lucide-react";
import Link from "next/link";
import { MODULE_DESIGN_REGISTRY } from "@/lib/design-tokens";
import { ModuleArtwork } from "./brand-illustrations";

export function ModuleGlyph({
  moduleKey,
  className = "h-5 w-5",
}: {
  moduleKey: SaasModuleKey;
  className?: string;
}) {
  switch (moduleKey) {
    case "fitness":
      return <Dumbbell aria-hidden="true" className={className} />;
    case "programming":
      return <Code2 aria-hidden="true" className={className} />;
    case "ai":
      return <Cpu aria-hidden="true" className={className} />;
    case "robotics":
      return <Bot aria-hidden="true" className={className} />;
  }
}

/**
 * Landing Page Core Module Card — closely follows the approved Landing Page mockup:
 * Top panoramic illustration + glowing module icon tile, bold title, concise description,
 * and full-width pill CTA button (`Explore Fitness →`, `Explore Programming →`, etc.).
 */
export function LandingModuleCard({
  moduleKey,
  hrefOverride,
}: {
  moduleKey: SaasModuleKey;
  hrefOverride?: string;
}) {
  const mod = MODULE_DESIGN_REGISTRY[moduleKey];
  const targetHref = hrefOverride ?? mod.publicHref;

  return (
    <article
      data-testid={`landing-module-card-${moduleKey}`}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border bg-surface/95 p-5 shadow-glass backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 dark:bg-[#0B1B2E]/85 ${mod.cardBorderClasses}`}
    >
      {/* Subtle Module Gradient Aura */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-80 ${mod.cardGlowClasses}`}
      />

      <div className="relative z-10">
        {/* Top Illustration Header with Floating Module Icon Badge */}
        <div className="relative h-32 w-full overflow-hidden rounded-2xl border border-white/10">
          <ModuleArtwork moduleKey={moduleKey} className="h-full w-full" />
          <span
            className={`absolute bottom-3 left-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border backdrop-blur-md ${mod.iconBoxClasses}`}
          >
            <ModuleGlyph moduleKey={moduleKey} className="h-5 w-5" />
          </span>
        </div>

        <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink-primary">
          {mod.name}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
          {mod.landingDescription}
        </p>
      </div>

      <div className="relative z-10 mt-5">
        <Link
          href={targetHref}
          className={`inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 ${mod.ctaButtonClasses}`}
        >
          <span>{mod.ctaLabel}</span>
          <ArrowRight
            aria-hidden="true"
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </article>
  );
}

/**
 * Dashboard Horizontal Core Module Card — closely follows the top 4 module cards
 * in the approved Main Dashboard mockup while surfacing real entitlement status!
 */
export function DashboardModuleCard({
  moduleKey,
  entitled = true,
  metricHint,
}: {
  moduleKey: SaasModuleKey;
  entitled?: boolean;
  metricHint?: string;
}) {
  const mod = MODULE_DESIGN_REGISTRY[moduleKey];

  return (
    <Link
      href={mod.workspaceHref}
      data-module={moduleKey}
      data-entitled={entitled ? "true" : "false"}
      data-testid={`dashboard-module-card-${moduleKey}`}
      className={`group relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border bg-surface/95 p-4 shadow-glass backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 dark:bg-[#0D2035]/85 ${mod.cardBorderClasses}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${mod.cardGlowClasses}`}
      />

      {/* Left: Icon + Title + Sub-disciplines + Arrow Pill */}
      <div className="relative z-10 min-w-0 flex-1">
        <div className="flex items-start gap-2.5">
          <span
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${mod.iconBoxClasses}`}
          >
            <ModuleGlyph moduleKey={moduleKey} className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="font-display text-sm font-bold leading-snug text-ink-primary sm:text-[15px]">
                {mod.name}
              </h3>
              {!entitled && (
                <span
                  title="Locked for current workspace tier"
                  className="inline-flex items-center gap-0.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300"
                >
                  <Lock aria-hidden="true" className="h-2.5 w-2.5" />
                  <span>Locked</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-secondary">
              {mod.dashboardSubtitle}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span
            className={`inline-flex h-7 w-9 shrink-0 items-center justify-center rounded-full border text-xs transition-transform duration-200 group-hover:translate-x-0.5 ${mod.ctaButtonClasses}`}
          >
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </span>
          {metricHint && (
            <span className="truncate font-mono text-[10px] text-ink-muted">{metricHint}</span>
          )}
        </div>
      </div>

      {/* Right: Miniature Module Illustration (shown cleanly when viewport gives ample card width) */}
      <div className="relative z-10 hidden h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 2xl:block">
        <ModuleArtwork moduleKey={moduleKey} compact className="h-full w-full" />
      </div>
    </Link>
  );
}
