import { Injectable } from "@nestjs/common";

/**
 * Public cross-module contract for the `robotics` bounded context (`robotics` PostgreSQL schema).
 * Other NestJS modules MUST interact with `robotics` exclusively through this exported facade
 * or asynchronous domain events (AGENTS.md Rule 2).
 */
@Injectable()
export class RoboticsFacade {
  readonly schema = "robotics" as const;
}
