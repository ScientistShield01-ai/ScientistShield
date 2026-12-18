import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { SaasModuleKey } from "@repo/contracts";
import type { RequestWithAuthUser } from "../contracts/auth-principal";
import { CoreFacade } from "../core.facade";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { REQUIRE_MODULE_KEY } from "../decorators/require-module.decorator";

@Injectable()
export class ModuleEntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly coreFacade: CoreFacade,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredModule = this.reflector.getAllAndOverride<SaasModuleKey>(REQUIRE_MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredModule) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuthUser>();
    const principal = request.user;
    if (!principal) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Authentication required before module entitlement evaluation",
      });
    }

    const entitled = await this.coreFacade.isModuleEntitled(
      principal.tenantId,
      principal.userId,
      requiredModule,
    );

    if (!entitled) {
      throw new ForbiddenException({
        code: "MODULE_NOT_ENTITLED",
        message: `Your account does not have an active entitlement for the '${requiredModule}' module`,
      });
    }

    return true;
  }
}
