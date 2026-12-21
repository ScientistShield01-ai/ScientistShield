"use client";

import { type KeyboardEvent, useRef } from "react";
import { type ThemePreference, useTheme } from "@/components/theme-provider";

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
}> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function SunIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

function MonitorIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <line x1="8" x2="16" y1="21" y2="21" />
      <line x1="12" x2="12" y1="17" y2="21" />
    </svg>
  );
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, systemTheme, setTheme, mounted } = useTheme();
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeTheme: ThemePreference = mounted ? theme : "system";
  const resolvedSystemLabel = systemTheme === "dark" ? "Dark" : "Light";

  function focusAndSelect(index: number) {
    const wrappedIndex = (index + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    const targetOption = THEME_OPTIONS[wrappedIndex];
    if (!targetOption) {
      return;
    }
    setTheme(targetOption.value);
    itemRefs.current[wrappedIndex]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown": {
        event.preventDefault();
        focusAndSelect(index + 1);
        break;
      }
      case "ArrowLeft":
      case "ArrowUp": {
        event.preventDefault();
        focusAndSelect(index - 1);
        break;
      }
      case "Home": {
        event.preventDefault();
        focusAndSelect(0);
        break;
      }
      case "End": {
        event.preventDefault();
        focusAndSelect(THEME_OPTIONS.length - 1);
        break;
      }
      case "Enter":
      case " ": {
        event.preventDefault();
        const option = THEME_OPTIONS[index];
        if (option) {
          setTheme(option.value);
        }
        break;
      }
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      data-testid="theme-toggle"
      className={`inline-flex items-center gap-0.5 rounded-full border border-slate-200/90 bg-slate-100/90 p-1 text-xs shadow-inner backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/90 ${className}`}
    >
      {THEME_OPTIONS.map((option, index) => {
        const isSelected = mounted && activeTheme === option.value;
        const isFocusable = activeTheme === option.value;

        const tooltip =
          option.value === "system"
            ? mounted
              ? `System theme (currently ${resolvedSystemLabel})`
              : "System theme (Auto)"
            : `${option.label} theme`;

        const ariaLabel =
          option.value === "system"
            ? mounted
              ? `System (${resolvedSystemLabel})`
              : "System"
            : option.label;

        return (
          <button
            key={option.value}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={ariaLabel}
            title={tooltip}
            tabIndex={isFocusable ? 0 : -1}
            data-testid={`theme-option-${option.value}`}
            onClick={() => setTheme(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isSelected
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/10 dark:bg-slate-800 dark:text-white dark:ring-white/15"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            {option.value === "light" && (
              <SunIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  isSelected ? "text-amber-500" : "opacity-80"
                }`}
              />
            )}
            {option.value === "dark" && (
              <MoonIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  isSelected ? "text-sky-500 dark:text-sky-300" : "opacity-80"
                }`}
              />
            )}
            {option.value === "system" && (
              <MonitorIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  isSelected ? "text-teal-600 dark:text-teal-300" : "opacity-80"
                }`}
              />
            )}

            <span>{option.label}</span>

            {option.value === "system" && mounted && (
              <span
                aria-hidden="true"
                data-testid="theme-system-resolved"
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.2 font-mono text-[10px] font-medium ${
                  isSelected
                    ? "bg-slate-100 text-slate-600 dark:bg-slate-900/90 dark:text-slate-300"
                    : "bg-slate-200/70 text-slate-500 dark:bg-slate-800/80 dark:text-slate-400"
                }`}
              >
                {systemTheme === "dark" ? (
                  <MoonIcon className="h-2.5 w-2.5 text-sky-500 dark:text-sky-300" />
                ) : (
                  <SunIcon className="h-2.5 w-2.5 text-amber-500" />
                )}
                <span className="hidden sm:inline">{resolvedSystemLabel}</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
