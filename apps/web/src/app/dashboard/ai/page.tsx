"use client";

import type {
  CurrentUserProfile,
  KnowledgeDocumentSummary,
  KnowledgeMimeType,
  SemanticSearchResult,
} from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  fetchKnowledgeDocuments,
  ingestKnowledgeDocument,
  searchKnowledgeBase,
  sendAiChatMessage,
} from "@/lib/ai-api";
import {
  AuthApiClientError,
  logoutWithApi,
  resolveAuthenticatedSession,
} from "@/lib/auth-api";

interface UiChatMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations?: SemanticSearchResult[];
  model?: string;
  provider?: string;
  createdAt: string;
}

const SAMPLE_DOCUMENT_TITLE = "ScientistShield Quantum Telemetry & Cryo-Safety Protocol v3";
const SAMPLE_DOCUMENT_CONTENT = `# ScientistShield Quantum Telemetry & Cryo-Safety Protocol v3

## 1. Secure Telemetry Transport
All cryo-chamber sensors transmit encrypted telemetry packets over internal TLS port 9443 using mutual certificate authentication. Encryption session keys rotate automatically every 15 minutes via the Lattice-KEX key scheduler.

## 2. Thermal Thresholds & Automated Lockdown
Normal superconducting magnet operation requires a baseline temperature below 4.2 Kelvin. If any chamber sensor exceeds 5.8 Kelvin for more than 10 consecutive seconds, the Robotics Safety Interlock triggers an emergency helium vent and isolates power bus B-7.

## 3. Audit & Retention Policy
Raw diagnostic manifests are archived inside the MinIO platform-assets bucket under tenant-isolated prefixes and retained for 365 days for regulatory compliance.`;

export default function AiWorkspacePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<CurrentUserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [forbiddenState, setForbiddenState] = useState<{
    code: string;
    message: string;
  } | null>(null);

  // Documents state
  const [documents, setDocuments] = useState<KnowledgeDocumentSummary[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Ingestion form state
  const [docTitle, setDocTitle] = useState("");
  const [docMimeType, setDocMimeType] = useState<KnowledgeMimeType>("text/markdown");
  const [docContent, setDocContent] = useState("");
  const [ingesting, setIngesting] = useState(false);
  const [ingestFeedback, setIngestFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Semantic search tester state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchTopK, setSearchTopK] = useState(4);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SemanticSearchResult[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Grounded RAG chat state
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [chatMessages, setChatMessages] = useState<UiChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const handleApiEntitlementOrAuthError = useCallback(
    (error: unknown): boolean => {
      if (error instanceof AuthApiClientError) {
        if (error.status === 401) {
          router.replace("/login");
          return true;
        }
        if (error.status === 403) {
          setForbiddenState({
            code: error.code,
            message: error.message,
          });
          return true;
        }
      }
      return false;
    },
    [router],
  );

  const refreshDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const response = await fetchKnowledgeDocuments();
      setDocuments(response.documents);
      setForbiddenState(null);
    } catch (error) {
      if (!handleApiEntitlementOrAuthError(error)) {
        setFatalError(
          error instanceof Error ? error.message : "Failed to load AI knowledge documents.",
        );
      }
    } finally {
      setLoadingDocs(false);
    }
  }, [handleApiEntitlementOrAuthError]);

  const initializeWorkspace = useCallback(async () => {
    setFatalError(null);
    setInitializing(true);
    try {
      const resolved = await resolveAuthenticatedSession();
      if (!resolved) {
        router.replace("/login");
        return;
      }

      setProfile(resolved.profile);

      // Always verify against the protected `/api/v1/ai/documents` NestJS guard so
      // `ModuleEntitlementGuard` + `@RequireModule('ai')` is authoritatively enforced.
      try {
        const docsResponse = await fetchKnowledgeDocuments();
        setDocuments(docsResponse.documents);
        setForbiddenState(null);
      } catch (apiErr) {
        if (!handleApiEntitlementOrAuthError(apiErr)) {
          throw apiErr;
        }
      }
    } catch (error) {
      setFatalError(
        error instanceof Error
          ? error.message
          : "Unable to initialize AI Knowledge & RAG workspace.",
      );
    } finally {
      setInitializing(false);
    }
  }, [handleApiEntitlementOrAuthError, router]);

  useEffect(() => {
    void initializeWorkspace();
  }, [initializeWorkspace]);

  async function handleIngestSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setIngestFeedback(null);
    setIngesting(true);

    try {
      const created = await ingestKnowledgeDocument({
        title: docTitle,
        content: docContent,
        mimeType: docMimeType,
      });

      setDocuments((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      setDocTitle("");
      setDocContent("");
      setIngestFeedback({
        type: "success",
        text: `Ingested "${created.title}" into MinIO (${created.minioObjectKey}) and indexed ${created.chunkCount} vector chunk(s) in ai.KnowledgeEmbedding.`,
      });
    } catch (error) {
      if (handleApiEntitlementOrAuthError(error)) {
        return;
      }
      setIngestFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to ingest document.",
      });
    } finally {
      setIngesting(false);
    }
  }

  async function handleSemanticSearch(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSearchError(null);
    setSearching(true);

    try {
      const outcome = await searchKnowledgeBase({
        query: searchQuery,
        topK: searchTopK,
      });
      setSearchResults(outcome.results);
    } catch (error) {
      if (handleApiEntitlementOrAuthError(error)) {
        return;
      }
      setSearchError(error instanceof Error ? error.message : "Semantic vector search failed.");
    } finally {
      setSearching(false);
    }
  }

  async function handleSendChat(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || sendingChat) {
      return;
    }

    setChatError(null);
    setSendingChat(true);

    const optimisticUserTurn: UiChatMessage = {
      id: `user-${Date.now()}`,
      role: "USER",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, optimisticUserTurn]);
    setChatInput("");

    try {
      const reply = await sendAiChatMessage({
        message: trimmed,
        conversationId,
        topK: 4,
      });

      setConversationId(reply.conversationId);
      setChatMessages((prev) => [
        ...prev,
        {
          id: reply.messageId,
          role: "ASSISTANT",
          content: reply.answer,
          citations: reply.citations,
          model: reply.model,
          provider: reply.provider,
          createdAt: reply.createdAt,
        },
      ]);
    } catch (error) {
      if (handleApiEntitlementOrAuthError(error)) {
        return;
      }
      setChatError(error instanceof Error ? error.message : "RAG chat request failed.");
    } finally {
      setSendingChat(false);
    }
  }

  async function handleSignOut(): Promise<void> {
    await logoutWithApi();
    router.replace("/login");
  }

  if (initializing) {
    return (
      <main className="mx-auto flex min-h-screen max-w-6xl items-center justify-center bg-canvas px-6 text-ink-primary">
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:shadow-none">
          Verifying{" "}
          <code className="font-mono text-sky-700 dark:text-sky-300">
            @RequireModule(&apos;ai&apos;)
          </code>{" "}
          entitlement &amp; loading knowledge workspace...
        </div>
      </main>
    );
  }

  if (fatalError || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center bg-canvas px-6 text-ink-primary">
        <div className="rounded-2xl border border-rose-500/35 bg-rose-50/90 p-6 shadow-md dark:border-rose-500/30 dark:bg-rose-950/30 dark:shadow-none">
          <h1 className="text-lg font-semibold text-rose-900 dark:text-rose-200">
            AI Workspace Error
          </h1>
          <p className="mt-2 text-xs text-rose-800/90 dark:text-rose-200/80">
            {fatalError ?? "Unable to verify authenticated session."}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void initializeWorkspace()}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Retry
            </button>
            <Link
              href="/dashboard"
              className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Back to Dashboard
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Top Workspace Header */}
      <header className="border-b border-slate-200/90 bg-white/85 backdrop-blur dark:border-slate-800/90 dark:bg-slate-900/50">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg border border-sky-600/30 bg-sky-500/10 px-2.5 py-1 text-xs font-bold tracking-wide text-sky-700 transition hover:bg-sky-500/20 dark:border-sky-500/30 dark:text-sky-300"
            >
              ScientistShield
            </Link>
            <span className="text-xs text-slate-400 dark:text-slate-600">/</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              AI Research &amp; Knowledge RAG
            </span>
            <span className="rounded-full border border-indigo-600/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] text-indigo-700 dark:border-indigo-500/30 dark:text-indigo-300">
              Schema: ai • pgvector(1536)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemeToggle />
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-300">
              {profile.displayName}{" "}
              <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                ({profile.role})
              </span>
            </div>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:hover:border-slate-600 dark:hover:bg-slate-800"
            >
              &larr; Dashboard
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:border-rose-500/30 dark:text-rose-300"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Clean 403 Forbidden Entitlement Handling */}
        {forbiddenState ? (
          <section
            data-testid="ai-entitlement-locked"
            className="mx-auto my-12 max-w-2xl rounded-2xl border border-amber-500/40 bg-white p-8 shadow-xl dark:bg-slate-900/70"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-5 w-5"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 2a4 4 0 00-4 4v2H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-1V6a4 4 0 00-4-4zm2 6V6a2 2 0 10-4 0v2h4z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  HTTP 403 Forbidden • {forbiddenState.code}
                </span>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  AI Research &amp; RAG Module Not Entitled
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {forbiddenState.message}
            </p>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
              <div>Account: {profile.email}</div>
              <div className="mt-1">
                Tenant: {profile.tenant.name} ({profile.tenant.slug})
              </div>
              <div className="mt-1">
                Active Entitlements:{" "}
                <span className="text-emerald-700 dark:text-emerald-300">
                  {profile.entitledModules.length > 0
                    ? profile.entitledModules.join(", ")
                    : "none"}
                </span>
              </div>
              <div className="mt-1">
                Enforced Guard:{" "}
                <span className="text-sky-700 dark:text-sky-300">
                  JwtAuthGuard + ModuleEntitlementGuard (@RequireModule(&apos;ai&apos;))
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                Return to Workspace Dashboard
              </Link>
              <button
                type="button"
                onClick={() => void initializeWorkspace()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Re-check Entitlement
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Architecture Boundary Telemetry Strip */}
            <section className="mb-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/50 dark:shadow-none">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                    Tenant Knowledge RAG &amp; Internal FastAPI Gateway
                  </h1>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Raw documents persist in MinIO (
                    <code className="font-mono text-slate-800 dark:text-slate-300">
                      platform-assets
                    </code>
                    ), 1536-dim embeddings index in{" "}
                    <code className="font-mono text-slate-800 dark:text-slate-300">
                      ai.KnowledgeEmbedding
                    </code>{" "}
                    with zero cross-schema foreign keys, and all inference proxies privately through{" "}
                    <code className="font-mono text-sky-700 dark:text-sky-300">AiProxyService</code>
                    .
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Indexed Docs
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-emerald-700 dark:text-emerald-300">
                      {documents.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Vector Chunks
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-sky-700 dark:text-sky-300">
                      {documents.reduce((acc, doc) => acc + doc.chunkCount, 0)}
                    </div>
                  </div>
                  <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 sm:col-span-1 dark:border-slate-800 dark:bg-slate-950/70">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Tenant Scope
                    </div>
                    <div className="mt-0.5 truncate font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {profile.tenant.slug}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2-Column Workspace Grid */}
            <div className="grid gap-8 lg:grid-cols-12">
              {/* Left Column: Ingestion Form + Document List */}
              <div className="space-y-8 lg:col-span-5">
                {/* Knowledge Ingestion Form */}
                <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                        POST /api/v1/ai/documents
                      </span>
                      <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                        Ingest Knowledge Document
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDocTitle(SAMPLE_DOCUMENT_TITLE);
                        setDocMimeType("text/markdown");
                        setDocContent(SAMPLE_DOCUMENT_CONTENT);
                        setIngestFeedback(null);
                      }}
                      className="rounded-lg border border-sky-600/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:border-sky-500/30 dark:text-sky-300"
                    >
                      Load Sample Protocol
                    </button>
                  </div>

                  <form onSubmit={handleIngestSubmit} className="mt-4 space-y-4">
                    <div>
                      <label
                        htmlFor="doc-title"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Document Title
                      </label>
                      <input
                        id="doc-title"
                        type="text"
                        required
                        minLength={2}
                        maxLength={200}
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        placeholder="e.g., Cryo-Chamber Safety & Telemetry Spec"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="doc-mime"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Content Format (MinIO Object MIME)
                      </label>
                      <select
                        id="doc-mime"
                        value={docMimeType}
                        onChange={(e) => setDocMimeType(e.target.value as KnowledgeMimeType)}
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      >
                        <option value="text/markdown">Markdown (text/markdown)</option>
                        <option value="text/plain">Plain Text (text/plain)</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="doc-content"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Raw Text / Markdown Content
                      </label>
                      <textarea
                        id="doc-content"
                        required
                        minLength={10}
                        rows={8}
                        value={docContent}
                        onChange={(e) => setDocContent(e.target.value)}
                        placeholder="Paste domain documentation, SOPs, or technical specifications..."
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
                      />
                    </div>

                    {ingestFeedback && (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                          ingestFeedback.type === "success"
                            ? "border-emerald-500/35 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200"
                            : "border-rose-500/35 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
                        }`}
                      >
                        {ingestFeedback.text}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={ingesting}
                      className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:shadow-none dark:hover:bg-sky-400"
                    >
                      {ingesting
                        ? "Uploading to MinIO & Generating 1536-dim Embeddings..."
                        : "Ingest into MinIO + pgvector"}
                    </button>
                  </form>
                </section>

                {/* Ingested Documents List */}
                <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                        GET /api/v1/ai/documents
                      </span>
                      <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                        Workspace Knowledge Corpus ({documents.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => void refreshDocuments()}
                      disabled={loadingDocs}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white"
                    >
                      {loadingDocs ? "Syncing..." : "Refresh"}
                    </button>
                  </div>

                  {documents.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-6 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                      No documents ingested for tenant{" "}
                      <strong className="text-slate-900 dark:text-slate-200">
                        {profile.tenant.slug}
                      </strong>{" "}
                      yet. Load the sample protocol above or paste your own Markdown to populate
                      MinIO &amp; <code className="font-mono">pgvector</code>.
                    </div>
                  ) : (
                    <ul className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1">
                      {documents.map((doc) => (
                        <li
                          key={doc.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-950/80"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                              {doc.title}
                            </h3>
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                doc.status === "READY"
                                  ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-300"
                                  : doc.status === "FAILED"
                                    ? "border-rose-600/30 bg-rose-500/10 text-rose-700 dark:border-rose-500/30 dark:text-rose-300"
                                    : "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:border-amber-500/30 dark:text-amber-300"
                              }`}
                            >
                              {doc.status}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                            <span>{doc.chunkCount} chunk(s)</span>
                            <span>•</span>
                            <span>{doc.byteSize.toLocaleString()} B</span>
                            <span>•</span>
                            <span>{doc.mimeType}</span>
                          </div>

                          <div
                            className="mt-1.5 truncate font-mono text-[10px] text-slate-500"
                            title={doc.minioObjectKey}
                          >
                            MinIO: {doc.minioObjectKey}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Right Column: Grounded RAG Chat + Semantic Search Tester */}
              <div className="space-y-8 lg:col-span-7">
                {/* Grounded RAG Chat UI */}
                <section className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800/80">
                    <div>
                      <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                        POST /api/v1/ai/chat
                      </span>
                      <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                        Grounded Knowledge RAG Assistant
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      {conversationId && (
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10px] text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                          Conv: {conversationId.slice(0, 8)}...
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setConversationId(undefined);
                          setChatMessages([]);
                          setChatError(null);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white"
                      >
                        New Chat
                      </button>
                    </div>
                  </div>

                  {/* Conversation Transcript */}
                  <div className="mt-4 max-h-[420px] min-h-[260px] space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800/90 dark:bg-slate-950/70">
                    {chatMessages.length === 0 ? (
                      <div className="flex h-52 flex-col items-center justify-center text-center">
                        <p className="max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          Ask questions grounded in your tenant&apos;s ingested documents. The
                          NestJS{" "}
                          <code className="font-mono text-slate-800 dark:text-slate-300">ai</code>{" "}
                          gateway retrieves top-K{" "}
                          <code className="font-mono text-slate-800 dark:text-slate-300">
                            pgvector
                          </code>{" "}
                          chunks and proxies grounded generation to{" "}
                          <code className="font-mono text-sky-700 dark:text-sky-300">
                            apps/ai-service
                          </code>
                          .
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          {[
                            "What port and key rotation interval does telemetry transport use?",
                            "What happens if a sensor exceeds 5.8 Kelvin?",
                          ].map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              onClick={() => setChatInput(prompt)}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] text-sky-700 shadow-sm transition hover:border-sky-500/40 hover:bg-sky-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-sky-300 dark:shadow-none dark:hover:bg-slate-800"
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-xl border p-4 ${
                            msg.role === "USER"
                              ? "ml-8 border-sky-500/35 bg-sky-50/80 dark:border-sky-500/30 dark:bg-sky-950/25"
                              : "mr-4 border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span
                              className={`font-mono font-semibold ${
                                msg.role === "USER"
                                  ? "text-sky-700 dark:text-sky-300"
                                  : "text-emerald-700 dark:text-emerald-300"
                              }`}
                            >
                              {msg.role === "USER" ? "YOU" : "RAG ASSISTANT"}
                            </span>
                            {msg.model && (
                              <span className="font-mono text-[10px] text-slate-500">
                                {msg.provider} • {msg.model}
                              </span>
                            )}
                          </div>

                          <div className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                            {msg.content}
                          </div>

                          {msg.citations && msg.citations.length > 0 && (
                            <div className="mt-3 border-t border-slate-200 pt-2.5 dark:border-slate-800/90">
                              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Retrieved pgvector Citations ({msg.citations.length})
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {msg.citations.map((cite) => (
                                  <span
                                    key={cite.id}
                                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10px] text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                                    title={cite.content}
                                  >
                                    {cite.documentTitle} #{cite.chunkIndex} (sim:{" "}
                                    {cite.similarity.toFixed(3)})
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {chatError && (
                    <div className="mt-3 rounded-xl border border-rose-500/35 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
                      {chatError}
                    </div>
                  )}

                  <form onSubmit={handleSendChat} className="mt-4 flex gap-2.5">
                    <input
                      type="text"
                      required
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask a grounded question across your workspace documents..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={sendingChat || chatInput.trim().length === 0}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:shadow-none dark:hover:bg-emerald-400"
                    >
                      {sendingChat ? "Querying..." : "Send"}
                    </button>
                  </form>
                </section>

                {/* Semantic Search Tester */}
                <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-none">
                  <div>
                    <span className="font-mono text-[11px] text-sky-700 dark:text-sky-300">
                      POST /api/v1/ai/search • pgvector (&lt;=&gt; cosine distance)
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                      Semantic Vector Search Tester
                    </h2>
                  </div>

                  <form
                    onSubmit={handleSemanticSearch}
                    className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                  >
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search concepts, thresholds, or protocol identifiers..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
                    />
                    <select
                      aria-label="Top K results"
                      value={searchTopK}
                      onChange={(e) => setSearchTopK(Number(e.target.value))}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      <option value={3}>Top 3</option>
                      <option value={4}>Top 4</option>
                      <option value={6}>Top 6</option>
                      <option value={10}>Top 10</option>
                    </select>
                    <button
                      type="submit"
                      disabled={searching}
                      className="rounded-xl border border-sky-600/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-800 transition hover:bg-sky-500/25 disabled:opacity-50 dark:border-sky-500/40 dark:text-sky-200"
                    >
                      {searching ? "Searching..." : "Run Search"}
                    </button>
                  </form>

                  {searchError && (
                    <div className="mt-3 rounded-xl border border-rose-500/35 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
                      {searchError}
                    </div>
                  )}

                  {searchResults !== null && (
                    <div className="mt-4 space-y-3">
                      {searchResults.length === 0 ? (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                          No vector chunks matched in tenant{" "}
                          <code className="font-mono text-slate-800 dark:text-slate-300">
                            {profile.tenant.slug}
                          </code>
                          .
                        </div>
                      ) : (
                        searchResults.map((hit, index) => (
                          <div
                            key={hit.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-950/80"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                                  #{index + 1}
                                </span>
                                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {hit.documentTitle}
                                </span>
                                <span className="font-mono text-[11px] text-slate-500">
                                  (chunk #{hit.chunkIndex})
                                </span>
                              </div>
                              <div className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                                similarity: {hit.similarity.toFixed(4)}{" "}
                                <span className="text-slate-500">
                                  (dist: {hit.distance.toFixed(4)})
                                </span>
                              </div>
                            </div>
                            <p className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                              {hit.content}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
