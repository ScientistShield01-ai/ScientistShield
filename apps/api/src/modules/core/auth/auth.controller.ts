import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from "@nestjs/common";
import {
  createSuccessResponse,
  LoginRequestSchema,
  LogoutRequestSchema,
  RefreshTokenRequestSchema,
  RegisterRequestSchema,
  type ApiSuccessResponse,
  type AuthTokensResponse,
  type CurrentUserProfile,
  type LoginRequest,
  type LogoutRequest,
  type LogoutResponse,
  type RefreshTokenRequest,
  type RegisterRequest,
} from "@repo/contracts";
import type { Request } from "express";
import { ZodValidationPipe } from "../../../common/pipes/zod-validation.pipe";
import type { AuthenticatedRequestUser } from "../contracts/auth-principal";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Public } from "../decorators/public.decorator";
import { AuthService, type ClientRequestMetadata } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post("register")
  async register(
    @Body(new ZodValidationPipe(RegisterRequestSchema)) body: RegisterRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<AuthTokensResponse>> {
    const result = await this.authService.register(body, extractClientMetadata(req));
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(LoginRequestSchema)) body: LoginRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<AuthTokensResponse>> {
    const result = await this.authService.login(body, extractClientMetadata(req));
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body(new ZodValidationPipe(RefreshTokenRequestSchema)) body: RefreshTokenRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<AuthTokensResponse>> {
    const result = await this.authService.refresh(body, extractClientMetadata(req));
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(
    @Body(new ZodValidationPipe(LogoutRequestSchema.default({}))) body: LogoutRequest,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<LogoutResponse>> {
    const bearerToken = extractBearerToken(req);
    const result = await this.authService.logout(body, bearerToken);
    return createSuccessResponse(result, extractRequestId(req));
  }

  @Get("me")
  async me(
    @CurrentUser() principal: AuthenticatedRequestUser,
    @Req() req: Request,
  ): Promise<ApiSuccessResponse<CurrentUserProfile>> {
    const profile = await this.authService.getCurrentUserProfile(principal.userId);
    return createSuccessResponse(profile, extractRequestId(req));
  }
}

function extractClientMetadata(req: Request): ClientRequestMetadata {
  const userAgentHeader = req.headers["user-agent"];
  return {
    ipAddress: req.ip,
    userAgent: typeof userAgentHeader === "string" ? userAgentHeader : undefined,
  };
}

function extractRequestId(req: Request): string | undefined {
  const header = req.headers["x-request-id"];
  return Array.isArray(header) ? header[0] : header;
}

function extractBearerToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return undefined;
  }
  const [scheme, token] = authHeader.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return undefined;
  }
  return token.trim();
}
