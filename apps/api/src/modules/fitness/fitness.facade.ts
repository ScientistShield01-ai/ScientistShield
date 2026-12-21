import { Injectable } from "@nestjs/common";
import type {
  FitnessOverviewResponse,
  FitnessPublicShowcaseResponse,
} from "@repo/contracts";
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

  async getUserOverview(scope: {
    tenantId: string;
    userId: string;
  }): Promise<FitnessOverviewResponse> {
    return this.fitnessService.getOverviewForScope(scope.tenantId, scope.userId);
  }

  async getPublicShowcase(): Promise<FitnessPublicShowcaseResponse> {
    return this.fitnessService.getPublicShowcase();
  }
}
