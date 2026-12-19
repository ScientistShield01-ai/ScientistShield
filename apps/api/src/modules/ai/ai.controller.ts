import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  AiChatRequestSchema,
  createSuccessResponse,
  IngestDocumentRequestSchema,
  SemanticSearchRequestSchema,
  type AiChatResponse,
  type ApiSuccessResponse,
  type KnowledgeDocumentListResponse,
  type KnowledgeDocumentSummary,
  type ParsedAiChatRequest,
  type ParsedIngestDocumentRequest,
  type ParsedSemanticSearchRequest,
  type SemanticSearchResponse,
} from "@repo/contracts";
import type { Request } from "express";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import {
  CurrentUser,
  JwtAuthGuard,
  ModuleEntitlementGuard,
  RequireModule,
  type AuthenticatedRequestUser,
} from "../core";
import { AiService } from "./ai.service";

/**
 * Protected gateway controller for the `ai` bounded context.
 *
 * SECURITY & ARCHITECTURE BOUNDARIES (AGENTS.md Rules 2 & 3):
 * - Guards & decorators imported strictly from `../core` public barrel exports.
 * - Requires authenticated JWT + active `'ai'` module entitlement (`403` otherwise).
 * - Sole public gateway proxying internal `apps/ai-service` and `ai` pgvector schema.
 */
@Controller("ai")
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard)
@RequireModule("ai")
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post("documents")
  @HttpCode(HttpStatus.CREATED)
  async ingestDocument(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(IngestDocumentRequestSchema)) body: ParsedIngestDocumentRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<KnowledgeDocumentSummary>> {
    const summary = await this.aiService.ingestDocument(principal, body);
    return createSuccessResponse(summary, extractRequestId(req));
  }

  @Get("documents")
  async listDocuments(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<KnowledgeDocumentListResponse>> {
    const result = await this.aiService.listDocuments(principal);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Post("search")
  @HttpCode(HttpStatus.OK)
  async semanticSearch(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(SemanticSearchRequestSchema)) body: ParsedSemanticSearchRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<SemanticSearchResponse>> {
    const result = await this.aiService.semanticSearch(principal, body);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Post("chat")
  @HttpCode(HttpStatus.OK)
  async chat(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(AiChatRequestSchema)) body: ParsedAiChatRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<AiChatResponse>> {
    const result = await this.aiService.chat(principal, body);
    return createSuccessResponse(result, extractRequestId(req));
  }
}

function extractRequestId(req: Request): string | undefined {
  const header = req.headers["x-request-id"];
  return Array.isArray(header) ? header[0] : header;
}
