import type { Metadata, Viewport } from "next";
import { CommandPaletteProvider } from "@/components/layout/command-palette";
import { ThemeProvider } from "@/components/theme-provider";
import { THEME_INIT_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://scientistshield.com"),
  title: {
    default: "Scientist Shield — Learn. Build. Evolve.",
    template: "%s | Scientist Shield",
  },
  description:
    "A unified modular technology and human performance platform to master Fitness, Programming, Artificial Intelligence, and Robotics.",
  applicationName: "Scientist Shield",
  keywords: [
    "Scientist Shield",
    "Fitness Studio",
    "Yoga and Calisthenics",
    "Programming",
    "Artificial Intelligence RAG",
    "Robotics",
    "Modular SaaS Platform",
  ],
  openGraph: {
    type: "website",
    siteName: "Scientist Shield",
    title: "Scientist Shield — Learn. Build. Evolve.",
    description:
      "Master Fitness, Programming, Artificial Intelligence, and Robotics in one unified futuristic learning and engineering workspace.",
    url: "https://scientistshield.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "Scientist Shield — Learn. Build. Evolve.",
    description:
      "Unified platform for Fitness, Programming, Artificial Intelligence, and Robotics.",
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F7FB" },
    { media: "(prefers-color-scheme: dark)", color: "#030B18" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          id="scientistshield-theme-init"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-screen bg-canvas text-ink-primary transition-colors duration-200">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white dark:focus:text-[#030B18]"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <CommandPaletteProvider>{children}</CommandPaletteProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
