"use client";

import { LoginRequestSchema } from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  AuthApiClientError,
  loginWithApi,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="text-xs font-medium text-slate-600 transition hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300"
        >
          &larr; System Status
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-sky-600/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-700 dark:border-sky-500/30 dark:text-sky-300">
            core • Identity Gateway
          </span>
          <ThemeToggle />
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200/90 bg-white/95 p-8 shadow-xl shadow-slate-200/70 dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-2xl">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Sign in to ScientistShield
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Authenticate against{" "}
          <code className="font-mono text-xs text-sky-700 dark:text-sky-300">
            /api/v1/auth/login
          </code>{" "}
          to access your workspace and entitled domain modules.
        </p>

        {/* Quick-fill seeded accounts */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Seeded Demo Accounts
            </span>
            <span className="font-mono text-[11px] text-slate-500">pnpm db:seed</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemoAccount("admin")}
              className="rounded-lg border border-emerald-600/30 bg-emerald-500/10 px-3 py-2 text-left transition hover:bg-emerald-500/20 dark:border-emerald-500/30"
            >
              <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Demo Admin
              </div>
              <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                4 / 4 modules unlocked
              </div>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("member")}
              className="rounded-lg border border-sky-600/30 bg-sky-500/10 px-3 py-2 text-left transition hover:bg-sky-500/20 dark:border-sky-500/30"
            >
              <div className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                Demo Member
              </div>
              <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                2 unlocked • 2 locked
              </div>
            </button>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-500/35 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Work Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@scientistshield.local"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || checkingExisting}
            className="mt-2 w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:shadow-none dark:hover:bg-sky-400"
          >
            {isSubmitting ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 border-t border-slate-200 pt-5 text-center text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          Need a new workspace?{" "}
          <Link
            href="/register"
            className="font-semibold text-sky-700 hover:text-sky-600 dark:text-sky-300 dark:hover:text-sky-200"
          >
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
}
