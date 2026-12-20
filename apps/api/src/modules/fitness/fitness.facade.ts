import { Injectable } from "@nestjs/common";
import type { FitnessDashboardSummary } from "@repo/contracts";
import { FitnessService } from "./fitness.service";

/**
 * Public cross-module contract for the `fitness` bounded context (`fitness` PostgreSQL schema).
 * Other NestJS modules MUST interact with `fitness` exclusively through this exported facade
 * or asynchronous domain events (AGENTS.md Rule 2).
 */
@Injectable()
export class FitnessFacade {
  readonly schema = "fitness" as const;

  constructor(private readonly fitnessService: FitnessService) {}

  async getUserDashboardSummary(scope: {
    tenantId: string;
    userId: string;
  }): Promise<FitnessDashboardSummary> {
    return this.fitnessService.getDashboardSummaryForScope(scope.tenantId, scope.userId);
  }
}
