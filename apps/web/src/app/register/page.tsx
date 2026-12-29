"use client";

import { RegisterRequestSchema } from "@repo/contracts";
import { ArrowRight, Building2, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { Badge, Button, GlassPanel, InputField, NoticeBanner } from "@/components/ui/primitives";
import {
  AuthApiClientError,
  registerWithApi,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    resolveAuthenticatedSession()
      .then((existing) => {
        if (active && existing) {
          router.replace("/dashboard");
        }
      })
      .catch(() => {
        // Ignore network errors on initial check
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const candidate = {
      displayName,
      email,
      password,
      ...(workspaceName.trim().length > 0 ? { workspaceName: workspaceName.trim() } : {}),
    };

    const parsed = RegisterRequestSchema.safeParse(candidate);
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
      await registerWithApi(parsed.data);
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
            : "Unable to reach the registration gateway. Ensure apps/api is running.",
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
          {/* Left Workspace Provisioning Benefits */}
          <div className="hidden space-y-5 lg:col-span-5 lg:block">
            <Badge tone="fitness" dot>
              core • Tenant Provisioning
            </Badge>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-primary">
              Start Your Scientist Shield Journey
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Create your isolated tenant workspace in seconds with instant access to structured
              Fitness &amp; Programming modules and OWNER RBAC governance.
            </p>

            <ul className="space-y-3 pt-2 text-xs text-ink-secondary">
              {[
                "Dedicated core.Tenant workspace isolation",
                "OWNER RBAC role assigned automatically",
                "Instant access to 36 Yoga & Calisthenics guided lessons",
                "Bilingual Kindle + Speechify reader & 3-mode anatomy visualizer",
              ].map((benefit) => (
                <li key={benefit} className="flex items-center gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Registration Card */}
          <div className="lg:col-span-7">
            <GlassPanel elevated className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink-primary">
                    Create Your Workspace
                  </h2>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Provisions <code className="font-mono text-accent">OWNER</code> role + Free
                    tier (<code className="font-mono">fitness</code> &amp;{" "}
                    <code className="font-mono">programming</code>).
                  </p>
                </div>
                <Badge tone="success">Free Forever Tier</Badge>
              </div>

              {formError && (
                <div className="mt-5">
                  <NoticeBanner tone="danger">{formError}</NoticeBanner>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <InputField
                  id="displayName"
                  name="displayName"
                  type="text"
                  autoComplete="name"
                  label="Full Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Dr. Ada Lovelace"
                  error={fieldErrors.displayName}
                  leftIcon={<User aria-hidden="true" className="h-4 w-4" />}
                />

                <InputField
                  id="workspaceName"
                  name="workspaceName"
                  type="text"
                  label="Workspace / Organization Name (optional)"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="Analytical Engine Research"
                  error={fieldErrors.workspaceName}
                  leftIcon={<Building2 aria-hidden="true" className="h-4 w-4" />}
                />

                <InputField
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  label="Work Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ada@analytical.org"
                  error={fieldErrors.email}
                  leftIcon={<Mail aria-hidden="true" className="h-4 w-4" />}
                />

                <InputField
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 chars, upper, lower & number"
                  error={fieldErrors.password}
                  hint="Must contain at least 8 characters with uppercase, lowercase, and a number."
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
                  data-testid="register-submit-btn"
                  rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
                  className="mt-2 w-full"
                >
                  {isSubmitting ? "Provisioning Workspace..." : "Create Account & Continue"}
                </Button>
              </form>

              <p className="mt-6 border-t border-border-subtle pt-5 text-center text-xs text-ink-secondary">
                Already have an account?{" "}
                <Link href="/login" className="font-bold text-accent hover:underline">
                  Sign In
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
