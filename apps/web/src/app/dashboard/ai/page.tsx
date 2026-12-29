"use client";

import type {
  KnowledgeDocumentSummary,
  KnowledgeMimeType,
  SemanticSearchResult,
} from "@repo/contracts";
import {
  Bot,
  Cpu,
  Database,
  FileText,
  Lock,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Badge,
  Button,
  EmptyState,
  GlassPanel,
  InputField,
  NoticeBanner,
  SegmentedTabs,
  SelectField,
  Skeleton,
  TextareaField,
} from "@/components/ui/primitives";
import {
  fetchKnowledgeDocuments,
  ingestKnowledgeDocument,
  searchKnowledgeBase,
  sendAiChatMessage,
} from "@/lib/ai-api";
import { AuthApiClientError } from "@/lib/auth-api";
import { useWorkspaceSession } from "@/lib/use-workspace-session";

type AiTabKey = "all" | "chat" | "corpus" | "search" | "models";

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
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-96 w-full" />
        </main>
      }
    >
      <AiWorkspaceContent />
    </Suspense>
  );
}

function AiWorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, setProfile, loading, error, reloadSession } = useWorkspaceSession();

  const [activeTab, setActiveTab] = useState<AiTabKey>("all");
  const [forbiddenState, setForbiddenState] = useState<{
    code: string;
    message: string;
  } | null>(null);
  const [fatalCorpusError, setFatalCorpusError] = useState<string | null>(null);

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

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (
      tab === "all" ||
      tab === "chat" ||
      tab === "corpus" ||
      tab === "search" ||
      tab === "models"
    ) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const handleApiEntitlementOrAuthError = useCallback(
    (err: unknown): boolean => {
      if (err instanceof AuthApiClientError) {
        if (err.status === 401) {
          router.replace("/login");
          return true;
        }
        if (err.status === 403) {
          setForbiddenState({
            code: err.code,
            message: err.message,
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
    setFatalCorpusError(null);
    try {
      const response = await fetchKnowledgeDocuments();
      setDocuments(response.documents);
      setForbiddenState(null);
    } catch (err) {
      if (!handleApiEntitlementOrAuthError(err)) {
        setFatalCorpusError(
          err instanceof Error ? err.message : "Failed to load AI knowledge documents.",
        );
      }
    } finally {
      setLoadingDocs(false);
    }
  }, [handleApiEntitlementOrAuthError]);

  useEffect(() => {
    if (profile) {
      void refreshDocuments();
    }
  }, [profile, refreshDocuments]);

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
    } catch (err) {
      if (handleApiEntitlementOrAuthError(err)) {
        return;
      }
      setIngestFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to ingest document.",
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
    } catch (err) {
      if (handleApiEntitlementOrAuthError(err)) {
        return;
      }
      setSearchError(err instanceof Error ? err.message : "Semantic vector search failed.");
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
    } catch (err) {
      if (handleApiEntitlementOrAuthError(err)) {
        return;
      }
      setChatError(err instanceof Error ? err.message : "RAG chat request failed.");
    } finally {
      setSendingChat(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 lg:col-span-5" />
          <Skeleton className="h-96 lg:col-span-7" />
        </div>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <GlassPanel elevated>
          <h1 className="font-display text-lg font-bold text-ink-primary">AI Workspace Error</h1>
          <p className="mt-2 text-xs text-ink-secondary">
            {error ?? "Unable to verify authenticated session."}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => void reloadSession()}>
              Retry
            </Button>
            <Link href="/dashboard" className="ss-btn-primary px-4 py-2 text-xs">
              Back to Dashboard
            </Link>
            <ThemeToggle compact />
          </div>
        </GlassPanel>
      </main>
    );
  }

  const totalVectorChunks = documents.reduce((acc, doc) => acc + doc.chunkCount, 0);

  return (
    <AppShell
      profile={profile}
      onProfileRefreshed={setProfile}
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Artificial Intelligence" },
      ]}
    >
      {forbiddenState ? (
        <section
          data-testid="ai-entitlement-locked"
          className="mx-auto my-8 max-w-2xl"
        >
          <GlassPanel elevated className="p-7 sm:p-8">
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300">
                <Lock aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <Badge tone="warning">HTTP 403 Forbidden • {forbiddenState.code}</Badge>
                <h1 className="mt-1.5 font-display text-xl font-extrabold text-ink-primary">
                  AI Research &amp; RAG Module Not Entitled
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
              {forbiddenState.message}
            </p>

            <div className="mt-5 rounded-2xl border border-border-subtle bg-surface-muted/70 p-4 font-mono text-xs text-ink-secondary dark:bg-[#071426]">
              <div>Account: {profile.email}</div>
              <div className="mt-1">
                Tenant: {profile.tenant.name} ({profile.tenant.slug})
              </div>
              <div className="mt-1">
                Active Entitlements:{" "}
                <span className="font-semibold text-emerald-600 dark:text-emerald-300">
                  {profile.entitledModules.length > 0
                    ? profile.entitledModules.join(", ")
                    : "none"}
                </span>
              </div>
              <div className="mt-1">
                Enforced Guard:{" "}
                <span className="text-accent">
                  JwtAuthGuard + ModuleEntitlementGuard (@RequireModule(&apos;ai&apos;))
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard" className="ss-btn-primary px-5 py-2.5 text-xs">
                Return to Workspace Dashboard
              </Link>
              <Button variant="secondary" size="sm" onClick={() => void refreshDocuments()}>
                Re-check Entitlement
              </Button>
            </div>
          </GlassPanel>
        </section>
      ) : (
        <div className="space-y-6">
          {/* AI Module Hero Telemetry & View Switcher */}
          <GlassPanel className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="ai" dot>
                  Schema: ai • pgvector(1536) • Internal FastAPI Proxy
                </Badge>
                <span className="font-mono text-xs text-ink-muted">
                  Tenant: {profile.tenant.slug}
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-primary">
                Artificial Intelligence &amp; Knowledge RAG
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                Documents persist in MinIO (<code className="font-mono">platform-assets</code>),
                1536-dim vectors index in <code className="font-mono">ai.KnowledgeEmbedding</code>,
                and inference routes exclusively through <code className="font-mono">AiProxyService</code>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 dark:border-cyan-400/30 dark:bg-cyan-400/10">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Indexed Docs
                  </div>
                  <div className="mt-0.5 font-display text-lg font-extrabold text-ink-primary">
                    {documents.length}
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Vector Chunks
                  </div>
                  <div className="mt-0.5 font-display text-lg font-extrabold text-ink-primary">
                    {totalVectorChunks}
                  </div>
                </div>
              </div>
            </div>
          </GlassPanel>

          {/* Sub-Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedTabs<AiTabKey>
              label="AI Workspace sections"
              activeKey={activeTab}
              onChange={setActiveTab}
              tabs={[
                { key: "all", label: "Unified Studio" },
                { key: "chat", label: "RAG Assistant", badge: chatMessages.length || undefined },
                { key: "corpus", label: "Knowledge Corpus", badge: documents.length },
                { key: "search", label: "Vector Search" },
                { key: "models", label: "Models & Agents" },
              ]}
            />
          </div>

          {fatalCorpusError && (
            <NoticeBanner tone="danger" title="AI Gateway Error">
              {fatalCorpusError}
            </NoticeBanner>
          )}

          {/* Models & Agents Reference View */}
          {activeTab === "models" && (
            <div className="grid gap-5 md:grid-cols-3">
              <GlassPanel interactive>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/12 text-accent">
                  <Cpu aria-hidden="true" className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-display text-base font-bold text-ink-primary">
                  1536-Dim Embedding Pipeline
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Documents are chunked deterministically by{" "}
                  <code className="font-mono">TextChunker</code> in NestJS, embedded via{" "}
                  <code className="font-mono">apps/ai-service</code> (supporting{" "}
                  <code className="font-mono">auto | local | openai | gemini</code> providers), and
                  indexed in <code className="font-mono">ai.KnowledgeEmbedding</code>.
                </p>
              </GlassPanel>

              <GlassPanel interactive>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/35 bg-violet-500/12 text-violet-500">
                  <Bot aria-hidden="true" className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-display text-base font-bold text-ink-primary">
                  Grounded RAG Agent Architecture
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  User prompts never reach <code className="font-mono">apps/ai-service</code>{" "}
                  directly from the browser. NestJS validates JWT +{" "}
                  <code className="font-mono">@RequireModule(&apos;ai&apos;)</code>, retrieves
                  tenant-scoped cosine chunks (<code className="font-mono">&lt;=&gt;</code>), and
                  proxies generation over loopback with <code className="font-mono">X-Internal-Token</code>.
                </p>
              </GlassPanel>

              <GlassPanel interactive>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/12 text-emerald-500">
                  <Database aria-hidden="true" className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-display text-base font-bold text-ink-primary">
                  MinIO + MultiSchema Isolation
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Raw payloads store in MinIO under tenant-prefixed keys while{" "}
                  <code className="font-mono">AiConversation</code> and{" "}
                  <code className="font-mono">AiMessage</code> remain strictly isolated inside the{" "}
                  <code className="font-mono">ai</code> PostgreSQL schema.
                </p>
              </GlassPanel>
            </div>
          )}

          {/* Main RAG Interactive Workspace Grid */}
          {activeTab !== "models" && (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left Column: Ingestion Form + Knowledge Corpus */}
              {(activeTab === "all" || activeTab === "corpus") && (
                <div
                  className={`space-y-6 ${
                    activeTab === "corpus" ? "lg:col-span-12" : "lg:col-span-5"
                  }`}
                >
                  <GlassPanel>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] text-accent">
                          POST /api/v1/ai/documents
                        </span>
                        <h2 className="mt-0.5 font-display text-base font-bold text-ink-primary">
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
                        className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold text-accent transition hover:bg-sky-500/20"
                      >
                        <Sparkles aria-hidden="true" className="h-3 w-3" />
                        <span>Load Sample Protocol</span>
                      </button>
                    </div>

                    <form onSubmit={handleIngestSubmit} className="mt-4 space-y-4">
                      <InputField
                        id="doc-title"
                        type="text"
                        required
                        minLength={2}
                        maxLength={200}
                        label="Document Title"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        placeholder="e.g., Cryo-Chamber Safety & Telemetry Spec"
                      />

                      <SelectField
                        id="doc-mime"
                        label="Content Format (MinIO Object MIME)"
                        value={docMimeType}
                        onChange={(e) => setDocMimeType(e.target.value as KnowledgeMimeType)}
                      >
                        <option value="text/markdown">Markdown (text/markdown)</option>
                        <option value="text/plain">Plain Text (text/plain)</option>
                      </SelectField>

                      <TextareaField
                        id="doc-content"
                        required
                        minLength={10}
                        rows={7}
                        label="Raw Text / Markdown Content"
                        value={docContent}
                        onChange={(e) => setDocContent(e.target.value)}
                        placeholder="Paste domain documentation, SOPs, or technical specifications..."
                        className="font-mono text-xs"
                      />

                      {ingestFeedback && (
                        <NoticeBanner
                          tone={ingestFeedback.type === "success" ? "success" : "danger"}
                        >
                          {ingestFeedback.text}
                        </NoticeBanner>
                      )}

                      <Button
                        type="submit"
                        loading={ingesting}
                        leftIcon={<UploadCloud aria-hidden="true" className="h-4 w-4" />}
                        className="w-full"
                      >
                        {ingesting
                          ? "Uploading to MinIO & Generating 1536-dim Embeddings..."
                          : "Ingest into MinIO + pgvector"}
                      </Button>
                    </form>
                  </GlassPanel>

                  {/* Workspace Knowledge Corpus */}
                  <GlassPanel>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] text-accent">
                          GET /api/v1/ai/documents
                        </span>
                        <h2 className="mt-0.5 font-display text-base font-bold text-ink-primary">
                          Workspace Knowledge Corpus ({documents.length})
                        </h2>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={loadingDocs}
                        onClick={() => void refreshDocuments()}
                        leftIcon={
                          <RefreshCw
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 ${loadingDocs ? "animate-spin" : ""}`}
                          />
                        }
                      >
                        {loadingDocs ? "Syncing..." : "Refresh"}
                      </Button>
                    </div>

                    {documents.length === 0 ? (
                      <div className="mt-4">
                        <EmptyState
                          icon={<FileText className="h-5 w-5" />}
                          title="No documents ingested yet"
                          description={`Load the sample protocol above or paste your own Markdown to populate MinIO and pgvector for tenant "${profile.tenant.slug}".`}
                        />
                      </div>
                    ) : (
                      <ul
                        tabIndex={0}
                        aria-label="Ingested knowledge documents"
                        className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1 focus-visible:rounded-xl"
                      >
                        {documents.map((doc) => (
                          <li
                            key={doc.id}
                            className="rounded-2xl border border-border-subtle bg-surface-muted/60 p-3.5 dark:bg-[#071426]/85"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-xs font-bold text-ink-primary">{doc.title}</h3>
                              <Badge
                                tone={
                                  doc.status === "READY"
                                    ? "success"
                                    : doc.status === "FAILED"
                                      ? "danger"
                                      : "warning"
                                }
                              >
                                {doc.status}
                              </Badge>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] text-ink-secondary">
                              <span>{doc.chunkCount} chunk(s)</span>
                              <span>•</span>
                              <span>{doc.byteSize.toLocaleString()} B</span>
                              <span>•</span>
                              <span>{doc.mimeType}</span>
                            </div>
                            <div
                              className="mt-1.5 truncate font-mono text-[10px] text-ink-muted"
                              title={doc.minioObjectKey}
                            >
                              MinIO: {doc.minioObjectKey}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </GlassPanel>
                </div>
              )}

              {/* Right Column: Grounded RAG Chat + Semantic Search Tester */}
              {(activeTab === "all" || activeTab === "chat" || activeTab === "search") && (
                <div
                  className={`space-y-6 ${
                    activeTab === "all" ? "lg:col-span-7" : "lg:col-span-12"
                  }`}
                >
                  {(activeTab === "all" || activeTab === "chat") && (
                    <GlassPanel className="flex flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                        <div>
                          <span className="font-mono text-[11px] text-accent">
                            POST /api/v1/ai/chat
                          </span>
                          <h2 className="mt-0.5 font-display text-base font-bold text-ink-primary">
                            Grounded Knowledge RAG Assistant
                          </h2>
                        </div>

                        <div className="flex items-center gap-2">
                          {conversationId && (
                            <Badge tone="neutral">Conv: {conversationId.slice(0, 8)}…</Badge>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setConversationId(undefined);
                              setChatMessages([]);
                              setChatError(null);
                            }}
                          >
                            New Chat
                          </Button>
                        </div>
                      </div>

                      <div
                        tabIndex={0}
                        role="region"
                        aria-label="RAG conversation transcript"
                        className="mt-4 max-h-[430px] min-h-[260px] space-y-4 overflow-y-auto rounded-2xl border border-border-subtle bg-surface-muted/55 p-4 dark:bg-[#061223]/90"
                      >
                        {chatMessages.length === 0 ? (
                          <div className="flex h-52 flex-col items-center justify-center text-center">
                            <MessageSquare
                              aria-hidden="true"
                              className="mb-2.5 h-6 w-6 text-accent"
                            />
                            <p className="max-w-md text-xs leading-relaxed text-ink-secondary">
                              Ask questions grounded in your tenant&apos;s ingested documents. The
                              NestJS <code className="font-mono">ai</code> gateway retrieves top-K{" "}
                              <code className="font-mono">pgvector</code> chunks and proxies
                              generation to <code className="font-mono">apps/ai-service</code>.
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
                                  className="rounded-full border border-border-strong bg-surface px-3.5 py-1.5 text-[11px] font-medium text-accent transition hover:border-accent dark:bg-[#0B1D34]"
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
                              className={`rounded-2xl border p-4 ${
                                msg.role === "USER"
                                  ? "ml-6 border-sky-500/35 bg-sky-500/10 dark:border-cyan-400/30 dark:bg-cyan-400/10"
                                  : "mr-4 border-border-subtle bg-surface dark:bg-[#0B1E36]"
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <span
                                  className={`font-mono font-bold ${
                                    msg.role === "USER" ? "text-accent" : "text-emerald-500"
                                  }`}
                                >
                                  {msg.role === "USER" ? "YOU" : "RAG ASSISTANT"}
                                </span>
                                {msg.model && (
                                  <span className="font-mono text-[10px] text-ink-muted">
                                    {msg.provider} • {msg.model}
                                  </span>
                                )}
                              </div>
                              <div className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-ink-primary">
                                {msg.content}
                              </div>
                              {msg.citations && msg.citations.length > 0 && (
                                <div className="mt-3 border-t border-border-subtle pt-2.5">
                                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                                    Retrieved pgvector Citations ({msg.citations.length})
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {msg.citations.map((cite) => (
                                      <span
                                        key={cite.id}
                                        title={cite.content}
                                        className="rounded-lg border border-border-subtle bg-surface-muted px-2 py-1 font-mono text-[10px] text-ink-secondary dark:bg-[#071426]"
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
                        <div className="mt-3">
                          <NoticeBanner tone="danger">{chatError}</NoticeBanner>
                        </div>
                      )}

                      <form onSubmit={handleSendChat} className="mt-4 flex gap-2.5">
                        <input
                          type="text"
                          required
                          aria-label="Ask a grounded question"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="Ask a grounded question across your workspace documents..."
                          className="min-w-0 flex-1 rounded-full border border-border-strong/80 bg-surface px-4 py-2.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent focus:outline-none dark:bg-[#071426]"
                        />
                        <Button
                          type="submit"
                          loading={sendingChat}
                          disabled={chatInput.trim().length === 0}
                          rightIcon={<Send aria-hidden="true" className="h-3.5 w-3.5" />}
                        >
                          {sendingChat ? "Querying..." : "Send"}
                        </Button>
                      </form>
                    </GlassPanel>
                  )}

                  {(activeTab === "all" || activeTab === "search") && (
                    <GlassPanel>
                      <div>
                        <span className="font-mono text-[11px] text-accent">
                          POST /api/v1/ai/search • pgvector (&lt;=&gt; cosine distance)
                        </span>
                        <h2 className="mt-0.5 font-display text-base font-bold text-ink-primary">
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
                          aria-label="Semantic search query"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search concepts, thresholds, or protocol identifiers..."
                          className="min-w-0 flex-1 rounded-full border border-border-strong/80 bg-surface px-4 py-2.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent focus:outline-none dark:bg-[#071426]"
                        />
                        <select
                          aria-label="Top K results"
                          value={searchTopK}
                          onChange={(e) => setSearchTopK(Number(e.target.value))}
                          className="rounded-full border border-border-strong/80 bg-surface px-3.5 py-2 font-mono text-xs text-ink-primary focus:border-accent focus:outline-none dark:bg-[#071426]"
                        >
                          <option value={3}>Top 3</option>
                          <option value={4}>Top 4</option>
                          <option value={6}>Top 6</option>
                          <option value={10}>Top 10</option>
                        </select>
                        <Button
                          type="submit"
                          variant="secondary"
                          loading={searching}
                          leftIcon={<Search aria-hidden="true" className="h-3.5 w-3.5" />}
                        >
                          {searching ? "Searching..." : "Run Search"}
                        </Button>
                      </form>

                      {searchError && (
                        <div className="mt-3">
                          <NoticeBanner tone="danger">{searchError}</NoticeBanner>
                        </div>
                      )}

                      {searchResults !== null && (
                        <div className="mt-4 space-y-3">
                          {searchResults.length === 0 ? (
                            <div className="rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 text-xs text-ink-muted">
                              No vector chunks matched in tenant{" "}
                              <code className="font-mono text-ink-primary">
                                {profile.tenant.slug}
                              </code>
                              .
                            </div>
                          ) : (
                            searchResults.map((hit, index) => (
                              <div
                                key={hit.id}
                                className="rounded-2xl border border-border-subtle bg-surface-muted/60 p-4 dark:bg-[#071426]/85"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <Badge tone="ai">#{index + 1}</Badge>
                                    <span className="text-xs font-bold text-ink-primary">
                                      {hit.documentTitle}
                                    </span>
                                    <span className="font-mono text-[11px] text-ink-muted">
                                      (chunk #{hit.chunkIndex})
                                    </span>
                                  </div>
                                  <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                                    similarity: {hit.similarity.toFixed(4)}{" "}
                                    <span className="text-ink-muted">
                                      (dist: {hit.distance.toFixed(4)})
                                    </span>
                                  </div>
                                </div>
                                <p className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-ink-secondary">
                                  {hit.content}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </GlassPanel>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
