"use client";

import { Monitor, Moon, Sun } from "lucide-react";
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

export function ThemeToggle({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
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
      className={`inline-flex items-center gap-0.5 rounded-full border border-border-subtle bg-surface-muted/90 p-1 text-xs shadow-inner backdrop-blur-md dark:border-cyan-400/20 dark:bg-[#071426]/90 ${className}`}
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
            className={`inline-flex min-h-[28px] items-center justify-center gap-1.5 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-[11px]"
            } font-semibold ${
              isSelected
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/10 dark:bg-gradient-to-r dark:from-cyan-400 dark:to-blue-500 dark:text-[#030B18] dark:shadow-[0_0_14px_rgba(0,217,255,0.4)] dark:ring-0"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {option.value === "light" && (
              <Sun
                aria-hidden="true"
                className={`h-3.5 w-3.5 shrink-0 ${
                  isSelected ? "text-amber-500 dark:text-[#030B18]" : "opacity-80"
                }`}
              />
            )}
            {option.value === "dark" && (
              <Moon
                aria-hidden="true"
                className={`h-3.5 w-3.5 shrink-0 ${
                  isSelected ? "text-blue-600 dark:text-[#030B18]" : "opacity-80"
                }`}
              />
            )}
            {option.value === "system" && (
              <Monitor
                aria-hidden="true"
                className={`h-3.5 w-3.5 shrink-0 ${
                  isSelected ? "text-cyan-700 dark:text-[#030B18]" : "opacity-80"
                }`}
              />
            )}

            <span className={compact ? "sr-only xl:not-sr-only" : ""}>{option.label}</span>

            {!compact && option.value === "system" && mounted && (
              <span
                aria-hidden="true"
                data-testid="theme-system-resolved"
                className={`hidden items-center gap-0.5 rounded-full px-1.5 py-0.2 font-mono text-[10px] font-medium sm:inline-flex ${
                  isSelected
                    ? "bg-slate-100 text-slate-700 dark:bg-[#030B18]/20 dark:text-[#030B18]"
                    : "bg-slate-200/70 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300"
                }`}
              >
                <span>{resolvedSystemLabel}</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
