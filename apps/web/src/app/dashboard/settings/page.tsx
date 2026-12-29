"use client";

import { SAAS_MODULES } from "@repo/contracts";
import {
  Bell,
  KeyRound,
  LogOut,
  Palette,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Badge,
  Button,
  GlassPanel,
  NoticeBanner,
  SegmentedTabs,
  Skeleton,
} from "@/components/ui/primitives";
import { logoutWithApi, readStoredSession, refreshWithApi } from "@/lib/auth-api";
import { MODULE_DESIGN_REGISTRY } from "@/lib/design-tokens";
import { useWorkspaceSession } from "@/lib/use-workspace-session";

type SettingsTab = "profile" | "security" | "preferences" | "notifications";

interface LocalWorkspacePrefs {
  defaultReaderLanguage: "en" | "hi";
  practiceReminders: boolean;
  securityAlerts: boolean;
  ragIngestionAlerts: boolean;
}

const DEFAULT_PREFS: LocalWorkspacePrefs = {
  defaultReaderLanguage: "en",
  practiceReminders: true,
  securityAlerts: true,
  ragIngestionAlerts: true,
};

export default function AccountSettingsPage() {
  const router = useRouter();
  const { profile, setProfile, loading, error, reloadSession } = useWorkspaceSession();

  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [rotating, setRotating] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);
  const [refreshExpiresAt, setRefreshExpiresAt] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<LocalWorkspacePrefs>(DEFAULT_PREFS);
  const [prefsSavedNotice, setPrefsSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    const stored = readStoredSession();
    setRefreshExpiresAt(stored?.refreshExpiresAt ?? null);
  }, []);

  useEffect(() => {
    if (!profile) return;
    try {
      const raw = window.localStorage.getItem(`scientistshield.prefs.${profile.id}`);
      if (raw) {
        setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<LocalWorkspacePrefs>) });
      }
    } catch {
      // Ignore storage errors
    }
  }, [profile]);

  function updatePrefs(patch: Partial<LocalWorkspacePrefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (profile) {
      try {
        window.localStorage.setItem(`scientistshield.prefs.${profile.id}`, JSON.stringify(next));
        setPrefsSavedNotice("Preferences saved locally to your workspace profile.");
      } catch {
        // Ignore storage errors
      }
    }
  }

  async function handleRotateTokens() {
    const stored = readStoredSession();
    if (!stored?.refreshToken) {
      router.replace("/login");
      return;
    }
    setRotating(true);
    setSecurityNotice(null);
    try {
      const rotated = await refreshWithApi(stored.refreshToken);
      setProfile(rotated.user);
      setRefreshExpiresAt(rotated.refreshExpiresAt);
      setSecurityNotice(
        `Rotated JWT access & refresh token pair at ${new Date().toLocaleTimeString()}. Previous refresh token revoked in core.RefreshToken.`,
      );
    } catch {
      router.replace("/login");
    } finally {
      setRotating(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await logoutWithApi();
    } finally {
      router.replace("/login");
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-80 w-full" />
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <GlassPanel elevated>
          <h1 className="font-display text-lg font-bold text-ink-primary">Settings Unavailable</h1>
          <p className="mt-2 text-xs text-ink-secondary">{error ?? "Session unavailable."}</p>
          <div className="mt-5 flex items-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => void reloadSession()}>
              Retry
            </Button>
            <Link href="/login" className="ss-btn-primary px-4 py-2 text-xs">
              Sign In
            </Link>
            <ThemeToggle compact />
          </div>
        </GlassPanel>
      </main>
    );
  }

  return (
    <AppShell
      profile={profile}
      onProfileRefreshed={setProfile}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Account & Settings" },
      ]}
    >
      <div className="space-y-6">
        {/* Header */}
        <GlassPanel className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{profile.role}</Badge>
              <Badge tone="success" dot>
                {profile.status}
              </Badge>
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-primary">
              Account, Security &amp; Workspace Preferences
            </h1>
            <p className="mt-1 text-xs text-ink-secondary">
              Inspect your <code className="font-mono">core.User</code> identity, tenant
              entitlements, rotating JWT sessions, and global theme settings.
            </p>
          </div>

          <SegmentedTabs<SettingsTab>
            label="Account settings tabs"
            activeKey={activeTab}
            onChange={setActiveTab}
            tabs={[
              { key: "profile", label: "Profile & Plan" },
              { key: "security", label: "Security & JWT" },
              { key: "preferences", label: "Theme & Appearance" },
              { key: "notifications", label: "Notifications" },
            ]}
          />
        </GlassPanel>

        {/* 1. PROFILE & MODULE ENTITLEMENTS */}
        {activeTab === "profile" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <GlassPanel className="space-y-4 lg:col-span-5">
              <div className="flex items-center gap-2">
                <User aria-hidden="true" className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-bold text-ink-primary">
                  User &amp; Tenant Identity
                </h2>
              </div>

              <dl className="space-y-3 text-xs">
                <div className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3 dark:bg-[#071426]">
                  <dt className="text-ink-muted">Display Name</dt>
                  <dd className="mt-0.5 text-sm font-bold text-ink-primary">
                    {profile.displayName}
                  </dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3 dark:bg-[#071426]">
                  <dt className="text-ink-muted">Work Email</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-ink-primary">
                    {profile.email}
                  </dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3 dark:bg-[#071426]">
                  <dt className="text-ink-muted">Tenant Workspace</dt>
                  <dd className="mt-0.5 font-semibold text-ink-primary">
                    {profile.tenant.name}{" "}
                    <span className="font-mono text-ink-muted">({profile.tenant.slug})</span>
                  </dd>
                </div>
                <div className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3 dark:bg-[#071426]">
                  <dt className="text-ink-muted">User UUID (core.User)</dt>
                  <dd className="mt-0.5 break-all font-mono text-[11px] text-ink-secondary">
                    {profile.id}
                  </dd>
                </div>
              </dl>
            </GlassPanel>

            <GlassPanel className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck aria-hidden="true" className="h-4 w-4 text-emerald-500" />
                  <h2 className="font-display text-base font-bold text-ink-primary">
                    Subscription &amp; Module Entitlements
                  </h2>
                </div>
                {profile.subscription && (
                  <Badge tone="accent">
                    {profile.subscription.plan} • {profile.subscription.status}
                  </Badge>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {SAAS_MODULES.map((modKey) => {
                  const mod = MODULE_DESIGN_REGISTRY[modKey];
                  const ent = profile.entitlements.find((e) => e.moduleKey === modKey);
                  const unlocked = ent?.enabled ?? false;
                  return (
                    <div
                      key={modKey}
                      className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 dark:bg-[#071426]/85"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-ink-primary">
                            {mod.name}
                          </h3>
                          <Badge tone={unlocked ? "success" : "warning"} dot>
                            {unlocked ? "Unlocked" : "Locked"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-secondary">{mod.tagline}</p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2.5 text-[11px]">
                        <span className="font-mono text-ink-muted">
                          {ent ? `${ent.source}` : "NONE"}
                        </span>
                        <Link
                          href={mod.workspaceHref}
                          className="font-semibold text-accent hover:underline"
                        >
                          {unlocked ? "Open →" : "Inspect →"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassPanel>
          </div>
        )}

        {/* 2. SECURITY & JWT TOKEN ROTATION */}
        {activeTab === "security" && (
          <GlassPanel className="max-w-3xl space-y-5">
            <div className="flex items-center gap-2">
              <KeyRound aria-hidden="true" className="h-4 w-4 text-accent" />
              <h2 className="font-display text-base font-bold text-ink-primary">
                Session Security &amp; Refresh Token Rotation
              </h2>
            </div>

            <p className="text-xs leading-relaxed text-ink-secondary">
              Scientist Shield uses short-lived Bearer JWT access tokens paired with single-use
              refresh token families stored in <code className="font-mono">core.RefreshToken</code>.
              Rotating your session immediately revokes the prior refresh token.
            </p>

            {securityNotice && <NoticeBanner tone="success">{securityNotice}</NoticeBanner>}

            <dl className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3.5 dark:bg-[#071426]">
                <dt className="text-ink-muted">Assigned RBAC Roles</dt>
                <dd className="mt-1 font-mono font-bold text-ink-primary">
                  {profile.roles.join(", ")}
                </dd>
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface-muted/60 p-3.5 dark:bg-[#071426]">
                <dt className="text-ink-muted">Refresh Token Expiry</dt>
                <dd className="mt-1 font-mono font-semibold text-ink-primary">
                  {refreshExpiresAt ? new Date(refreshExpiresAt).toLocaleString() : "Active Session"}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                variant="secondary"
                loading={rotating}
                onClick={() => void handleRotateTokens()}
                leftIcon={<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
              >
                {rotating ? "Rotating Tokens..." : "Rotate Session Token Pair"}
              </Button>

              <Button
                variant="danger"
                loading={signingOut}
                onClick={() => void handleSignOut()}
                leftIcon={<LogOut aria-hidden="true" className="h-3.5 w-3.5" />}
              >
                {signingOut ? "Signing out..." : "Revoke & Sign Out"}
              </Button>
            </div>
          </GlassPanel>
        )}

        {/* 3. THEME & APPEARANCE PREFERENCES */}
        {activeTab === "preferences" && (
          <GlassPanel className="max-w-3xl space-y-6">
            <div className="flex items-center gap-2">
              <Palette aria-hidden="true" className="h-4 w-4 text-accent" />
              <h2 className="font-display text-base font-bold text-ink-primary">
                Global Theme &amp; Studio Appearance
              </h2>
            </div>

            {prefsSavedNotice && <NoticeBanner tone="success">{prefsSavedNotice}</NoticeBanner>}

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 sm:flex-row sm:items-center dark:bg-[#071426]">
              <div>
                <h3 className="text-sm font-bold text-ink-primary">Color Theme Mode</h3>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Choose Light Mode, Dark Mode, or System Default with zero flash on load.
                </p>
              </div>
              <ThemeToggle />
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 sm:flex-row sm:items-center dark:bg-[#071426]">
              <div>
                <h3 className="text-sm font-bold text-ink-primary">
                  Preferred Fitness Reader Study Language
                </h3>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Default language inside the Kindle + Speechify bilingual study reader.
                </p>
              </div>
              <div className="inline-flex rounded-full border border-border-subtle bg-surface p-1 text-xs font-semibold">
                {(
                  [
                    { key: "en" as const, label: "English" },
                    { key: "hi" as const, label: "हिन्दी (Hindi)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updatePrefs({ defaultReaderLanguage: opt.key })}
                    className={`rounded-full px-3.5 py-1.5 transition ${
                      prefs.defaultReaderLanguage === opt.key
                        ? "bg-accent text-white dark:text-[#030B18]"
                        : "text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </GlassPanel>
        )}

        {/* 4. NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <GlassPanel className="max-w-3xl space-y-4">
            <div className="flex items-center gap-2">
              <Bell aria-hidden="true" className="h-4 w-4 text-accent" />
              <h2 className="font-display text-base font-bold text-ink-primary">
                Workspace Notification Controls
              </h2>
            </div>

            {prefsSavedNotice && <NoticeBanner tone="success">{prefsSavedNotice}</NoticeBanner>}

            {(
              [
                {
                  key: "practiceReminders" as const,
                  title: "Daily Practice & Streak Milestones",
                  desc: "Surface Yoga, Calisthenics, and DSA focus reminders inside your workspace.",
                },
                {
                  key: "ragIngestionAlerts" as const,
                  title: "Knowledge RAG Corpus Indexing Alerts",
                  desc: "Notify when MinIO uploads complete 1536-dim pgvector embedding indexing.",
                },
                {
                  key: "securityAlerts" as const,
                  title: "Session & Entitlement Security Notices",
                  desc: "Display JWT token rotation confirmations and RBAC entitlement notices.",
                },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 dark:bg-[#071426]"
              >
                <div>
                  <div className="text-xs font-bold text-ink-primary">{item.title}</div>
                  <div className="mt-0.5 text-[11px] text-ink-secondary">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => updatePrefs({ [item.key]: e.target.checked })}
                  className="h-4 w-4 rounded border-border-strong accent-cyan-500"
                />
              </label>
            ))}
          </GlassPanel>
        )}
      </div>
    </AppShell>
  );
}
