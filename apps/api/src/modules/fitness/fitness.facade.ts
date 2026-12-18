import { Injectable } from "@nestjs/common";

/**
 * Public cross-module contract for the `fitness` bounded context (`fitness` PostgreSQL schema).
 * Other NestJS modules MUST interact with `fitness` exclusively through this exported facade
 * or asynchronous domain events (AGENTS.md Rule 2).
 */
@Injectable()
export class FitnessFacade {
  readonly schema = "fitness" as const;
}
