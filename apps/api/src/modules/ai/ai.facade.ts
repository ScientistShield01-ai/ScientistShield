import { Injectable } from "@nestjs/common";
import type { ComponentHealth } from "@repo/contracts";
import { AiProxyService } from "./ai-proxy/ai-proxy.service";

/**
 * Public cross-module contract for the `ai` bounded context (`ai` PostgreSQL schema).
 * `AiModule` is the sole gateway to internal `apps/ai-service` (AGENTS.md Rule 3).
 */
@Injectable()
export class AiFacade {
  readonly schema = "ai" as const;

  constructor(private readonly aiProxyService: AiProxyService) {}

  async checkInternalServiceHealth(): Promise<ComponentHealth> {
    return this.aiProxyService.checkHealth();
  }
}
