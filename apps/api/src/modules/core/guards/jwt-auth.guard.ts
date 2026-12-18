import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { RequestWithAuthUser } from "../contracts/auth-principal";
import { CoreFacade } from "../core.facade";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";

@Injectable()
export class JwtAuthGuard implements CanActivate {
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

    const request = context.switchToHttp().getRequest<RequestWithAuthUser>();
    if (request.user) {
      return true;
    }

    const authHeader = request.headers.authorization;
    if (!authHeader) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Missing Authorization Bearer token",
      });
    }

    const [scheme, rawToken] = authHeader.split(" ");
    if (scheme?.toLowerCase() !== "bearer" || !rawToken?.trim()) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Authorization header must use Bearer scheme",
      });
    }

    request.user = await this.coreFacade.verifyAccessToken(rawToken.trim());
    return true;
  }
}
