import { Global, Injectable, Logger, Module, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import type { ComponentHealth } from "@repo/contracts";
import { PrismaClient } from "@repo/database";

/**
 * Global Prisma wrapper around `@repo/database`.
 *
 * ARCHITECTURE RULE (AGENTS.md Rule 2.3):
 * Each NestJS domain module may ONLY query Prisma models belonging to its own
 * PostgreSQL schema (`core`, `fitness`, `programming`, `ai`, `robotics`).
 */
@Injectable()
export class DatabaseService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }

  async onModuleInit(): Promise<void> {
    if (!process.env.DATABASE_URL) {
      this.logger.warn("DATABASE_URL is not set; skipping eager database connection on startup.");
      return;
    }

    try {
      await this.$connect();
      this.logger.log("Connected to PostgreSQL multi-schema database.");
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown error";
      this.logger.warn(`Initial PostgreSQL connection failed (${reason}); will retry on query.`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  async checkHealth(): Promise<ComponentHealth> {
    if (!process.env.DATABASE_URL) {
      return {
        status: "unconfigured",
        message: "DATABASE_URL is not configured",
      };
    }

    const startedAt = performance.now();
    try {
      await this.$queryRaw`SELECT 1`;
      return {
        status: "up",
        latencyMs: Math.round(performance.now() - startedAt),
      };
    } catch {
      return {
        status: "down",
        latencyMs: Math.round(performance.now() - startedAt),
        message: "PostgreSQL connectivity check failed",
      };
    }
  }
}

@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
