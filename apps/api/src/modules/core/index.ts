export { CoreModule } from "./core.module";
export { CoreFacade } from "./core.facade";

export type {
  AuthenticatedRequestUser,
  RequestWithAuthUser,
} from "./contracts/auth-principal";

export { Public, IS_PUBLIC_KEY } from "./decorators/public.decorator";
export { Roles, ROLES_KEY } from "./decorators/roles.decorator";
export { RequireModule, REQUIRE_MODULE_KEY } from "./decorators/require-module.decorator";
export { CurrentUser } from "./decorators/current-user.decorator";

export { JwtAuthGuard } from "./guards/jwt-auth.guard";
export { RolesGuard } from "./guards/roles.guard";
export { ModuleEntitlementGuard } from "./guards/module-entitlement.guard";
