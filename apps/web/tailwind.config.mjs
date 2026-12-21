/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--bg-canvas-rgb) / <alpha-value>)",
        "studio-canvas": "rgb(var(--bg-studio-canvas-rgb) / <alpha-value>)",
        surface: "rgb(var(--bg-surface-rgb) / <alpha-value>)",
        "surface-elevated": "rgb(var(--bg-surface-elevated-rgb) / <alpha-value>)",
        "surface-muted": "rgb(var(--bg-surface-muted-rgb) / <alpha-value>)",
        "border-subtle": "rgb(var(--border-subtle-rgb) / <alpha-value>)",
        "border-strong": "rgb(var(--border-strong-rgb) / <alpha-value>)",
        "ink-primary": "rgb(var(--text-primary-rgb) / <alpha-value>)",
        "ink-secondary": "rgb(var(--text-secondary-rgb) / <alpha-value>)",
        "ink-muted": "rgb(var(--text-muted-rgb) / <alpha-value>)",
      },
    },
  },
  plugins: [],
};

export default config;
