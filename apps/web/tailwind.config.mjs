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
      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-display)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        canvas: "rgb(var(--bg-canvas-rgb) / <alpha-value>)",
        secondary: "rgb(var(--bg-secondary-rgb) / <alpha-value>)",
        "studio-canvas": "rgb(var(--bg-studio-canvas-rgb) / <alpha-value>)",
        surface: "rgb(var(--bg-surface-rgb) / <alpha-value>)",
        "surface-elevated": "rgb(var(--bg-surface-elevated-rgb) / <alpha-value>)",
        "surface-muted": "rgb(var(--bg-surface-muted-rgb) / <alpha-value>)",
        "border-subtle": "rgb(var(--border-subtle-rgb) / <alpha-value>)",
        "border-strong": "rgb(var(--border-strong-rgb) / <alpha-value>)",
        "ink-primary": "rgb(var(--text-primary-rgb) / <alpha-value>)",
        "ink-secondary": "rgb(var(--text-secondary-rgb) / <alpha-value>)",
        "ink-muted": "rgb(var(--text-muted-rgb) / <alpha-value>)",
        accent: {
          DEFAULT: "rgb(var(--accent-primary-rgb) / <alpha-value>)",
          secondary: "rgb(var(--accent-secondary-rgb) / <alpha-value>)",
        },
        module: {
          fitness: "rgb(var(--mod-fitness-rgb) / <alpha-value>)",
          programming: "rgb(var(--mod-programming-rgb) / <alpha-value>)",
          ai: "rgb(var(--mod-ai-rgb) / <alpha-value>)",
          robotics: "rgb(var(--mod-robotics-rgb) / <alpha-value>)",
        },
      },
      boxShadow: {
        glass: "var(--shadow-card)",
        glow: "var(--shadow-glow)",
        "cyan-glow": "0 0 28px -4px rgba(0, 217, 255, 0.35)",
      },
      borderRadius: {
        bento: "1.25rem",
        "bento-lg": "1.5rem",
      },
      keyframes: {
        "float-slow": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.72" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "float-slow": "float-slow 5.5s ease-in-out infinite",
        "pulse-glow": "pulse-glow 3.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
