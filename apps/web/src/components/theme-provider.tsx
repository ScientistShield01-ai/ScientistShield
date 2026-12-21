"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  type ResolvedTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/lib/theme-script";

export type { ResolvedTheme, ThemePreference };
export { THEME_STORAGE_KEY };

export interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (nextTheme: ThemePreference) => void;
  systemTheme: ResolvedTheme;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function normalizeThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "system";
}

function getSystemColorScheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function resolveThemeFromPreference(
  preference: ThemePreference,
  systemScheme: ResolvedTheme,
): ResolvedTheme {
  return preference === "system" ? systemScheme : preference;
}

function applyDomTheme(preference: ThemePreference, resolved: ResolvedTheme): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.setAttribute("data-theme-preference", preference);
  root.setAttribute("data-resolved-theme", resolved);
  root.style.colorScheme = resolved;
}

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") {
    return "system";
  }
  try {
    return normalizeThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Deterministic initial state for SSR & first hydration render pass to prevent hydration mismatches.
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("light");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState<boolean>(false);

  // Sync persisted preference & OS media query immediately after hydration mount
  useEffect(() => {
    const initialSystem = getSystemColorScheme();
    const initialPref = readStoredPreference();
    const initialResolved = resolveThemeFromPreference(initialPref, initialSystem);

    setSystemTheme(initialSystem);
    setThemeState(initialPref);
    setResolvedTheme(initialResolved);
    applyDomTheme(initialPref, initialResolved);
    setMounted(true);
  }, []);

  // Listen to OS `prefers-color-scheme: dark` changes
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      const nextSystem: ResolvedTheme = event.matches ? "dark" : "light";
      setSystemTheme(nextSystem);
      if (theme === "system") {
        setResolvedTheme(nextSystem);
        applyDomTheme("system", nextSystem);
      }
    };

    mediaQuery.addEventListener("change", handleMediaChange);
    return () => {
      mediaQuery.removeEventListener("change", handleMediaChange);
    };
  }, [theme]);

  // Sync theme preference across browser tabs via the `storage` event
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) {
        return;
      }
      const nextPref = normalizeThemePreference(event.newValue);
      const currentSystem = getSystemColorScheme();
      const nextResolved = resolveThemeFromPreference(nextPref, currentSystem);

      setSystemTheme(currentSystem);
      setThemeState(nextPref);
      setResolvedTheme(nextResolved);
      applyDomTheme(nextPref, nextResolved);
    };

    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const setTheme = useCallback((nextPreference: ThemePreference) => {
    const normalized = normalizeThemePreference(nextPreference);
    const currentSystem = getSystemColorScheme();
    const nextResolved = resolveThemeFromPreference(normalized, currentSystem);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota/privacy errors
    }

    setSystemTheme(currentSystem);
    setThemeState(normalized);
    setResolvedTheme(nextResolved);
    applyDomTheme(normalized, nextResolved);
  }, []);

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      systemTheme,
      mounted,
    }),
    [mounted, resolvedTheme, setTheme, systemTheme, theme],
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}

export function useTheme(): {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (nextTheme: ThemePreference) => void;
  systemTheme: ResolvedTheme;
  mounted: boolean;
} {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme() must be used within a <ThemeProvider>.");
  }
  return ctx;
}
