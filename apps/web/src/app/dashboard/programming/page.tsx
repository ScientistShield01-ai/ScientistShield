"use client";

import {
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Layers,
  Lock,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Badge,
  Button,
  GlassPanel,
  ProgressBar,
  SegmentedTabs,
  Skeleton,
} from "@/components/ui/primitives";
import { useWorkspaceSession } from "@/lib/use-workspace-session";

type ProgrammingTab = "overview" | "dsa" | "algorithms" | "examples";

interface CodeStudyModule {
  id: string;
  category: "dsa" | "algorithms" | "examples";
  language: string;
  title: string;
  timeComplexity: string;
  spaceComplexity: string;
  summary: string;
  keyTakeaways: string[];
  code: string;
}

const CODE_CURRICULUM: readonly CodeStudyModule[] = [
  {
    id: "dsa-sliding-window",
    category: "dsa",
    language: "TypeScript",
    title: "Arrays & Monotonic Sliding Window",
    timeComplexity: "O(n)",
    spaceComplexity: "O(k)",
    summary:
      "Maintain optimal subarray bounds in linear time without redundant inner-loop scans — essential for telemetry stream windowing.",
    keyTakeaways: [
      "Advance right pointer monotonically while pruning stale indices from the deque front.",
      "Guarantees each index is pushed and popped at most once.",
    ],
    code: `export function maxSlidingWindow(nums: readonly number[], k: number): number[] {
  if (k <= 0 || nums.length === 0) return [];
  const deque: number[] = []; // stores indices in decreasing value order
  const output: number[] = [];

  for (let i = 0; i < nums.length; i++) {
    while (deque.length > 0 && deque[0]! <= i - k) {
      deque.shift();
    }
    while (deque.length > 0 && nums[deque[deque.length - 1]!]! <= nums[i]!) {
      deque.pop();
    }
    deque.push(i);
    if (i >= k - 1) {
      output.push(nums[deque[0]!]!);
    }
  }
  return output;
}`,
  },
  {
    id: "dsa-trie-prefix",
    category: "dsa",
    language: "TypeScript",
    title: "Prefix Trie for Instant Command Palette Lookup",
    timeComplexity: "O(L)",
    spaceComplexity: "O(N · L)",
    summary:
      "Deterministic prefix indexing for low-latency autocomplete and universal command search.",
    keyTakeaways: [
      "Lookup cost scales strictly with query length L rather than corpus cardinality N.",
      "Map-backed children keep sparse Unicode alphabets compact.",
    ],
    code: `class TrieNode {
  readonly children = new Map<string, TrieNode>();
  isTerminal = false;
}

export class PrefixIndex {
  private readonly root = new TrieNode();

  insert(term: string): void {
    let cursor = this.root;
    for (const ch of term.toLowerCase()) {
      let next = cursor.children.get(ch);
      if (!next) {
        next = new TrieNode();
        cursor.children.set(ch, next);
      }
      cursor = next;
    }
    cursor.isTerminal = true;
  }

  hasPrefix(prefix: string): boolean {
    let cursor = this.root;
    for (const ch of prefix.toLowerCase()) {
      const next = cursor.children.get(ch);
      if (!next) return false;
      cursor = next;
    }
    return true;
  }
}`,
  },
  {
    id: "algo-dijkstra",
    category: "algorithms",
    language: "Python",
    title: "Shortest-Path Graph Routing (Dijkstra)",
    timeComplexity: "O((V + E) log V)",
    spaceComplexity: "O(V)",
    summary:
      "Compute minimum-cost motion and network paths across non-negative weighted graphs using a binary min-heap.",
    keyTakeaways: [
      "Skip stale heap entries whose popped distance exceeds best known dist[u].",
      "Directly applicable to autonomous rover grid and waypoint planning.",
    ],
    code: `import heapq
from typing import Dict, List, Tuple

Graph = Dict[str, List[Tuple[str, float]]]

def shortest_paths(graph: Graph, source: str) -> Dict[str, float]:
    dist: Dict[str, float] = {node: float("inf") for node in graph}
    dist[source] = 0.0
    pq: List[Tuple[float, str]] = [(0.0, source)]

    while pq:
        cost_u, u = heapq.heappop(pq)
        if cost_u > dist[u]:
            continue
        for v, weight in graph.get(u, []):
            candidate = cost_u + weight
            if candidate < dist.get(v, float("inf")):
                dist[v] = candidate
                heapq.heappush(pq, (candidate, v))
    return dist`,
  },
  {
    id: "algo-topological-prereq",
    category: "algorithms",
    language: "TypeScript",
    title: "DAG Topological Sort (Curriculum Prerequisite Resolution)",
    timeComplexity: "O(V + E)",
    spaceComplexity: "O(V)",
    summary:
      "Kahn's in-degree algorithm verifies acyclic prerequisite chains across progressive learning stages.",
    keyTakeaways: [
      "Detects circular dependency cycles whenever visited count < total vertices.",
      "Models how Bandha mastery unlocks advanced Kumbhaka & Asana stages.",
    ],
    code: `export function resolveCurriculumOrder(
  nodes: readonly string[],
  edges: ReadonlyArray<readonly [prereq: string, dependent: string]>,
): string[] {
  const inDegree = new Map<string, number>(nodes.map((id) => [id, 0]));
  const adj = new Map<string, string[]>(nodes.map((id) => [id, []]));

  for (const [u, v] of edges) {
    adj.get(u)?.push(v);
    inDegree.set(v, (inDegree.get(v) ?? 0) + 1);
  }

  const queue = nodes.filter((id) => (inDegree.get(id) ?? 0) === 0);
  const order: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);
    for (const next of adj.get(current) ?? []) {
      const deg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, deg);
      if (deg === 0) queue.push(next);
    }
  }

  if (order.length !== nodes.length) {
    throw new Error("Cycle detected in prerequisite graph");
  }
  return order;
}`,
  },
  {
    id: "example-modular-contract",
    category: "examples",
    language: "TypeScript",
    title: "Modular Monolith Schema Isolation & Opaque UUID Contract",
    timeComplexity: "O(1) boundary",
    spaceComplexity: "Zero cross-schema FK",
    summary:
      "Reference pattern enforcing Scientist Shield's strict bounded-context rule across core and domain schemas.",
    keyTakeaways: [
      "Store opaque scalar tenantId and userId UUIDs without cross-schema Prisma @relation.",
      "Validate payloads at module boundaries with shared @repo/contracts Zod schemas.",
    ],
    code: `import { z } from "zod";

export const CodeSubmissionSummarySchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(), // Opaque scalar ref to core.Tenant
  userId: z.string().uuid(),   // Opaque scalar ref to core.User
  language: z.enum(["typescript", "python", "rust", "go"]),
  status: z.enum(["QUEUED", "PASSED", "FAILED"]),
  sourceKey: z.string().min(1), // MinIO object storage key
});

export type CodeSubmissionSummary = z.infer<typeof CodeSubmissionSummarySchema>;`,
  },
];

export default function ProgrammingWorkspacePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-96 w-full" />
        </main>
      }
    >
      <ProgrammingWorkspaceContent />
    </Suspense>
  );
}

function ProgrammingWorkspaceContent() {
  const searchParams = useSearchParams();
  const { profile, setProfile, loading, error, reloadSession } = useWorkspaceSession();

  const [activeTab, setActiveTab] = useState<ProgrammingTab>("overview");
  const [selectedModuleId, setSelectedModuleId] = useState<string>(CODE_CURRICULUM[0]!.id);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === "overview" || tab === "dsa" || tab === "algorithms" || tab === "examples") {
      setActiveTab(tab);
      const firstMatch = CODE_CURRICULUM.find((m) => m.category === tab);
      if (firstMatch) setSelectedModuleId(firstMatch.id);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!profile) return;
    try {
      const saved = window.localStorage.getItem(`scientistshield.prog.study.${profile.id}`);
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, [profile]);

  function toggleCompleted(moduleId: string) {
    setCompletedIds((prev) => {
      const next = prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId];
      if (profile) {
        try {
          window.localStorage.setItem(
            `scientistshield.prog.study.${profile.id}`,
            JSON.stringify(next),
          );
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  }

  async function handleCopyCode(item: CodeStudyModule) {
    try {
      await navigator.clipboard.writeText(item.code);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  const visibleModules = useMemo(() => {
    if (activeTab === "overview") return CODE_CURRICULUM;
    return CODE_CURRICULUM.filter((m) => m.category === activeTab);
  }, [activeTab]);

  const activeStudy = useMemo(
    () =>
      visibleModules.find((m) => m.id === selectedModuleId) ??
      visibleModules[0] ??
      CODE_CURRICULUM[0]!,
    [selectedModuleId, visibleModules],
  );

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <GlassPanel elevated>
          <h1 className="font-display text-lg font-bold text-ink-primary">
            Programming Workspace Error
          </h1>
          <p className="mt-2 text-xs text-ink-secondary">{error ?? "Session unavailable."}</p>
          <div className="mt-5 flex items-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => void reloadSession()}>
              Retry
            </Button>
            <Link href="/login" className="ss-btn-primary px-4 py-2 text-xs">
              Sign In
            </Link>
            <ThemeToggle compact />
          </div>
        </GlassPanel>
      </main>
    );
  }

  const isEntitled = profile.entitledModules.includes("programming");
  const progressPct = Math.round((completedIds.length / CODE_CURRICULUM.length) * 100);

  return (
    <AppShell
      profile={profile}
      onProfileRefreshed={setProfile}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Programming" },
      ]}
    >
      {!isEntitled ? (
        <section data-testid="programming-entitlement-locked" className="mx-auto my-8 max-w-2xl">
          <GlassPanel elevated className="p-8">
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-500">
                <Lock aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <Badge tone="warning">Module Not Entitled</Badge>
                <h1 className="mt-1 font-display text-xl font-extrabold text-ink-primary">
                  Programming Module Locked for Workspace
                </h1>
              </div>
            </div>
            <p className="mt-4 text-sm text-ink-secondary">
              Your current workspace entitlement profile does not include the{" "}
              <code className="font-mono">programming</code> domain module.
            </p>
            <div className="mt-6">
              <Link href="/dashboard" className="ss-btn-primary px-5 py-2.5 text-xs">
                Return to Dashboard
              </Link>
            </div>
          </GlassPanel>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Header Banner */}
          <GlassPanel className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="programming" dot>
                  Schema: programming • ProgrammingFacade Active
                </Badge>
                <span className="font-mono text-xs text-ink-muted">
                  {completedIds.length}/{CODE_CURRICULUM.length} Topics Studied
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-primary">
                Programming, DSA &amp; Engineering Architecture
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                Distraction-free engineering curriculum covering Data Structures, Algorithms, Big-O
                complexity, and Modular Monolith TypeScript &amp; Python patterns.
              </p>
            </div>

            <div className="w-full max-w-xs">
              <ProgressBar
                value={progressPct}
                label="Study Track Completion"
                showValue
                barClassName="bg-gradient-to-r from-violet-500 to-purple-400"
              />
            </div>
          </GlassPanel>

          {/* Navigation Tabs */}
          <SegmentedTabs<ProgrammingTab>
            label="Programming curriculum sections"
            activeKey={activeTab}
            onChange={(next) => {
              setActiveTab(next);
              const first =
                next === "overview"
                  ? CODE_CURRICULUM[0]
                  : CODE_CURRICULUM.find((m) => m.category === next);
              if (first) setSelectedModuleId(first.id);
            }}
            tabs={[
              { key: "overview", label: "All Tracks", badge: CODE_CURRICULUM.length },
              { key: "dsa", label: "Data Structures (DSA)" },
              { key: "algorithms", label: "Algorithms" },
              { key: "examples", label: "Architecture Code" },
            ]}
          />

          {/* Split Distraction-Free Reader + Annotated Code Studio */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Topic Navigator */}
            <div className="space-y-3 lg:col-span-4">
              {visibleModules.map((item) => {
                const isSelected = item.id === activeStudy.id;
                const isDone = completedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedModuleId(item.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-violet-500/60 bg-violet-500/12 shadow-glass dark:border-violet-400/60 dark:bg-violet-500/15"
                        : "border-border-subtle bg-surface/80 hover:border-violet-500/35 dark:bg-[#0D2035]/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="programming">{item.language}</Badge>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {item.timeComplexity}
                      </span>
                    </div>
                    <h2 className="mt-2.5 flex items-center justify-between gap-2 font-display text-sm font-bold text-ink-primary">
                      <span>{item.title}</span>
                      {isDone && (
                        <CheckCircle2
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-emerald-500"
                        />
                      )}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">{item.summary}</p>
                  </button>
                );
              })}

              {/* Honest Bounded-Context Backend Contract Card */}
              <GlassPanel className="p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-ink-primary">
                  <Layers aria-hidden="true" className="h-4 w-4 text-violet-500" />
                  <span>Domain Schema Contract</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                  Backed by <code className="font-mono text-ink-primary">programming.CodeSubmission</code>{" "}
                  and <code className="font-mono text-ink-primary">ProgrammingFacade</code> in{" "}
                  <code className="font-mono">apps/api</code>. Local study progress is saved in your
                  browser workspace preferences.
                </p>
              </GlassPanel>
            </div>

            {/* Right Distraction-Free Study & Code Block */}
            <div className="lg:col-span-8">
              <GlassPanel className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="programming">{activeStudy.language}</Badge>
                      <Badge tone="neutral">Time: {activeStudy.timeComplexity}</Badge>
                      <Badge tone="neutral">Space: {activeStudy.spaceComplexity}</Badge>
                    </div>
                    <h2 className="mt-2.5 font-display text-xl font-extrabold text-ink-primary">
                      {activeStudy.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      {activeStudy.summary}
                    </p>
                  </div>

                  <Button
                    variant={completedIds.includes(activeStudy.id) ? "secondary" : "primary"}
                    size="sm"
                    onClick={() => toggleCompleted(activeStudy.id)}
                    leftIcon={<CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />}
                  >
                    {completedIds.includes(activeStudy.id) ? "Studied ✓" : "Mark Studied"}
                  </Button>
                </div>

                {/* Key Engineering Takeaways */}
                <div className="rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 dark:bg-[#071426]/85">
                  <div className="flex items-center gap-2 text-xs font-bold text-ink-primary">
                    <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-violet-500" />
                    <span>Engineering Insights</span>
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-ink-secondary">
                    {activeStudy.keyTakeaways.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <Code2
                          aria-hidden="true"
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-500"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* High-Contrast Readable Code Viewer */}
                <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#050D1A] text-slate-100 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 bg-[#09162B] px-4 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-mono text-violet-300">
                      <Terminal aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>
                        {activeStudy.id}.
                        {activeStudy.language === "Python" ? "py" : "ts"}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(activeStudy)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 font-mono text-[11px] text-slate-200 transition hover:border-violet-400"
                    >
                      {copiedId === activeStudy.id ? (
                        <>
                          <Check aria-hidden="true" className="h-3 w-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy aria-hidden="true" className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
                    <code>{activeStudy.code}</code>
                  </pre>
                </div>
              </GlassPanel>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
