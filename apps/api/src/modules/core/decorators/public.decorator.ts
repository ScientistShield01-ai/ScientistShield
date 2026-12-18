import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "core:auth:isPublic";

/**
 * Marks a controller or route handler as publicly accessible, bypassing `JwtAuthGuard`.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
