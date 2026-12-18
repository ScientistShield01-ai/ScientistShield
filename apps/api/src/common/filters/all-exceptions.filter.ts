import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { createErrorResponse, ApiErrorDetail } from "@repo/contracts";
import type { Request, Response } from "express";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestIdHeader = request.headers["x-request-id"];
    const requestId = Array.isArray(requestIdHeader) ? requestIdHeader[0] : requestIdHeader;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_SERVER_ERROR";
    let message = "An unexpected error occurred";
    let details: ApiErrorDetail[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const resBody = exception.getResponse();

      if (typeof resBody === "string") {
        code = HttpStatus[status] ?? "HTTP_ERROR";
        message = resBody;
      } else if (typeof resBody === "object" && resBody !== null) {
        const payload = resBody as Record<string, unknown>;
        code =
          typeof payload.code === "string"
            ? payload.code
            : (HttpStatus[status] ?? "HTTP_ERROR");

        if (Array.isArray(payload.message)) {
          message = "Request validation failed";
          details = payload.message.map((item) => ({ issue: String(item) }));
        } else if (typeof payload.message === "string") {
          message = payload.message;
        }

        if (Array.isArray(payload.details)) {
          details = payload.details as ApiErrorDetail[];
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(`${request.method} ${request.url} - ${exception.message}`, exception.stack);
    }

    response.status(status).json(createErrorResponse(code, message, details, requestId));
  }
}
