import { randomUUID } from "node:crypto";
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type {
  AiChatResponse,
  KnowledgeDocumentListResponse,
  KnowledgeDocumentSummary,
  ParsedAiChatRequest,
  ParsedIngestDocumentRequest,
  ParsedSemanticSearchRequest,
  SemanticSearchResponse,
  SemanticSearchResult,
} from "@repo/contracts";
import { Prisma, type KnowledgeDocument } from "@repo/database";
import { DatabaseService } from "../../database/database.module";
import type { AuthenticatedRequestUser } from "../core";
import { AiProxyService } from "./ai-proxy/ai-proxy.service";
import { chunkDocumentText } from "./rag/text-chunker";
import { AiStorageService } from "./storage/ai-storage.service";

const EXPECTED_EMBEDDING_DIM = 1536;

interface RawVectorSearchRow {
  id: string;
  documentId: string;
  documentTitle: string;
  minioObjectKey: string;
  chunkIndex: number;
  content: string;
  metadata: Record<string, unknown> | null;
  distance: number;
}

/**
 * Domain service for the `ai` bounded context (`@@schema("ai")`).
 *
 * ARCHITECTURE BOUNDARIES (AGENTS.md):
 * - Queries ONLY `ai` PostgreSQL schema models (`KnowledgeDocument`, `KnowledgeEmbedding`,
 *   `AiConversation`, `AiMessage`). Zero cross-schema SQL joins or foreign keys.
 * - Routes all embedding & LLM requests exclusively through `AiProxyService`.
 */
@Injectable()
export class AiService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly aiProxyService: AiProxyService,
    private readonly aiStorageService: AiStorageService,
  ) {}

  private formatPgVectorLiteral(vector: number[]): string {
    if (!Array.isArray(vector) || vector.length !== EXPECTED_EMBEDDING_DIM) {
      throw new BadGatewayException({
        code: "INVALID_EMBEDDING_DIMENSIONS",
        message: `Expected ${EXPECTED_EMBEDDING_DIM}-dim embedding vector from internal AI service`,
      });
    }

    const formattedCoords = vector.map((coord) => {
      const numeric = Number(coord);
      if (!Number.isFinite(numeric)) {
        throw new BadGatewayException({
          code: "INVALID_EMBEDDING_VALUE",
          message: "Internal AI service returned non-finite embedding coordinate",
        });
      }
      return numeric.toFixed(8);
    });

    return `[${formattedCoords.join(",")}]`;
  }

  private toDocumentSummary(doc: KnowledgeDocument): KnowledgeDocumentSummary {
    return {
      id: doc.id,
      tenantId: doc.tenantId,
      uploadedByUserId: doc.uploadedByUserId,
      title: doc.title,
      minioObjectKey: doc.minioObjectKey,
      mimeType: doc.mimeType,
      status: doc.status,
      chunkCount: doc.chunkCount,
      byteSize: doc.byteSize,
      errorMessage: doc.errorMessage,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  async ingestDocument(
    principal: AuthenticatedRequestUser,
    input: ParsedIngestDocumentRequest,
  ): Promise<KnowledgeDocumentSummary> {
    const chunks = chunkDocumentText(input.content);
    if (chunks.length === 0) {
      throw new BadRequestException({
        code: "EMPTY_DOCUMENT_CONTENT",
        message: "Document content did not yield any indexable text chunks",
      });
    }

    const documentId = randomUUID();
    const uploadedArtifact = await this.aiStorageService.uploadKnowledgeDocument({
      tenantId: principal.tenantId,
      documentId,
      title: input.title,
      content: input.content,
      mimeType: input.mimeType,
    });

    await this.databaseService.knowledgeDocument.create({
      data: {
        id: documentId,
        tenantId: principal.tenantId,
        uploadedByUserId: principal.userId,
        title: input.title,
        minioObjectKey: uploadedArtifact.objectKey,
        mimeType: input.mimeType,
        status: "PROCESSING",
        chunkCount: 0,
        byteSize: uploadedArtifact.byteSize,
      },
    });

    try {
      const embeddingsResult = await this.aiProxyService.generateEmbeddings(
        chunks.map((chunk) => chunk.content),
      );

      if (embeddingsResult.embeddings.length !== chunks.length) {
        throw new BadGatewayException({
          code: "EMBEDDING_COUNT_MISMATCH",
          message: "Internal AI service returned a mismatched embedding batch count",
        });
      }

      const finalizedDoc = await this.databaseService.$transaction(async (tx) => {
        for (let idx = 0; idx < chunks.length; idx += 1) {
          const chunk = chunks[idx]!;
          const vector = embeddingsResult.embeddings[idx]!;
          const vectorLiteral = this.formatPgVectorLiteral(vector);
          const embeddingId = randomUUID();
          const metadataJson = JSON.stringify({
            charLength: chunk.charLength,
            estimatedTokens: chunk.estimatedTokens,
            mimeType: input.mimeType,
            embeddingModel: embeddingsResult.model,
            embeddingProvider: embeddingsResult.provider,
          });

          await tx.$executeRaw`
            INSERT INTO "ai"."KnowledgeEmbedding" (
              "id",
              "tenantId",
              "documentId",
              "chunkIndex",
              "content",
              "metadata",
              "embedding",
              "createdAt"
            )
            VALUES (
              ${embeddingId}::uuid,
              ${principal.tenantId}::uuid,
              ${documentId}::uuid,
              ${chunk.chunkIndex},
              ${chunk.content},
              ${metadataJson}::jsonb,
              ${vectorLiteral}::ai.vector(1536),
              NOW()
            )
          `;
        }

        return tx.knowledgeDocument.update({
          where: { id: documentId },
          data: {
            status: "READY",
            chunkCount: chunks.length,
            errorMessage: null,
          },
        });
      });

      return this.toDocumentSummary(finalizedDoc);
    } catch (error) {
      const failureReason =
        error instanceof Error ? error.message.slice(0, 500) : "Document vectorization failed";
      await this.databaseService.knowledgeDocument
        .update({
          where: { id: documentId },
          data: {
            status: "FAILED",
            errorMessage: failureReason,
          },
        })
        .catch(() => undefined);
      throw error;
    }
  }

  async listDocuments(principal: AuthenticatedRequestUser): Promise<KnowledgeDocumentListResponse> {
    const docs = await this.databaseService.knowledgeDocument.findMany({
      where: {
        tenantId: principal.tenantId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return {
      documents: docs.map((doc) => this.toDocumentSummary(doc)),
    };
  }

  async semanticSearch(
    principal: AuthenticatedRequestUser,
    input: ParsedSemanticSearchRequest,
  ): Promise<SemanticSearchResponse> {
    const embeddingBatch = await this.aiProxyService.generateEmbeddings([input.query]);
    const queryEmbedding = embeddingBatch.embeddings[0];
    if (!queryEmbedding) {
      throw new BadGatewayException({
        code: "EMPTY_QUERY_EMBEDDING",
        message: "Internal AI service returned an empty embedding response",
      });
    }

    const queryVectorLiteral = this.formatPgVectorLiteral(queryEmbedding);
    const documentFilter = input.documentId
      ? Prisma.sql`AND e."documentId" = ${input.documentId}::uuid`
      : Prisma.empty;

    const rows = await this.databaseService.$queryRaw<RawVectorSearchRow[]>`
      SELECT
        e."id" AS "id",
        e."documentId" AS "documentId",
        d."title" AS "documentTitle",
        d."minioObjectKey" AS "minioObjectKey",
        e."chunkIndex" AS "chunkIndex",
        e."content" AS "content",
        e."metadata" AS "metadata",
        (e."embedding" OPERATOR(ai.<=>) ${queryVectorLiteral}::ai.vector(1536))::float8 AS "distance"
      FROM "ai"."KnowledgeEmbedding" e
      INNER JOIN "ai"."KnowledgeDocument" d
        ON d."id" = e."documentId"
      WHERE e."tenantId" = ${principal.tenantId}::uuid
        AND d."tenantId" = ${principal.tenantId}::uuid
        AND d."status" = 'READY'::"ai"."KnowledgeDocumentStatus"
        ${documentFilter}
      ORDER BY e."embedding" OPERATOR(ai.<=>) ${queryVectorLiteral}::ai.vector(1536) ASC
      LIMIT ${input.topK}
    `;

    const results: SemanticSearchResult[] = rows
      .map((row) => {
        const rawDistance = Number(row.distance);
        const distance = Number(Math.max(0, rawDistance).toFixed(6));
        const similarity = Number((1 - rawDistance).toFixed(4));
        return {
          id: row.id,
          documentId: row.documentId,
          documentTitle: row.documentTitle,
          minioObjectKey: row.minioObjectKey,
          chunkIndex: Number(row.chunkIndex),
          content: row.content,
          similarity,
          distance,
          metadata: row.metadata ?? null,
        };
      })
      .filter((item) =>
        input.minSimilarity !== undefined ? item.similarity >= input.minSimilarity : true,
      );

    return {
      query: input.query,
      results,
    };
  }

  async chat(
    principal: AuthenticatedRequestUser,
    input: ParsedAiChatRequest,
  ): Promise<AiChatResponse> {
    let resolvedConversationId: string;

    if (input.conversationId) {
      const existing = await this.databaseService.aiConversation.findFirst({
        where: {
          id: input.conversationId,
          tenantId: principal.tenantId,
          userId: principal.userId,
        },
      });
      if (!existing) {
        throw new NotFoundException({
          code: "CONVERSATION_NOT_FOUND",
          message: "Requested AI conversation does not exist in your workspace",
        });
      }
      resolvedConversationId = existing.id;
    } else {
      const generatedTitle =
        input.message.length > 72 ? `${input.message.slice(0, 69).trim()}...` : input.message;
      const created = await this.databaseService.aiConversation.create({
        data: {
          tenantId: principal.tenantId,
          userId: principal.userId,
          title: generatedTitle,
        },
      });
      resolvedConversationId = created.id;
    }

    const recentMessages = await this.databaseService.aiMessage.findMany({
      where: {
        conversationId: resolvedConversationId,
        tenantId: principal.tenantId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
    });

    const orderedHistory = recentMessages.reverse().map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const searchOutcome = await this.semanticSearch(principal, {
      query: input.message,
      topK: input.topK,
    });

    const aiReply = await this.aiProxyService.generateGroundedChat({
      query: input.message,
      contexts: searchOutcome.results.map((hit) => ({
        documentId: hit.documentId,
        documentTitle: hit.documentTitle,
        chunkIndex: hit.chunkIndex,
        content: hit.content,
        similarity: hit.similarity,
      })),
      history: orderedHistory,
      tenantId: principal.tenantId,
    });

    const assistantMessage = await this.databaseService.$transaction(async (tx) => {
      await tx.aiMessage.create({
        data: {
          tenantId: principal.tenantId,
          conversationId: resolvedConversationId,
          role: "USER",
          content: input.message,
        },
      });

      const savedReply = await tx.aiMessage.create({
        data: {
          tenantId: principal.tenantId,
          conversationId: resolvedConversationId,
          role: "ASSISTANT",
          content: aiReply.answer,
          citations: searchOutcome.results as unknown as Prisma.InputJsonValue,
          model: aiReply.model,
        },
      });

      await tx.aiConversation.update({
        where: { id: resolvedConversationId },
        data: { updatedAt: new Date() },
      });

      return savedReply;
    });

    return {
      conversationId: resolvedConversationId,
      messageId: assistantMessage.id,
      answer: aiReply.answer,
      citations: searchOutcome.results,
      model: aiReply.model,
      provider: aiReply.provider,
      createdAt: assistantMessage.createdAt.toISOString(),
    };
  }
}
