"use client";

import { LoginRequestSchema } from "@repo/contracts";
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Badge, Button, GlassPanel, InputField, NoticeBanner } from "@/components/ui/primitives";
import {
  AuthApiClientError,
  loginWithApi,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);

  useEffect(() => {
    let active = true;
    resolveAuthenticatedSession()
      .then((existing) => {
        if (active && existing) {
          router.replace("/dashboard");
        }
      })
      .catch(() => {
        // Ignore network errors while checking pre-existing session on login screen
      })
      .finally(() => {
        if (active) {
          setCheckingExisting(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  function fillDemoAccount(role: "admin" | "member"): void {
    setFieldErrors({});
    setFormError(null);
    if (role === "admin") {
      setEmail("admin@scientistshield.local");
      setPassword("AdminPassword123!");
    } else {
      setEmail("member@scientistshield.local");
      setPassword("MemberPassword123!");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = LoginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await loginWithApi(parsed.data);
      router.push("/dashboard");
    } catch (error) {
      if (error instanceof AuthApiClientError) {
        setFormError(error.message);
        if (error.details) {
          const nextErrors: Record<string, string> = {};
          for (const detail of error.details) {
            if (detail.field && !nextErrors[detail.field]) {
              nextErrors[detail.field] = detail.issue;
            }
          }
          setFieldErrors(nextErrors);
        }
      } else {
        setFormError(
          error instanceof Error
            ? error.message
            : "Unable to reach the authentication gateway. Ensure apps/api is running.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary ss-mesh-backdrop">
      <PublicNavbar />

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="grid w-full items-center gap-8 lg:grid-cols-12">
          {/* Left Context & Security Highlights */}
          <div className="hidden space-y-5 lg:col-span-5 lg:block">
            <Badge tone="accent" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
              core • Identity &amp; RBAC Gateway
            </Badge>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-primary">
              Welcome Back to Scientist Shield
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Sign in to access your personalized Bento workspace, bilingual Fitness Studio,
              Programming tracks, grounded AI Knowledge RAG, and Robotics labs.
            </p>

            <div className="space-y-3 pt-2 text-xs text-ink-secondary">
              <div className="flex items-start gap-2.5 rounded-2xl border border-border-subtle bg-surface/75 p-3.5 dark:bg-[#091A2F]/80">
                <KeyRound aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div>
                  <strong className="text-ink-primary">Rotating JWT Refresh Families</strong>
                  <p className="mt-0.5 text-ink-muted">
                    Short-lived access tokens automatically rotate against{" "}
                    <code className="font-mono">/api/v1/auth/refresh</code>.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-border-subtle bg-surface/75 p-3.5 dark:bg-[#091A2F]/80">
                <Sparkles aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <div>
                  <strong className="text-ink-primary">Per-Module Entitlement Guards</strong>
                  <p className="mt-0.5 text-ink-muted">
                    Test full 4-module Admin access or 2-module Free-tier Member isolation in one
                    click.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Glassmorphic Authentication Card */}
          <div className="lg:col-span-7">
            <GlassPanel elevated className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-primary">
                    Sign In to Workspace
                  </h2>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Authenticated via{" "}
                    <code className="font-mono text-accent">/api/v1/auth/login</code>
                  </p>
                </div>
                <Badge tone="accent">core.User</Badge>
              </div>

              {/* Quick-fill Seeded Demo Accounts */}
              <div className="mt-5 rounded-2xl border border-border-subtle bg-surface-muted/70 p-3.5 dark:border-cyan-400/15 dark:bg-[#071426]/90">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Seeded Demo Accounts
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">pnpm db:seed</span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="demo-admin-fill-btn"
                    onClick={() => fillDemoAccount("admin")}
                    className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-left transition hover:bg-emerald-500/20"
                  >
                    <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      Demo Admin (Pro / Full)
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-secondary">
                      4 / 4 modules unlocked • ADMIN role
                    </div>
                  </button>
                  <button
                    type="button"
                    data-testid="demo-member-fill-btn"
                    onClick={() => fillDemoAccount("member")}
                    className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-3.5 py-2.5 text-left transition hover:bg-sky-500/20 dark:border-cyan-400/35 dark:bg-cyan-400/10"
                  >
                    <div className="text-xs font-bold text-sky-800 dark:text-cyan-300">
                      Demo Member (Free Tier)
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-secondary">
                      2 unlocked • 2 locked (AI &amp; Robotics)
                    </div>
                  </button>
                </div>
              </div>

              {formError && (
                <div className="mt-5">
                  <NoticeBanner tone="danger">{formError}</NoticeBanner>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <InputField
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  label="Work Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@scientistshield.local"
                  error={fieldErrors.email}
                  leftIcon={<Mail aria-hidden="true" className="h-4 w-4" />}
                />

                <InputField
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  error={fieldErrors.password}
                  leftIcon={<Lock aria-hidden="true" className="h-4 w-4" />}
                  rightSlot={
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:text-ink-primary"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <Eye aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  }
                />

                <Button
                  type="submit"
                  size="lg"
                  loading={isSubmitting}
                  disabled={checkingExisting}
                  data-testid="login-submit-btn"
                  rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
                  className="mt-2 w-full"
                >
                  {isSubmitting ? "Authenticating..." : "Sign In"}
                </Button>
              </form>

              <p className="mt-6 border-t border-border-subtle pt-5 text-center text-xs text-ink-secondary">
                Need a new isolated workspace?{" "}
                <Link href="/register" className="font-bold text-accent hover:underline">
                  Create Free Account
                </Link>
              </p>
            </GlassPanel>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
