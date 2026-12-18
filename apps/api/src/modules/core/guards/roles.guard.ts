import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { UserRole } from "@repo/contracts";
import type { RequestWithAuthUser } from "../contracts/auth-principal";
import { CoreFacade } from "../core.facade";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { ROLES_KEY } from "../decorators/roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly coreFacade: CoreFacade,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuthUser>();
    const principal = request.user;
    if (!principal) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Authentication required before RBAC evaluation",
      });
    }

    const authorized = this.coreFacade.hasAnyRole(principal, requiredRoles);
    if (!authorized) {
      throw new ForbiddenException({
        code: "FORBIDDEN_ROLE",
        message: `Access requires one of roles: ${requiredRoles.join(", ")}`,
      });
    }

    return true;
  }
}
