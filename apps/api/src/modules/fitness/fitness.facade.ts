import { Injectable } from "@nestjs/common";
import type {
  FitnessOverviewResponse,
  FitnessPathSummary,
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

  async getGlobalCurriculumStages(): Promise<FitnessPathSummary[]> {
    const showcase = await this.fitnessService.getPublicShowcase();
    return showcase.paths;
  }
}
