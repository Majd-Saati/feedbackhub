import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_ADMIN_ONLY } from './auth.decorators';
import type { AuthenticatedRequest } from './authenticated-user';

/** Runs after AuthenticationGuard, which sets the user. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isAdminOnly = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_ADMIN_ONLY,
      [context.getHandler(), context.getClass()],
    );
    if (!isAdminOnly) return true;

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user?.isAdmin) {
      throw new ForbiddenException('Only admins can do this.');
    }
    return true;
  }
}
