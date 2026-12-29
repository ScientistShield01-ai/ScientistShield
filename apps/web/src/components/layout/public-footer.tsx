"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScientistShieldLogo } from "@/components/ui/brand-illustrations";
import { MODULE_DESIGN_REGISTRY, ORDERED_MODULE_KEYS } from "@/lib/design-tokens";

export function PublicFooter({
  apiOnline,
}: {
  apiOnline?: boolean;
}) {
  return (
    <footer className="border-t border-border-subtle/80 bg-secondary/70 backdrop-blur-md dark:border-cyan-400/15 dark:bg-[#040D1D]/90">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <ScientistShieldLogo subtitle="Learn · Build · Evolve" href="/" />
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-ink-secondary">
              A unified modular technology and human performance platform combining structured
              Yoga &amp; Calisthenics mastery, Programming, Grounded AI Knowledge RAG, and Robotics
              on a schema-isolated Modular Monolith architecture.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/status"
                className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink-secondary transition hover:border-accent/50 hover:text-ink-primary dark:bg-[#08172B]"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    apiOnline === false
                      ? "bg-amber-500"
                      : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                  }`}
                />
                <span>
                  {apiOnline === false ? "Inspect System Telemetry" : "Modular Monolith Telemetry"}
                </span>
              </Link>
            </div>
          </div>

          {/* Core Modules */}
          <div className="md:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-primary">
              Core Modules
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-xs text-ink-secondary">
              {ORDERED_MODULE_KEYS.map((key) => {
                const mod = MODULE_DESIGN_REGISTRY[key];
                return (
                  <li key={key}>
                    <Link
                      href={key === "fitness" ? "/fitness" : mod.workspaceHref}
                      className="transition hover:text-accent"
                    >
                      {mod.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Platform & Workspace */}
          <div className="md:col-span-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-primary">
              Platform &amp; Access
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-xs text-ink-secondary">
              <li>
                <Link href="/dashboard" className="transition hover:text-accent">
                  Main Workspace Dashboard
                </Link>
              </li>
              <li>
                <Link href="/fitness" className="transition hover:text-accent">
                  Public Fitness Studio Showcase
                </Link>
              </li>
              <li>
                <Link href="/status" className="transition hover:text-accent">
                  System Health &amp; Bounded Contexts
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition hover:text-accent">
                  Sign In to Workspace
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition hover:text-accent">
                  Create Free Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border-subtle/80 pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} Scientist Shield. Schema-isolated Modular Monolith
            (zero cross-schema FKs &amp; internal-only AI proxy).
          </p>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
