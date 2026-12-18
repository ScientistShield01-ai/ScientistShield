import { Injectable } from "@nestjs/common";

/**
 * Public cross-module contract for the `core` bounded context (`core` PostgreSQL schema).
 * Other NestJS modules MUST interact with `core` exclusively through this exported facade
 * or asynchronous domain events (AGENTS.md Rule 2).
 */
@Injectable()
export class CoreFacade {
  readonly schema = "core" as const;
}
