"use client";

import {
  Activity,
  ArrowRight,
  Bot,
  Code2,
  Cpu,
  Dumbbell,
  Home,
  LayoutDashboard,
  LogIn,
  Monitor,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTheme } from "@/components/theme-provider";
import { MODULE_DESIGN_REGISTRY, ORDERED_MODULE_KEYS } from "@/lib/design-tokens";

interface CommandItem {
  id: string;
  group: "Navigation" | "Core Modules" | "Sub-Disciplines & Tools" | "Theme & Preferences";
  title: string;
  subtitle: string;
  keywords: string;
  icon: ReactNode;
  onSelect: () => void;
}

interface CommandPaletteContextValue {
  isOpen: boolean;
  openPalette: (initialQuery?: string) => void;
  closePalette: () => void;
  togglePalette: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

export function useCommandPalette(): CommandPaletteContextValue {
  const ctx = useContext(CommandPaletteContext);
  if (!ctx) {
    throw new Error("useCommandPalette() must be used inside <CommandPaletteProvider>.");
  }
  return ctx;
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const openPalette = useCallback((initialQuery = "") => {
    setQuery(initialQuery);
    setActiveIndex(0);
    setIsOpen(true);
  }, []);

  const closePalette = useCallback(() => {
    setIsOpen(false);
  }, []);

  const togglePalette = useCallback(() => {
    setIsOpen((prev) => {
      if (!prev) {
        setQuery("");
        setActiveIndex(0);
      }
      return !prev;
    });
  }, []);

  // Global Ctrl+K / Cmd+K shortcut listener
  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        togglePalette();
      } else if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        closePalette();
      }
    }
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [closePalette, isOpen, togglePalette]);

  useEffect(() => {
    if (isOpen) {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(id);
    }
  }, [isOpen]);

  const navigate = useCallback(
    (href: string) => {
      closePalette();
      router.push(href);
    },
    [closePalette, router],
  );

  const allItems = useMemo<CommandItem[]>(() => {
    const navItems: CommandItem[] = [
      {
        id: "nav-home",
        group: "Navigation",
        title: "Landing Page",
        subtitle: "Scientist Shield home — Learn. Build. Evolve.",
        keywords: "home landing hero overview modules",
        icon: <Home className="h-4 w-4" />,
        onSelect: () => navigate("/"),
      },
      {
        id: "nav-dashboard",
        group: "Navigation",
        title: "Main Workspace Dashboard",
        subtitle: "Unified Bento overview, progress, focus & activity",
        keywords: "dashboard workspace overview progress metrics",
        icon: <LayoutDashboard className="h-4 w-4" />,
        onSelect: () => navigate("/dashboard"),
      },
      {
        id: "nav-public-fitness",
        group: "Navigation",
        title: "Public Fitness Studio Showcase",
        subtitle: "Explore Yoga & Calisthenics catalog without signing in",
        keywords: "public fitness showcase yoga calisthenics preview",
        icon: <Dumbbell className="h-4 w-4 text-emerald-500" />,
        onSelect: () => navigate("/fitness"),
      },
      {
        id: "nav-admin",
        group: "Navigation",
        title: "Admin Panel & Content Studio",
        subtitle: "Manage curriculum paths, lessons, corpus, RBAC & system telemetry",
        keywords: "admin panel studio manage users roles lessons paths content",
        icon: <ShieldCheck className="h-4 w-4 text-cyan-400" />,
        onSelect: () => navigate("/dashboard/admin"),
      },
      {
        id: "nav-settings",
        group: "Navigation",
        title: "Account, Security & Preferences",
        subtitle: "User profile, JWT token rotation, entitlements & theme settings",
        keywords: "settings profile account security password token preferences notifications",
        icon: <Settings className="h-4 w-4" />,
        onSelect: () => navigate("/dashboard/settings"),
      },
      {
        id: "nav-status",
        group: "Navigation",
        title: "System Health & Architecture Status",
        subtitle: "Live NestJS API, PostgreSQL 17 + pgvector & internal FastAPI telemetry",
        keywords: "status health telemetry postgres pgvector api fastapi uptime",
        icon: <Activity className="h-4 w-4 text-emerald-400" />,
        onSelect: () => navigate("/status"),
      },
      {
        id: "nav-login",
        group: "Navigation",
        title: "Sign In",
        subtitle: "Authenticate or switch between Demo Admin & Demo Member accounts",
        keywords: "login sign in auth demo admin member",
        icon: <LogIn className="h-4 w-4" />,
        onSelect: () => navigate("/login"),
      },
      {
        id: "nav-register",
        group: "Navigation",
        title: "Create Workspace Account",
        subtitle: "Provision a new isolated tenant workspace",
        keywords: "register signup create account workspace tenant",
        icon: <UserPlus className="h-4 w-4" />,
        onSelect: () => navigate("/register"),
      },
    ];

    const moduleItems: CommandItem[] = ORDERED_MODULE_KEYS.map((key) => {
      const mod = MODULE_DESIGN_REGISTRY[key];
      const Icon =
        key === "fitness"
          ? Dumbbell
          : key === "programming"
            ? Code2
            : key === "ai"
              ? Cpu
              : Bot;
      return {
        id: `mod-${key}`,
        group: "Core Modules",
        title: `${mod.name} Workspace`,
        subtitle: mod.tagline,
        keywords: `${mod.name} ${mod.tagline} ${mod.schemaName}`,
        icon: <Icon className="h-4 w-4" />,
        onSelect: () => navigate(mod.workspaceHref),
      };
    });

    const subItems: CommandItem[] = ORDERED_MODULE_KEYS.flatMap((key) => {
      const mod = MODULE_DESIGN_REGISTRY[key];
      return mod.subLinks.map((sub, idx) => ({
        id: `sub-${key}-${idx}`,
        group: "Sub-Disciplines & Tools" as const,
        title: `${mod.shortName} → ${sub.label}`,
        subtitle: sub.description,
        keywords: `${mod.name} ${sub.label} ${sub.description}`,
        icon: <ArrowRight className="h-3.5 w-3.5" />,
        onSelect: () => navigate(sub.href),
      }));
    });

    const themeItems: CommandItem[] = [
      {
        id: "theme-dark",
        group: "Theme & Preferences",
        title: "Switch to Dark Mode",
        subtitle: "Deep futuristic midnight obsidian (#030B18) & cyan glass",
        keywords: "theme dark mode night",
        icon: <Moon className="h-4 w-4 text-cyan-400" />,
        onSelect: () => {
          setTheme("dark");
          closePalette();
        },
      },
      {
        id: "theme-light",
        group: "Theme & Preferences",
        title: "Switch to Light Mode",
        subtitle: "Crisp Daylight Slate (#F5F7FB) & white glass surfaces",
        keywords: "theme light mode day",
        icon: <Sun className="h-4 w-4 text-amber-500" />,
        onSelect: () => {
          setTheme("light");
          closePalette();
        },
      },
      {
        id: "theme-system",
        group: "Theme & Preferences",
        title: "Use System Default Theme",
        subtitle: "Automatically sync with your OS color scheme preference",
        keywords: "theme system auto os default",
        icon: <Monitor className="h-4 w-4 text-teal-400" />,
        onSelect: () => {
          setTheme("system");
          closePalette();
        },
      },
    ];

    return [...navItems, ...moduleItems, ...subItems, ...themeItems];
  }, [closePalette, navigate, setTheme]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((item) =>
      `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase().includes(q),
    );
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length,
      );
    } else if (e.key === "Enter" && filteredItems[activeIndex]) {
      e.preventDefault();
      filteredItems[activeIndex].onSelect();
    }
  }

  const grouped = useMemo(() => {
    const map = new Map<CommandItem["group"], CommandItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  const contextVal = useMemo<CommandPaletteContextValue>(
    () => ({ isOpen, openPalette, closePalette, togglePalette }),
    [closePalette, isOpen, openPalette, togglePalette],
  );

  let runningIdx = -1;

  return (
    <CommandPaletteContext.Provider value={contextVal}>
      {children}

      {isOpen && (
        <div
          data-testid="command-palette-modal"
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
        >
          <div
            aria-hidden="true"
            onClick={closePalette}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Universal Command Palette"
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border border-border-strong/80 bg-surface shadow-2xl dark:border-cyan-400/30 dark:bg-[#09192D]/95"
          >
            {/* Search Input Bar */}
            <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5">
              <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search modules, courses, Yoga, DSA, RAG tools, or actions..."
                aria-label="Command palette search"
                data-testid="command-palette-input"
                className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
              />
              <kbd className="hidden rounded-md border border-border-subtle bg-surface-muted px-2 py-0.5 font-mono text-[10px] text-ink-muted sm:inline-block">
                ESC
              </kbd>
              <button
                type="button"
                aria-label="Close command palette"
                onClick={closePalette}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {/* Grouped Results */}
            <div className="max-h-[370px] overflow-y-auto p-2">
              {grouped.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-ink-muted">
                  No matching modules, pages, or commands for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                grouped.map(([groupName, items]) => (
                  <div key={groupName} className="mb-2 last:mb-0">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      {groupName}
                    </div>
                    <ul role="listbox" aria-label={groupName}>
                      {items.map((item) => {
                        runningIdx += 1;
                        const itemIndex = runningIdx;
                        const isSelected = itemIndex === activeIndex;
                        return (
                          <li key={item.id} role="option" aria-selected={isSelected}>
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(itemIndex)}
                              onClick={item.onSelect}
                              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                                isSelected
                                  ? "bg-accent/12 text-ink-primary ring-1 ring-accent/35 dark:bg-cyan-400/15"
                                  : "text-ink-secondary hover:bg-surface-muted"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                                    isSelected
                                      ? "border-accent/40 bg-accent/15 text-accent"
                                      : "border-border-subtle bg-surface-muted text-ink-muted"
                                  }`}
                                >
                                  {item.icon}
                                </span>
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-semibold text-ink-primary">
                                    {item.title}
                                  </div>
                                  <div className="truncate text-[11px] text-ink-muted">
                                    {item.subtitle}
                                  </div>
                                </div>
                              </div>
                              <ArrowRight
                                aria-hidden="true"
                                className={`h-3.5 w-3.5 shrink-0 transition ${
                                  isSelected ? "translate-x-0.5 text-accent" : "opacity-30"
                                }`}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>

            {/* Footer Keyboard Hints */}
            <div className="flex items-center justify-between border-t border-border-subtle bg-surface-muted/60 px-4 py-2 text-[11px] text-ink-muted">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                    ↑↓
                  </kbd>{" "}
                  Navigate
                </span>
                <span>
                  <kbd className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                    ↵
                  </kbd>{" "}
                  Open
                </span>
              </div>
              <span className="font-mono text-[10px]">Scientist Shield Command</span>
            </div>
          </div>
        </div>
      )}
    </CommandPaletteContext.Provider>
  );
}
