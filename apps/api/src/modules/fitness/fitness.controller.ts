import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  AdminCreateFitnessLessonRequestSchema,
  AdminCreateFitnessPathRequestSchema,
  AdminUpdateFitnessLessonRequestSchema,
  AdminUpdateFitnessPathRequestSchema,
  FitnessLessonQuerySchema,
  FitnessPathQuerySchema,
  UpsertFitnessLessonProgressRequestSchema,
  createSuccessResponse,
  type AdminDeleteFitnessEntityResponse,
  type ApiSuccessResponse,
  type FitnessLessonQuery,
  type FitnessPathQuery,
  type FitnessLessonDetail,
  type FitnessLessonListResponse,
  type FitnessOverviewResponse,
  type FitnessPathListResponse,
  type FitnessPathSummary,
  type FitnessPublicShowcaseResponse,
  type ParsedAdminCreateFitnessLessonRequest,
  type ParsedAdminCreateFitnessPathRequest,
  type ParsedAdminUpdateFitnessLessonRequest,
  type ParsedAdminUpdateFitnessPathRequest,
  type ParsedUpsertFitnessLessonProgressRequest,
  type UpsertFitnessLessonProgressResponse,
} from "@repo/contracts";
import type { Request } from "express";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import {
  CurrentUser,
  JwtAuthGuard,
  ModuleEntitlementGuard,
  Public,
  RequireModule,
  Roles,
  RolesGuard,
  type AuthenticatedRequestUser,
} from "../core";
import { FitnessService } from "./fitness.service";

/**
 * HTTP controller for the `fitness` bounded context (`/api/v1/fitness/*`)
 * — "Fitness Studio — Yoga & Calisthenics".
 *
 * HIERARCHY: Fitness → { YOGA → {ASANA (BEGINNER/INTERMEDIATE/ADVANCED), PRANAYAMA, BANDHA, MUDRA,
 * MEDITATION}, CALISTHENICS (yogaSubModule = null) }. `GET /paths` and `GET /lessons` accept
 * `discipline`, `yogaSubModule`, and `difficulty` filters.
 *
 * SECURITY & ARCHITECTURE BOUNDARIES (AGENTS.md Rule 2):
 * - Guards and decorators imported strictly from `../core` public barrel exports.
 * - `GET /fitness/public-showcase` is `@Public()` and returns only global (`tenantId: null`)
 *   published showcase items with zero private tenant/user records.
 * - Workspace routes enforce `JwtAuthGuard` + `ModuleEntitlementGuard` (`@RequireModule('fitness')`).
 * - Admin Content Studio routes additionally enforce `RolesGuard` + `@Roles('OWNER', 'ADMIN')`.
 */
@Controller("fitness")
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard, RolesGuard)
@RequireModule("fitness")
export class FitnessController {
  constructor(private readonly fitnessService: FitnessService) {}

  // ==========================================================================
  // Public Showcase Route (Read-Only Global Seeded Catalog)
  // ==========================================================================

  @Public()
  @Get("public-showcase")
  async getPublicShowcase(
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessPublicShowcaseResponse>> {
    const showcase = await this.fitnessService.getPublicShowcase();
    return createSuccessResponse(showcase, extractRequestId(req));
  }

  // ==========================================================================
  // Entitled Workspace Routes (`@RequireModule('fitness')`)
  // ==========================================================================

  @Get("overview")
  async getOverview(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessOverviewResponse>> {
    const overview = await this.fitnessService.getOverview(principal);
    return createSuccessResponse(overview, extractRequestId(req));
  }

  @Get("paths")
  async listPaths(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Query(new ZodValidationPipe(FitnessPathQuerySchema))
    query: FitnessPathQuery,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessPathListResponse>> {
    const result = await this.fitnessService.listPaths(principal, query);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Get("paths/:idOrSlug")
  async getPathDetail(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Param("idOrSlug") idOrSlug: string,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessPathSummary>> {
    const path = await this.fitnessService.getPathDetail(principal, idOrSlug);
    return createSuccessResponse(path, extractRequestId(req));
  }

  @Get("lessons")
  async listLessons(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Query(new ZodValidationPipe(FitnessLessonQuerySchema))
    query: FitnessLessonQuery,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessLessonListResponse>> {
    const result = await this.fitnessService.listLessons(principal, query);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Get("lessons/:idOrSlug")
  async getLessonDetail(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Param("idOrSlug") idOrSlug: string,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessLessonDetail>> {
    const lesson = await this.fitnessService.getLessonDetail(principal, idOrSlug);
    return createSuccessResponse(lesson, extractRequestId(req));
  }

  @Post("lessons/:id/progress")
  @HttpCode(HttpStatus.OK)
  async upsertLessonProgress(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Param("id", ParseUUIDPipe) lessonId: string,
    @Body(new ZodValidationPipe(UpsertFitnessLessonProgressRequestSchema))
    body: ParsedUpsertFitnessLessonProgressRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<UpsertFitnessLessonProgressResponse>> {
    const updated = await this.fitnessService.upsertLessonProgress(principal, lessonId, body);
    return createSuccessResponse(updated, extractRequestId(req));
  }

  // ==========================================================================
  // Admin Content Studio Routes (`@Roles('OWNER', 'ADMIN')`)
  // ==========================================================================

  @Post("admin/paths")
  @Roles("OWNER", "ADMIN")
  @HttpCode(HttpStatus.CREATED)
  async adminCreatePath(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(AdminCreateFitnessPathRequestSchema))
    body: ParsedAdminCreateFitnessPathRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessPathSummary>> {
    const created = await this.fitnessService.adminCreatePath(principal, body);
    return createSuccessResponse(created, extractRequestId(req));
  }

  @Patch("admin/paths/:id")
  @Roles("OWNER", "ADMIN")
  async adminUpdatePath(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Param("id", ParseUUIDPipe) pathId: string,
    @Body(new ZodValidationPipe(AdminUpdateFitnessPathRequestSchema))
    body: ParsedAdminUpdateFitnessPathRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessPathSummary>> {
    const updated = await this.fitnessService.adminUpdatePath(principal, pathId, body);
    return createSuccessResponse(updated, extractRequestId(req));
  }

  @Delete("admin/paths/:id")
  @Roles("OWNER", "ADMIN")
  async adminDeletePath(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Param("id", ParseUUIDPipe) pathId: string,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<AdminDeleteFitnessEntityResponse>> {
    const deleted = await this.fitnessService.adminDeletePath(principal, pathId);
    return createSuccessResponse(deleted, extractRequestId(req));
  }

  @Post("admin/lessons")
  @Roles("OWNER", "ADMIN")
  @HttpCode(HttpStatus.CREATED)
  async adminCreateLesson(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(AdminCreateFitnessLessonRequestSchema))
    body: ParsedAdminCreateFitnessLessonRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessLessonDetail>> {
    const created = await this.fitnessService.adminCreateLesson(principal, body);
    return createSuccessResponse(created, extractRequestId(req));
  }

  @Patch("admin/lessons/:id")
  @Roles("OWNER", "ADMIN")
  async adminUpdateLesson(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Param("id", ParseUUIDPipe) lessonId: string,
    @Body(new ZodValidationPipe(AdminUpdateFitnessLessonRequestSchema))
    body: ParsedAdminUpdateFitnessLessonRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessLessonDetail>> {
    const updated = await this.fitnessService.adminUpdateLesson(principal, lessonId, body);
    return createSuccessResponse(updated, extractRequestId(req));
  }

  @Delete("admin/lessons/:id")
  @Roles("OWNER", "ADMIN")
  async adminDeleteLesson(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Param("id", ParseUUIDPipe) lessonId: string,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<AdminDeleteFitnessEntityResponse>> {
    const deleted = await this.fitnessService.adminDeleteLesson(principal, lessonId);
    return createSuccessResponse(deleted, extractRequestId(req));
  }
}

function extractRequestId(req: Request): string | undefined {
  const header = req.headers["x-request-id"];
  return Array.isArray(header) ? header[0] : header;
}
