"use client";

import { ChevronDown, LayoutDashboard, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCommandPalette } from "@/components/layout/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScientistShieldLogo } from "@/components/ui/brand-illustrations";
import { ModuleGlyph } from "@/components/ui/module-card";
import { readStoredSession } from "@/lib/auth-api";
import { MODULE_DESIGN_REGISTRY, ORDERED_MODULE_KEYS } from "@/lib/design-tokens";

export function PublicNavbar() {
  const pathname = usePathname();
  const { openPalette } = useCommandPalette();
  const [modulesOpen, setModulesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHasSession(Boolean(readStoredSession()));
  }, []);

  useEffect(() => {
    if (!modulesOpen) return;
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setModulesOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setModulesOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [modulesOpen]);

  const navLinks = [
    { label: "Home", href: "/", active: pathname === "/" },
    { label: "Learn", href: "/#how-it-works", active: false },
    { label: "Projects", href: "/#resources", active: false },
    { label: "Fitness Studio", href: "/fitness", active: pathname === "/fitness" },
    { label: "System Status", href: "/status", active: pathname === "/status" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle/75 bg-canvas/85 backdrop-blur-xl dark:border-cyan-400/15 dark:bg-[#030B18]/85">
      <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand Crest */}
        <ScientistShieldLogo subtitle="Learn · Build · Evolve" href="/" />

        {/* Center Desktop Pill Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-border-subtle/80 bg-surface/70 px-2 py-1 shadow-sm backdrop-blur-md lg:flex dark:border-cyan-400/15 dark:bg-[#081629]/85"
        >
          <Link
            href="/"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              pathname === "/"
                ? "bg-accent/15 text-accent ring-1 ring-accent/35 dark:bg-cyan-400/15 dark:text-cyan-200 dark:ring-cyan-400/40"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Home
          </Link>

          {/* Modules Accessible Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              aria-expanded={modulesOpen}
              aria-haspopup="menu"
              data-testid="navbar-modules-trigger"
              onClick={() => setModulesOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-secondary transition hover:text-ink-primary"
            >
              <span>Modules</span>
              <ChevronDown
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  modulesOpen ? "rotate-180 text-accent" : ""
                }`}
              />
            </button>

            {modulesOpen && (
              <div
                role="menu"
                aria-label="Core SaaS Modules"
                className="absolute left-0 top-11 z-50 w-80 rounded-2xl border border-border-strong/80 bg-surface p-2 shadow-2xl dark:border-cyan-400/25 dark:bg-[#0A1B31]"
              >
                {ORDERED_MODULE_KEYS.map((key) => {
                  const mod = MODULE_DESIGN_REGISTRY[key];
                  return (
                    <Link
                      key={key}
                      href={key === "fitness" ? "/fitness" : mod.workspaceHref}
                      role="menuitem"
                      onClick={() => setModulesOpen(false)}
                      className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-surface-muted dark:hover:bg-white/5"
                    >
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${mod.iconBoxClasses}`}
                      >
                        <ModuleGlyph moduleKey={key} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-ink-primary">{mod.name}</div>
                        <div className="mt-0.5 text-[11px] text-ink-muted">{mod.tagline}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {navLinks.slice(1).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                item.active
                  ? "bg-accent/15 text-accent ring-1 ring-accent/35 dark:bg-cyan-400/15 dark:text-cyan-200 dark:ring-cyan-400/40"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Universal Search, Theme Switcher, Auth CTAs */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            aria-label="Search platform (Ctrl+K)"
            title="Search platform (Ctrl+K)"
            data-testid="public-search-trigger"
            onClick={() => openPalette()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface/80 text-ink-secondary transition hover:border-accent/50 hover:text-ink-primary dark:border-cyan-400/20 dark:bg-[#081629]"
          >
            <Search aria-hidden="true" className="h-4 w-4" />
          </button>

          <div className="hidden sm:block">
            <ThemeToggle compact />
          </div>

          {hasSession ? (
            <Link href="/dashboard" className="ss-btn-primary hidden px-4 py-2 text-xs sm:inline-flex">
              <LayoutDashboard aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-full border border-border-strong/80 bg-surface/75 px-4 py-2 text-xs font-semibold text-ink-primary transition hover:border-accent/50 hover:bg-accent/10 sm:inline-flex dark:border-cyan-400/25 dark:bg-[#081629]/85"
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="ss-btn-primary hidden px-4 py-2 text-xs sm:inline-flex"
              >
                Get Started
              </Link>
            </>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            data-testid="public-mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface/80 text-ink-primary lg:hidden dark:border-cyan-400/20 dark:bg-[#081629]"
          >
            {mobileOpen ? (
              <X aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Menu aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          data-testid="public-mobile-drawer"
          className="border-t border-border-subtle bg-surface/95 px-4 py-5 shadow-2xl backdrop-blur-xl lg:hidden dark:border-cyan-400/15 dark:bg-[#061325]/98"
        >
          <div className="space-y-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  item.active
                    ? "bg-accent/15 text-accent dark:bg-cyan-400/15 dark:text-cyan-200"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink-primary"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 border-t border-border-subtle pt-4">
            <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Core Modules
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ORDERED_MODULE_KEYS.map((key) => {
                const mod = MODULE_DESIGN_REGISTRY[key];
                return (
                  <Link
                    key={key}
                    href={key === "fitness" ? "/fitness" : mod.workspaceHref}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-muted/60 p-2.5 text-xs font-semibold text-ink-primary"
                  >
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${mod.iconBoxClasses}`}
                    >
                      <ModuleGlyph moduleKey={key} className="h-3.5 w-3.5" />
                    </span>
                    <span>{mod.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
            <ThemeToggle />
            <div className="flex items-center gap-2">
              {hasSession ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="ss-btn-primary px-4 py-2 text-xs"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="ss-btn-secondary px-4 py-2 text-xs"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="ss-btn-primary px-4 py-2 text-xs"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
