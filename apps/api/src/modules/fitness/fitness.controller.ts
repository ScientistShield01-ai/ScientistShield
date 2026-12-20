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
  CreateBiometricLogRequestSchema,
  CreateTrainingPlanRequestSchema,
  CreateWorkoutSessionRequestSchema,
  createSuccessResponse,
  type ApiSuccessResponse,
  type BiometricLogListResponse,
  type BiometricLogSummary,
  type FitnessDashboardSummary,
  type ParsedCreateBiometricLogRequest,
  type ParsedCreateTrainingPlanRequest,
  type ParsedCreateWorkoutSessionRequest,
  type TrainingPlanListResponse,
  type TrainingPlanSummary,
  type WorkoutSessionListResponse,
  type WorkoutSessionSummary,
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
import { FitnessService } from "./fitness.service";

/**
 * Protected HTTP controller for the `fitness` bounded context (`/api/v1/fitness/*`).
 *
 * SECURITY & ARCHITECTURE BOUNDARIES (AGENTS.md Rule 2):
 * - Guards and decorators imported strictly from `../core` public barrel exports.
 * - Requires authenticated JWT + active `'fitness'` module entitlement (`403` otherwise).
 * - All operations strictly scoped to the authenticated user's `{ tenantId, userId }`.
 */
@Controller("fitness")
@UseGuards(JwtAuthGuard, ModuleEntitlementGuard)
@RequireModule("fitness")
export class FitnessController {
  constructor(private readonly fitnessService: FitnessService) {}

  @Get("summary")
  async getSummary(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<FitnessDashboardSummary>> {
    const summary = await this.fitnessService.getDashboardSummary(principal);
    return createSuccessResponse(summary, extractRequestId(req));
  }

  @Get("plans")
  async listPlans(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<TrainingPlanListResponse>> {
    const result = await this.fitnessService.listTrainingPlans(principal);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Post("plans")
  @HttpCode(HttpStatus.CREATED)
  async createPlan(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(CreateTrainingPlanRequestSchema))
    body: ParsedCreateTrainingPlanRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<TrainingPlanSummary>> {
    const created = await this.fitnessService.createTrainingPlan(principal, body);
    return createSuccessResponse(created, extractRequestId(req));
  }

  @Get("workouts")
  async listWorkouts(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<WorkoutSessionListResponse>> {
    const result = await this.fitnessService.listWorkoutSessions(principal);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Post("workouts")
  @HttpCode(HttpStatus.CREATED)
  async createWorkout(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(CreateWorkoutSessionRequestSchema))
    body: ParsedCreateWorkoutSessionRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<WorkoutSessionSummary>> {
    const created = await this.fitnessService.createWorkoutSession(principal, body);
    return createSuccessResponse(created, extractRequestId(req));
  }

  @Get("biometrics")
  async listBiometrics(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<BiometricLogListResponse>> {
    const result = await this.fitnessService.listBiometricLogs(principal);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Post("biometrics")
  @HttpCode(HttpStatus.CREATED)
  async createBiometric(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Body(new ZodValidationPipe(CreateBiometricLogRequestSchema))
    body: ParsedCreateBiometricLogRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<BiometricLogSummary>> {
    const created = await this.fitnessService.createBiometricLog(principal, body);
    return createSuccessResponse(created, extractRequestId(req));
  }
}

function extractRequestId(req: Request): string | undefined {
  const header = req.headers["x-request-id"];
  return Array.isArray(header) ? header[0] : header;
}
