import { z } from "zod";
import { createApiSuccessResponseSchema } from "./api";

export const KNOWLEDGE_DOCUMENT_STATUSES = ["PROCESSING", "READY", "FAILED"] as const;
export const KnowledgeDocumentStatusSchema = z.enum(KNOWLEDGE_DOCUMENT_STATUSES);
export type KnowledgeDocumentStatus = z.infer<typeof KnowledgeDocumentStatusSchema>;

export const KNOWLEDGE_MIME_TYPES = ["text/plain", "text/markdown"] as const;
export const KnowledgeMimeTypeSchema = z.enum(KNOWLEDGE_MIME_TYPES);
export type KnowledgeMimeType = z.infer<typeof KnowledgeMimeTypeSchema>;

export const AI_MESSAGE_ROLES = ["USER", "ASSISTANT", "SYSTEM"] as const;
export const AiMessageRoleSchema = z.enum(AI_MESSAGE_ROLES);
export type AiMessageRole = z.infer<typeof AiMessageRoleSchema>;

export const IngestDocumentRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Document title must be at least 2 characters")
    .max(200, "Document title must be at most 200 characters"),
  content: z
    .string()
    .trim()
    .min(10, "Document content must be at least 10 characters")
    .max(250_000, "Document content exceeds maximum size of 250,000 characters"),
  mimeType: KnowledgeMimeTypeSchema.default("text/markdown"),
});
export type IngestDocumentRequest = z.input<typeof IngestDocumentRequestSchema>;
export type ParsedIngestDocumentRequest = z.output<typeof IngestDocumentRequestSchema>;

export const KnowledgeDocumentSummarySchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  uploadedByUserId: z.string().uuid(),
  title: z.string().min(1),
  minioObjectKey: z.string().min(1),
  mimeType: z.string().min(1),
  status: KnowledgeDocumentStatusSchema,
  chunkCount: z.number().int().nonnegative(),
  byteSize: z.number().int().nonnegative(),
  errorMessage: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type KnowledgeDocumentSummary = z.infer<typeof KnowledgeDocumentSummarySchema>;

export const KnowledgeDocumentListResponseSchema = z.object({
  documents: z.array(KnowledgeDocumentSummarySchema),
});
export type KnowledgeDocumentListResponse = z.infer<typeof KnowledgeDocumentListResponseSchema>;

export const SemanticSearchRequestSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Search query must be at least 2 characters")
    .max(4_000, "Search query must be at most 4,000 characters"),
  topK: z.coerce.number().int().min(1).max(20).default(5),
  minSimilarity: z.coerce.number().min(-1).max(1).optional(),
  documentId: z.string().uuid().optional(),
});
export type SemanticSearchRequest = z.input<typeof SemanticSearchRequestSchema>;
export type ParsedSemanticSearchRequest = z.output<typeof SemanticSearchRequestSchema>;

export const SemanticSearchResultSchema = z.object({
  id: z.string().uuid(),
  documentId: z.string().uuid(),
  documentTitle: z.string(),
  minioObjectKey: z.string(),
  chunkIndex: z.number().int().nonnegative(),
  content: z.string(),
  similarity: z.number(),
  distance: z.number().nonnegative(),
  metadata: z.record(z.unknown()).nullable().optional(),
});
export type SemanticSearchResult = z.infer<typeof SemanticSearchResultSchema>;

export const SemanticSearchResponseSchema = z.object({
  query: z.string(),
  results: z.array(SemanticSearchResultSchema),
});
export type SemanticSearchResponse = z.infer<typeof SemanticSearchResponseSchema>;

export const AiChatHistoryMessageSchema = z.object({
  role: AiMessageRoleSchema,
  content: z.string().min(1).max(16_000),
});
export type AiChatHistoryMessage = z.infer<typeof AiChatHistoryMessageSchema>;

export const AiChatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(8_000, "Message must be at most 8,000 characters"),
  conversationId: z.string().uuid().optional(),
  topK: z.coerce.number().int().min(1).max(12).default(4),
});
export type AiChatRequest = z.input<typeof AiChatRequestSchema>;
export type ParsedAiChatRequest = z.output<typeof AiChatRequestSchema>;

export const AiChatResponseSchema = z.object({
  conversationId: z.string().uuid(),
  messageId: z.string().uuid(),
  answer: z.string(),
  citations: z.array(SemanticSearchResultSchema),
  model: z.string(),
  provider: z.string(),
  createdAt: z.string().datetime(),
});
export type AiChatResponse = z.infer<typeof AiChatResponseSchema>;

export const IngestDocumentApiResponseSchema = createApiSuccessResponseSchema(
  KnowledgeDocumentSummarySchema,
);
export type IngestDocumentApiResponse = z.infer<typeof IngestDocumentApiResponseSchema>;

export const KnowledgeDocumentListApiResponseSchema = createApiSuccessResponseSchema(
  KnowledgeDocumentListResponseSchema,
);
export type KnowledgeDocumentListApiResponse = z.infer<
  typeof KnowledgeDocumentListApiResponseSchema
>;

export const SemanticSearchApiResponseSchema = createApiSuccessResponseSchema(
  SemanticSearchResponseSchema,
);
export type SemanticSearchApiResponse = z.infer<typeof SemanticSearchApiResponseSchema>;

export const AiChatApiResponseSchema = createApiSuccessResponseSchema(AiChatResponseSchema);
export type AiChatApiResponse = z.infer<typeof AiChatApiResponseSchema>;
