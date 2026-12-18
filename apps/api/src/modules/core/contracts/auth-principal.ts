import type { UserRole } from "@repo/contracts";
import type { Request } from "express";

export interface AuthenticatedRequestUser {
  userId: string;
  tenantId: string;
  email: string;
  role: UserRole;
  roles: UserRole[];
  sessionId?: string;
}

export interface RequestWithAuthUser extends Request {
  user?: AuthenticatedRequestUser;
}
