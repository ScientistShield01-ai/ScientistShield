import { Injectable } from "@nestjs/common";

/**
 * Public cross-module contract for the `programming` bounded context (`programming` PostgreSQL schema).
 * Other NestJS modules MUST interact with `programming` exclusively through this exported facade
 * or asynchronous domain events (AGENTS.md Rule 2).
 */
@Injectable()
export class ProgrammingFacade {
  readonly schema = "programming" as const;
}
