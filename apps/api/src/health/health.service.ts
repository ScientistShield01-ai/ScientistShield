import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  BOUNDED_CONTEXTS,
  createSuccessResponse,
  HealthCheckResponse,
  HealthCheckResponseSchema,
  SystemHealthStatus,
} from "@repo/contracts";
import type { AppEnv } from "../config/env.schema";
import { DatabaseService } from "../database/database.module";
import { AiFacade } from "../modules/ai";

@Injectable()
export class HealthService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly aiFacade: AiFacade,
    private readonly configService: ConfigService<AppEnv, true>,
  ) {}

  async getHealth(): Promise<{ httpStatus: number; payload: HealthCheckResponse }> {
    const [database, aiService] = await Promise.all([
      this.databaseService.checkHealth(),
      this.aiFacade.checkInternalServiceHealth(),
    ]);

    let status: SystemHealthStatus;
    let httpStatus = 200;

    if (database.status !== "up") {
      status = "down";
      httpStatus = 503;
    } else if (aiService.status === "up") {
      status = "ok";
    } else {
      status = "degraded";
    }

    const environment = this.configService.get("NODE_ENV", { infer: true });

    const response = createSuccessResponse({
      status,
      service: "@repo/api",
      version: "0.0.1",
      environment,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      modules: [...BOUNDED_CONTEXTS],
      checks: {
        database,
        aiService,
      },
    });

    return {
      httpStatus,
      payload: HealthCheckResponseSchema.parse(response),
    };
  }
}
