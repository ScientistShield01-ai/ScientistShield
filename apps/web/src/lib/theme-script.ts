export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "scientistshield-theme";

/**
 * Minimal synchronous pre-hydration script injected into `<head>` before body paint.
 * Prevents Flash of Incorrect Theme (FOIT) and syncs `dark` class, `data-theme-preference`,
 * `data-resolved-theme`, and `color-scheme` on `document.documentElement`.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement;var k='${THEME_STORAGE_KEY}';var v=localStorage.getItem(k);var p=(v==='light'||v==='dark'||v==='system')?v:'system';var m=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;var r=p==='system'?(m?'dark':'light'):p;d.classList.toggle('dark',r==='dark');d.setAttribute('data-theme-preference',p);d.setAttribute('data-resolved-theme',r);d.style.colorScheme=r;}catch(e){var d2=document.documentElement;var m2=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;var r2=m2?'dark':'light';d2.classList.toggle('dark',r2==='dark');d2.setAttribute('data-theme-preference','system');d2.setAttribute('data-resolved-theme',r2);d2.style.colorScheme=r2;}})();`;
