"use client";

import { AlertTriangle, CheckCircle2, ChevronRight, Info, Loader2, X } from "lucide-react";
import Link from "next/link";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useEffect,
} from "react";

/**
 * ============================================================================
 * SCIENTIST SHIELD — REUSABLE GLASSMORPHIC UI COMPONENT LIBRARY
 * ============================================================================
 * Standardized, accessible (WCAG 2.2 AA), theme-adaptive primitives for:
 * Buttons, Glass Panels, Bento Grids, Badges, Inputs, Selects, Textareas,
 * Tabs, Breadcrumbs, Progress Rings, Bar Charts, Data Tables, Pagination,
 * Skeletons, Empty/Error States, Dialogs, Confirmation Modals, and Drawers.
 */

// ----------------------------------------------------------------------------
// 1. Button
// ----------------------------------------------------------------------------
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "ss-btn-primary",
  secondary: "ss-btn-secondary",
  outline:
    "inline-flex items-center justify-center gap-2 rounded-full border border-border-strong bg-surface/80 text-ink-primary transition hover:border-accent hover:bg-accent/10",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-full text-ink-secondary transition hover:bg-surface-muted hover:text-ink-primary",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/12 text-rose-700 transition hover:bg-rose-500/20 dark:border-rose-400/40 dark:text-rose-200",
};

const BUTTON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[34px] px-3.5 py-1.5 text-xs font-semibold",
  md: "min-h-[40px] px-5 py-2 text-xs sm:text-sm font-semibold",
  lg: "min-h-[46px] px-6 py-3 text-sm font-bold",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${BUTTON_VARIANT_CLASSES[variant]} ${BUTTON_SIZE_CLASSES[size]} whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-55 ${className}`}
      {...rest}
    >
      {loading ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}

// ----------------------------------------------------------------------------
// 2. Glass Panel & Bento Grid Primitives
// ----------------------------------------------------------------------------
export function BentoGrid({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`grid gap-4 sm:gap-5 ${className}`}>{children}</div>;
}

export function GlassPanel({
  children,
  elevated = false,
  interactive = false,
  className = "",
  as: Component = "section",
  ...rest
}: {
  children: ReactNode;
  elevated?: boolean;
  interactive?: boolean;
  className?: string;
  as?: "section" | "article" | "div" | "aside";
  "aria-label"?: string;
  "data-testid"?: string;
}) {
  const baseClass = elevated ? "ss-glass-elevated" : "ss-bento-card";
  const hoverClass = interactive ? "ss-bento-card-interactive" : "";
  return (
    <Component
      className={`rounded-bento p-5 sm:p-6 ${baseClass} ${hoverClass} ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}

// ----------------------------------------------------------------------------
// 3. Semantic Badge (Non-color indicator support for WCAG 2.2 AA)
// ----------------------------------------------------------------------------
export type BadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "fitness"
  | "programming"
  | "ai"
  | "robotics";

const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    "border-border-strong/70 bg-surface-muted/90 text-ink-secondary",
  accent:
    "border-blue-500/35 bg-blue-500/10 text-blue-800 dark:border-cyan-400/35 dark:bg-cyan-400/12 dark:text-cyan-200",
  success:
    "border-emerald-600/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200",
  warning:
    "border-amber-600/35 bg-amber-500/12 text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200",
  danger:
    "border-rose-600/35 bg-rose-500/12 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200",
  fitness:
    "border-emerald-600/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200",
  programming:
    "border-violet-600/35 bg-violet-500/12 text-violet-800 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200",
  ai:
    "border-sky-600/35 bg-sky-500/12 text-sky-800 dark:border-cyan-400/35 dark:bg-cyan-500/15 dark:text-cyan-200",
  robotics:
    "border-amber-600/35 bg-amber-500/12 text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200",
};

export function Badge({
  tone = "neutral",
  dot = false,
  icon,
  children,
  className = "",
}: {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${BADGE_TONE_CLASSES[tone]} ${className}`}
    >
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {icon}
      <span>{children}</span>
    </span>
  );
}

// ----------------------------------------------------------------------------
// 4. Accessible Form Controls (InputField, SelectField, TextareaField)
// ----------------------------------------------------------------------------
const CONTROL_BASE_CLASSES =
  "w-full rounded-xl border border-border-strong/80 bg-surface px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted/80 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:bg-[#071426]/90";

export interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export function InputField({
  id,
  label,
  hint,
  error,
  leftIcon,
  rightSlot,
  className = "",
  ...rest
}: InputFieldProps) {
  const errorId = id && error ? `${id}-error` : undefined;
  const hintId = id && hint && !error ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-ink-secondary">
        {label}
      </label>
      <div className="relative mt-1.5">
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-muted">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId ?? hintId}
          className={`${CONTROL_BASE_CLASSES} ${leftIcon ? "pl-10" : ""} ${rightSlot ? "pr-10" : ""} ${
            error ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/30" : ""
          } ${className}`}
          {...rest}
        />
        {rightSlot && (
          <span className="absolute inset-y-0 right-3 flex items-center">{rightSlot}</span>
        )}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1.5 text-[11px] text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
}

export function SelectField({ id, label, error, children, className = "", ...rest }: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-ink-secondary">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        className={`mt-1.5 ${CONTROL_BASE_CLASSES} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

export interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

export function TextareaField({
  id,
  label,
  error,
  hint,
  className = "",
  ...rest
}: TextareaFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-ink-secondary">
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        className={`mt-1.5 ${CONTROL_BASE_CLASSES} ${className}`}
        {...rest}
      />
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px] text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

// ----------------------------------------------------------------------------
// 5. Breadcrumbs & Segmented Tabs
// ----------------------------------------------------------------------------
export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="font-medium text-ink-secondary transition hover:text-accent"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current={isLast ? "page" : undefined} className="font-semibold text-ink-primary">
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function SegmentedTabs<T extends string>({
  label,
  tabs,
  activeKey,
  onChange,
}: {
  label: string;
  tabs: ReadonlyArray<{ key: T; label: string; badge?: string | number; testId?: string }>;
  activeKey: T;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border-subtle bg-surface-muted/90 p-1 dark:border-cyan-400/15 dark:bg-[#071426]"
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-testid={tab.testId}
            onClick={() => onChange(tab.key)}
            className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              isActive
                ? "bg-accent text-white shadow-sm dark:bg-gradient-to-r dark:from-cyan-400 dark:to-blue-500 dark:text-[#030B18]"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  isActive
                    ? "bg-black/15 text-current"
                    : "bg-surface text-ink-muted"
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ----------------------------------------------------------------------------
// 6. Progress Bar, Donut Ring, Semi-Arc Gauge, and Weekly Bar Chart
// ----------------------------------------------------------------------------
export function ProgressBar({
  value,
  label,
  barClassName = "bg-gradient-to-r from-cyan-400 to-blue-500",
  showValue = false,
}: {
  value: number;
  label: string;
  barClassName?: string;
  showValue?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full">
      {showValue && (
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="font-medium text-ink-secondary">{label}</span>
          <span className="font-mono font-semibold text-ink-primary">{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-[#071426]"
      >
        <div
          style={{ width: `${clamped}%` }}
          className={`h-full rounded-full transition-all duration-500 ${barClassName}`}
        />
      </div>
    </div>
  );
}

export function DonutProgressChart({
  percent,
  centerLabel,
  subLabel,
  size = 124,
}: {
  percent: number;
  centerLabel: string;
  subLabel: string;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      role="img"
      aria-label={`${subLabel}: ${centerLabel}`}
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id="ssDonutGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="55%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-[#08182E]"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#ssDonutGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-xl font-extrabold text-ink-primary">{centerLabel}</span>
        <span className="text-[10px] font-medium text-ink-muted">{subLabel}</span>
      </div>
    </div>
  );
}

export function ActivityBarChart({
  bars,
  unit = "min",
}: {
  bars: ReadonlyArray<{ label: string; value: number; isToday?: boolean }>;
  unit?: string;
}) {
  const maxVal = Math.max(30, ...bars.map((b) => b.value));
  return (
    <div
      role="img"
      aria-label={`Weekly activity bar chart: ${bars
        .map((b) => `${b.label} ${b.value} ${unit}`)
        .join(", ")}`}
      className="flex h-36 items-end justify-between gap-2 pt-4"
    >
      {bars.map((bar) => {
        const heightPct = bar.value === 0 ? 8 : Math.max(14, Math.round((bar.value / maxVal) * 100));
        return (
          <div key={bar.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <div className="relative flex h-full w-full max-w-[28px] items-end rounded-lg bg-slate-200/70 p-0.5 dark:bg-[#071426]">
              <div
                style={{ height: `${heightPct}%` }}
                title={`${bar.label}: ${bar.value} ${unit}`}
                className={`w-full rounded-md transition-all duration-500 ${
                  bar.value > 0
                    ? "bg-gradient-to-t from-blue-600 via-cyan-400 to-teal-300 shadow-[0_0_12px_rgba(0,217,255,0.3)]"
                    : bar.isToday
                      ? "bg-cyan-500/35"
                      : "bg-slate-300/60 dark:bg-slate-800/80"
                }`}
              />
            </div>
            <span
              className={`text-[11px] font-medium ${
                bar.isToday ? "font-bold text-accent" : "text-ink-muted"
              }`}
            >
              {bar.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ----------------------------------------------------------------------------
// 7. Skeleton, EmptyState, ErrorState & NoticeCallout
// ----------------------------------------------------------------------------
export function Skeleton({ className = "h-5 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-[#102640] ${className}`}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong/70 bg-surface-muted/50 px-6 py-10 text-center">
      {icon && (
        <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-border-subtle bg-surface text-accent">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-bold text-ink-primary">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function NoticeBanner({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  title?: string;
  children: ReactNode;
}) {
  const styles = {
    info: "border-sky-500/35 bg-sky-500/10 text-sky-950 dark:border-cyan-400/30 dark:bg-cyan-950/30 dark:text-cyan-100",
    success:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-950 dark:border-emerald-400/30 dark:bg-emerald-950/35 dark:text-emerald-100",
    warning:
      "border-amber-500/40 bg-amber-500/10 text-amber-950 dark:border-amber-400/35 dark:bg-amber-950/35 dark:text-amber-100",
    danger:
      "border-rose-500/40 bg-rose-500/10 text-rose-950 dark:border-rose-400/35 dark:bg-rose-950/35 dark:text-rose-100",
  }[tone];

  const Icon =
    tone === "success"
      ? CheckCircle2
      : tone === "warning" || tone === "danger"
        ? AlertTriangle
        : Info;

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-2xl border p-4 text-xs ${styles}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        <div className={title ? "mt-1 leading-relaxed opacity-95" : "leading-relaxed"}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// 8. Accessible Modal Dialog & Responsive Table / Pagination
// ----------------------------------------------------------------------------
export function ModalDialog({
  open,
  title,
  description,
  onClose,
  children,
  maxWidthClass = "max-w-lg",
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 w-full ${maxWidthClass} rounded-3xl p-6 ss-glass-elevated`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-ink-primary">{title}</h2>
            {description && <p className="mt-1 text-xs text-ink-muted">{description}</p>}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-muted hover:text-ink-primary"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 text-xs text-ink-muted"
    >
      <span>
        Page <strong className="text-ink-primary">{page}</strong> of{" "}
        <strong className="text-ink-primary">{totalPages}</strong> ({totalItems} items)
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
