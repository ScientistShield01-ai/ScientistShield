import { z } from "zod";
import { createApiSuccessResponseSchema } from "./api";

export const BOUNDED_CONTEXTS = ["core", "fitness", "programming", "ai", "robotics"] as const;

export const BoundedContextSchema = z.enum(BOUNDED_CONTEXTS);
export type BoundedContext = z.infer<typeof BoundedContextSchema>;

export const ServiceHealthStatusSchema = z.enum(["up", "down", "degraded", "unconfigured"]);
export type ServiceHealthStatus = z.infer<typeof ServiceHealthStatusSchema>;

export const SystemHealthStatusSchema = z.enum(["ok", "degraded", "down"]);
export type SystemHealthStatus = z.infer<typeof SystemHealthStatusSchema>;

export const ComponentHealthSchema = z.object({
  status: ServiceHealthStatusSchema,
  latencyMs: z.number().nonnegative().optional(),
  message: z.string().optional(),
});
export type ComponentHealth = z.infer<typeof ComponentHealthSchema>;

export const HealthCheckPayloadSchema = z.object({
  status: SystemHealthStatusSchema,
  service: z.string().min(1),
  version: z.string().min(1),
  environment: z.string().min(1),
  timestamp: z.string().datetime(),
  uptimeSeconds: z.number().nonnegative(),
  modules: z.array(BoundedContextSchema),
  checks: z.object({
    database: ComponentHealthSchema,
    aiService: ComponentHealthSchema.optional(),
  }),
});
export type HealthCheckPayload = z.infer<typeof HealthCheckPayloadSchema>;

export const HealthCheckResponseSchema = createApiSuccessResponseSchema(HealthCheckPayloadSchema);
export type HealthCheckResponse = z.infer<typeof HealthCheckResponseSchema>;
