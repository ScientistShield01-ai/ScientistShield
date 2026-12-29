"use client";

import type { CurrentUserProfile, SaasModuleKey } from "@repo/contracts";
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useCommandPalette } from "@/components/layout/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScientistShieldLogo } from "@/components/ui/brand-illustrations";
import { ModuleGlyph } from "@/components/ui/module-card";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/primitives";
import { logoutWithApi, readStoredSession, refreshWithApi } from "@/lib/auth-api";
import { MODULE_DESIGN_REGISTRY, ORDERED_MODULE_KEYS } from "@/lib/design-tokens";

const SIDEBAR_COLLAPSE_STORAGE_KEY = "scientistshield.sidebar.collapsed";

export interface AppShellProps {
  profile: CurrentUserProfile;
  onProfileRefreshed?: (nextProfile: CurrentUserProfile) => void;
  breadcrumbs?: readonly BreadcrumbItem[];
  children: ReactNode;
}

function extractUserInitials(name: string): string {
  const tokens = name.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "SS";
  if (tokens.length === 1) return (tokens[0] ?? "SS").slice(0, 2).toUpperCase();
  return `${tokens[0]?.[0] ?? "S"}${tokens[tokens.length - 1]?.[0] ?? "S"}`.toUpperCase();
}

export function AppShell({
  profile,
  onProfileRefreshed,
  breadcrumbs,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { openPalette } = useCommandPalette();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Record<SaasModuleKey, boolean>>({
    fitness: true,
    programming: pathname.startsWith("/dashboard/programming"),
    ai: pathname.startsWith("/dashboard/ai"),
    robotics: pathname.startsWith("/dashboard/robotics"),
  });

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [rotatingToken, setRotatingToken] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // Ignore storage errors
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotificationsOpen(false);
        setUserMenuOpen(false);
        setMobileDrawerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const isAdminOrOwner = useMemo(
    () =>
      profile.role === "OWNER" ||
      profile.role === "ADMIN" ||
      profile.roles.includes("OWNER") ||
      profile.roles.includes("ADMIN"),
    [profile],
  );

  const entitledSet = useMemo(
    () => new Set<SaasModuleKey>(profile.entitledModules),
    [profile.entitledModules],
  );

  const planBadgeLabel = useMemo(() => {
    if (profile.subscription?.plan === "ENTERPRISE") return "Enterprise";
    if (profile.subscription?.plan === "PRO") return "Pro Member";
    return isAdminOrOwner ? `${profile.role} Access` : "Free Plan";
  }, [isAdminOrOwner, profile.role, profile.subscription?.plan]);

  const notifications = useMemo(
    () => [
      {
        id: "entitlements",
        title: `${profile.entitledModules.length} of 4 Domain Modules Active`,
        body: `Workspace "${profile.tenant.name}" (${profile.tenant.slug}) authenticated with ${profile.role} RBAC role.`,
        href: "/dashboard/settings",
      },
      {
        id: "fitness-studio",
        title: "Bilingual Fitness Curriculum Ready",
        body: "36 Yoga & Calisthenics classes with Kindle + Speechify reader and 3-mode anatomy visualizer.",
        href: "/dashboard/fitness",
      },
      ...(entitledSet.has("ai")
        ? [
            {
              id: "ai-rag",
              title: "AI Knowledge RAG Gateway Online",
              body: "Ingest Markdown documents into MinIO & query 1536-dim pgvector embeddings.",
              href: "/dashboard/ai",
            },
          ]
        : [
            {
              id: "ai-locked",
              title: "AI & Robotics Modules Locked on Free Tier",
              body: "Inspect entitlement boundaries or switch to Demo Admin to unlock all 4 modules.",
              href: "/dashboard/settings",
            },
          ]),
    ],
    [entitledSet, profile.entitledModules.length, profile.role, profile.tenant.name, profile.tenant.slug],
  );

  async function handleRotateTokens() {
    const stored = readStoredSession();
    if (!stored?.refreshToken) {
      router.replace("/login");
      return;
    }
    setRotatingToken(true);
    setBannerMessage(null);
    try {
      const rotated = await refreshWithApi(stored.refreshToken);
      onProfileRefreshed?.(rotated.user);
      setBannerMessage(
        `Session token pair rotated at ${new Date().toLocaleTimeString()} (previous refresh token revoked).`,
      );
      setUserMenuOpen(false);
    } catch {
      router.replace("/login");
    } finally {
      setRotatingToken(false);
    }
  }

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logoutWithApi();
    } finally {
      router.replace("/login");
    }
  }

  const initials = extractUserInitials(profile.displayName);

  function renderSidebarContent(isMobile = false) {
    const isMini = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col justify-between">
        {/* Top Brand + Navigation Tree */}
        <div className="space-y-5 overflow-y-auto px-3 py-4">
          <div className="flex items-center justify-between px-1.5">
            <ScientistShieldLogo
              subtitle="Learn · Build · Train · Create"
              compact={isMini}
              href="/dashboard"
            />
            {isMobile ? (
              <button
                type="button"
                aria-label="Close navigation drawer"
                onClick={() => setMobileDrawerOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                aria-label={isMini ? "Expand sidebar" : "Collapse sidebar"}
                title={isMini ? "Expand sidebar" : "Collapse sidebar"}
                data-testid="sidebar-collapse-btn"
                onClick={toggleCollapsed}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted/70 text-ink-muted transition hover:border-accent/40 hover:text-ink-primary dark:bg-[#071426]"
              >
                {isMini ? (
                  <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>

          {/* Primary Dashboard Pill (Approved Dashboard Mockup Active Gradient Pill) */}
          <div>
            <Link
              href="/dashboard"
              onClick={() => setMobileDrawerOpen(false)}
              title={isMini ? "Dashboard" : undefined}
              className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                pathname === "/dashboard"
                  ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-[0_6px_20px_-4px_rgba(0,217,255,0.45)] dark:from-cyan-400 dark:via-sky-400 dark:to-blue-600 dark:text-[#030B18]"
                  : "text-ink-secondary hover:bg-surface-muted hover:text-ink-primary"
              } ${isMini ? "justify-center px-2" : ""}`}
            >
              <LayoutDashboard aria-hidden="true" className="h-4 w-4 shrink-0" />
              {!isMini && <span>Dashboard</span>}
            </Link>
          </div>

          {/* Expandable Core Modules Tree */}
          <nav aria-label="Domain modules navigation" className="space-y-1">
            {!isMini && (
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Core Modules
              </div>
            )}

            {ORDERED_MODULE_KEYS.map((moduleKey) => {
              const mod = MODULE_DESIGN_REGISTRY[moduleKey];
              const isModuleActive = pathname.startsWith(mod.workspaceHref);
              const isExpanded = expandedModules[moduleKey];
              const isEntitled = entitledSet.has(moduleKey);

              if (isMini) {
                return (
                  <Link
                    key={moduleKey}
                    href={mod.workspaceHref}
                    title={`${mod.name}${isEntitled ? "" : " (Locked)"}`}
                    className={`flex items-center justify-center rounded-xl p-2.5 transition ${
                      isModuleActive
                        ? "bg-accent/15 text-accent ring-1 ring-accent/35"
                        : "text-ink-secondary hover:bg-surface-muted hover:text-ink-primary"
                    }`}
                  >
                    <ModuleGlyph moduleKey={moduleKey} className="h-4 w-4" />
                  </Link>
                );
              }

              return (
                <div key={moduleKey} className="rounded-xl">
                  <div
                    className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                      isModuleActive
                        ? "bg-accent/12 text-ink-primary ring-1 ring-accent/30 dark:bg-cyan-400/12"
                        : "text-ink-secondary hover:bg-surface-muted/70 hover:text-ink-primary"
                    }`}
                  >
                    <Link
                      href={mod.workspaceHref}
                      onClick={() => setMobileDrawerOpen(false)}
                      className="flex min-w-0 flex-1 items-center gap-2.5"
                    >
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${mod.iconBoxClasses}`}
                      >
                        <ModuleGlyph moduleKey={moduleKey} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{mod.name}</span>
                      {!isEntitled && (
                        <span className="rounded-full border border-amber-600/40 bg-amber-500/12 px-1.5 py-0.2 text-[10px] font-bold text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/12 dark:text-amber-200">
                          Locked
                        </span>
                      )}
                    </Link>
                    <button
                      type="button"
                      aria-label={`Toggle ${mod.name} sub-navigation`}
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedModules((prev) => ({
                          ...prev,
                          [moduleKey]: !prev[moduleKey],
                        }))
                      }
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink-primary"
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {isExpanded && (
                    <ul className="ml-5 mt-1 space-y-0.5 border-l border-border-subtle pl-3">
                      {mod.subLinks.map((sub) => (
                        <li key={sub.href}>
                          <Link
                            href={sub.href}
                            onClick={() => setMobileDrawerOpen(false)}
                            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-ink-muted transition hover:bg-surface-muted/70 hover:text-ink-primary"
                          >
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${mod.dotClasses}`}
                            />
                            <span className="truncate">{sub.label}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Secondary Workspace & Governance Links */}
          <nav aria-label="Workspace and administration" className="space-y-1 border-t border-border-subtle/80 pt-4">
            {!isMini && (
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Workspace &amp; Governance
              </div>
            )}

            {[
              {
                label: "Admin Studio",
                href: "/dashboard/admin",
                icon: ShieldCheck,
                badge: isAdminOrOwner ? "RBAC" : undefined,
              },
              {
                label: "System Telemetry",
                href: "/status",
                icon: Activity,
              },
              {
                label: "Settings & Profile",
                href: "/dashboard/settings",
                icon: Settings,
              },
              {
                label: "Public Landing",
                href: "/",
                icon: HelpCircle,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isMini ? item.label : undefined}
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-accent/15 font-semibold text-accent dark:bg-cyan-400/15 dark:text-cyan-200"
                      : "text-ink-secondary hover:bg-surface-muted/70 hover:text-ink-primary"
                  } ${isMini ? "justify-center px-2" : ""}`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                    {!isMini && <span>{item.label}</span>}
                  </span>
                  {!isMini && item.badge && (
                    <span className="rounded-full border border-cyan-500/35 bg-cyan-500/12 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan-700 dark:text-cyan-300">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Plan / Entitlement Card (Matching Approved Dashboard Mockup Bottom-Left Card) */}
        {!isMini && (
          <div className="p-3">
            <div className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-blue-600/10 via-violet-600/10 to-cyan-500/10 p-3.5 dark:border-cyan-400/25 dark:from-[#0E2240] dark:via-[#161B3D] dark:to-[#09182E]">
              <div className="flex items-center gap-2">
                <Crown aria-hidden="true" className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                <span className="font-display text-xs font-bold text-ink-primary">
                  {profile.entitledModules.length === 4
                    ? "Scientist Shield Full Suite"
                    : "Scientist Shield Pro"}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-ink-secondary">
                {profile.entitledModules.length === 4
                  ? `All 4 domain schemas active for ${profile.tenant.name}.`
                  : `${profile.entitledModules.length}/4 modules active. Manage workspace entitlements & roles.`}
              </p>
              <Link
                href="/dashboard/settings"
                onClick={() => setMobileDrawerOpen(false)}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:brightness-110 dark:from-cyan-400 dark:to-blue-500 dark:text-[#030B18]"
              >
                <span>
                  {profile.entitledModules.length === 4 ? "Workspace Plan →" : "Inspect Plan →"}
                </span>
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink-primary ss-mesh-backdrop">
      <div className="flex min-h-screen">
        {/* Desktop Collapsible Sidebar */}
        <aside
          aria-label="Workspace sidebar"
          data-testid="workspace-sidebar"
          className={`sticky top-0 hidden h-screen shrink-0 border-r border-border-subtle/85 bg-secondary/90 backdrop-blur-xl transition-all duration-300 lg:block dark:border-cyan-400/15 dark:bg-[#051021]/92 ${
            collapsed ? "w-[78px]" : "w-[264px]"
          }`}
        >
          {renderSidebarContent(false)}
        </aside>

        {/* Mobile Navigation Slide-Over Drawer */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Mobile workspace navigation"
              data-testid="mobile-workspace-drawer"
              className="relative z-10 h-full w-[280px] max-w-[85vw] border-r border-border-subtle bg-surface dark:border-cyan-400/20 dark:bg-[#051021]"
            >
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header Bar (Matching Approved Dashboard Mockup Top Bar) */}
          <header className="sticky top-0 z-30 border-b border-border-subtle/80 bg-canvas/85 backdrop-blur-xl dark:border-cyan-400/15 dark:bg-[#040E1F]/85">
            <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
              {/* Left: Mobile Drawer Button + Universal Search Input */}
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <button
                  type="button"
                  aria-label="Open workspace menu"
                  data-testid="mobile-sidebar-trigger"
                  onClick={() => setMobileDrawerOpen(true)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink-primary lg:hidden dark:border-cyan-400/20 dark:bg-[#0A1A30]"
                >
                  <Menu aria-hidden="true" className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => openPalette()}
                  data-testid="universal-search-trigger"
                  className="flex h-10 w-full max-w-md items-center justify-between gap-2 rounded-full border border-border-strong/70 bg-surface/85 px-3.5 text-xs text-ink-muted shadow-sm transition hover:border-accent/55 hover:text-ink-primary dark:border-cyan-400/20 dark:bg-[#09192E]/90"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="truncate">
                      Search courses, tools, exercises, projects...
                    </span>
                  </span>
                  <kbd className="hidden shrink-0 rounded-md border border-border-subtle bg-surface-muted px-2 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary sm:inline-block dark:border-cyan-400/20 dark:bg-[#0D233D]">
                    Ctrl + K
                  </kbd>
                </button>
              </div>

              {/* Right: AI Assistant Pill + Notifications + Theme Switcher + User Profile Menu */}
              <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                <Link
                  href="/dashboard/ai"
                  data-testid="topbar-ai-assistant-btn"
                  className="hidden items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-500/20 md:inline-flex dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-200 dark:hover:bg-cyan-400/20"
                >
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>AI Assistant</span>
                </Link>

                {/* Notifications Popover */}
                <div ref={notifRef} className="relative">
                  <button
                    type="button"
                    aria-label="Workspace notifications"
                    aria-expanded={notificationsOpen}
                    data-testid="notifications-trigger"
                    onClick={() => setNotificationsOpen((prev) => !prev)}
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-secondary transition hover:border-accent/50 hover:text-ink-primary dark:border-cyan-400/20 dark:bg-[#0A1A30]"
                  >
                    <Bell aria-hidden="true" className="h-4 w-4" />
                    <span
                      aria-hidden="true"
                      className="absolute right-2 top-2 h-2 w-2 rounded-full bg-cyan-400 ring-2 ring-surface dark:ring-[#0A1A30]"
                    />
                  </button>

                  {notificationsOpen && (
                    <div
                      role="dialog"
                      aria-label="Workspace notifications"
                      className="absolute right-0 top-11 z-50 w-80 rounded-2xl border border-border-strong/80 bg-surface p-3 shadow-2xl dark:border-cyan-400/25 dark:bg-[#0B1D34]"
                    >
                      <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                        <span className="text-xs font-bold text-ink-primary">
                          Workspace Activity
                        </span>
                        <span className="font-mono text-[10px] text-ink-muted">
                          {profile.tenant.slug}
                        </span>
                      </div>
                      <ul className="mt-2 space-y-2">
                        {notifications.map((item) => (
                          <li key={item.id}>
                            <Link
                              href={item.href}
                              onClick={() => setNotificationsOpen(false)}
                              className="block rounded-xl border border-border-subtle/70 bg-surface-muted/60 p-2.5 transition hover:border-accent/45 dark:bg-[#071426]/80"
                            >
                              <div className="text-xs font-semibold text-ink-primary">
                                {item.title}
                              </div>
                              <div className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                                {item.body}
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="hidden sm:block">
                  <ThemeToggle compact />
                </div>

                {/* User Profile Dropdown */}
                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    data-testid="user-profile-trigger"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2.5 rounded-full border border-border-subtle bg-surface/90 py-1 pl-1.5 pr-3 text-left transition hover:border-accent/50 dark:border-cyan-400/20 dark:bg-[#0A1A30]"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-xs font-bold text-white dark:from-cyan-400 dark:to-blue-600 dark:text-[#030B18]"
                    >
                      {initials}
                    </span>
                    <span className="sr-only sm:hidden">
                      {profile.displayName} account menu
                    </span>
                    <span className="hidden max-w-[120px] flex-col leading-tight sm:flex">
                      <span className="truncate text-xs font-bold text-ink-primary">
                        {profile.displayName}
                      </span>
                      <span className="truncate text-[10px] font-medium text-accent">
                        {planBadgeLabel}
                      </span>
                    </span>
                    <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted" />
                  </button>

                  {userMenuOpen && (
                    <div
                      role="menu"
                      data-testid="user-profile-dropdown"
                      className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-border-strong/80 bg-surface p-2 text-xs shadow-2xl dark:border-cyan-400/25 dark:bg-[#0B1D34]"
                    >
                      <div className="border-b border-border-subtle px-3 py-2.5">
                        <div className="truncate font-bold text-ink-primary">
                          {profile.displayName}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-ink-muted">
                          {profile.email}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <span className="rounded-md border border-accent/35 bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                            {profile.role}
                          </span>
                          <span className="rounded-md border border-border-subtle bg-surface-muted px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                            {profile.tenant.slug}
                          </span>
                        </div>
                      </div>

                      <div className="py-1 sm:hidden">
                        <div className="px-3 py-1.5">
                          <ThemeToggle compact />
                        </div>
                      </div>

                      <div className="space-y-0.5 py-1">
                        <Link
                          href="/dashboard/settings"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-ink-secondary transition hover:bg-surface-muted hover:text-ink-primary"
                        >
                          <User aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Profile &amp; Account Settings</span>
                        </Link>
                        {isAdminOrOwner && (
                          <Link
                            href="/dashboard/admin"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-ink-secondary transition hover:bg-surface-muted hover:text-ink-primary"
                          >
                            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Admin Panel &amp; Studio</span>
                          </Link>
                        )}
                        <button
                          type="button"
                          role="menuitem"
                          disabled={rotatingToken}
                          onClick={() => void handleRotateTokens()}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-ink-secondary transition hover:bg-surface-muted hover:text-ink-primary disabled:opacity-50"
                        >
                          <RefreshCw
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 ${rotatingToken ? "animate-spin" : ""}`}
                          />
                          <span>{rotatingToken ? "Rotating Session..." : "Rotate JWT Session"}</span>
                        </button>
                      </div>

                      <div className="border-t border-border-subtle pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          disabled={signingOut}
                          onClick={() => void handleLogout()}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
                        >
                          <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Main Workspace Content */}
          <main
            id="main-content"
            className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-7"
          >
            {breadcrumbs && breadcrumbs.length > 0 && (
              <div className="mb-4">
                <Breadcrumbs items={breadcrumbs} />
              </div>
            )}

            {bannerMessage && (
              <div
                role="status"
                className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-400/35 dark:text-emerald-200"
              >
                <span>{bannerMessage}</span>
                <button
                  type="button"
                  aria-label="Dismiss notice"
                  onClick={() => setBannerMessage(null)}
                  className="text-current opacity-75 hover:opacity-100"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
