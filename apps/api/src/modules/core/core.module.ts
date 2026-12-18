import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AuthController } from "./auth/auth.controller";
import { AuthService } from "./auth/auth.service";
import { EntitlementsService } from "./auth/entitlements.service";
import { JwtTokenService } from "./auth/jwt-token.service";
import { PasswordService } from "./auth/password.service";
import { CoreFacade } from "./core.facade";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { ModuleEntitlementGuard } from "./guards/module-entitlement.guard";
import { RolesGuard } from "./guards/roles.guard";

@Module({
  controllers: [AuthController],
  providers: [
    PasswordService,
    JwtTokenService,
    EntitlementsService,
    AuthService,
    CoreFacade,
    JwtAuthGuard,
    RolesGuard,
    ModuleEntitlementGuard,
    {
      provide: APP_GUARD,
      useExisting: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: ModuleEntitlementGuard,
    },
  ],
  exports: [CoreFacade, JwtAuthGuard, RolesGuard, ModuleEntitlementGuard],
})
export class CoreModule {}
