import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsersService } from '../users/users.service';
import { IS_PUBLIC } from './auth.decorators';
import type { AuthenticatedRequest } from './authenticated-user';
import { TokenVerifier } from './token-verifier';

/** Applied to every route, so a new route is protected unless marked public. */
@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenVerifier: TokenVerifier,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = readBearerToken(request.headers.authorization);
    if (!token) throw new UnauthorizedException('Sign in to continue.');

    const identity = await this.tokenVerifier.verify(token);
    const user = await this.users.findOrRegister(identity);
    request.user = {
      id: user.id,
      keycloakId: identity.keycloakId,
      email: identity.email,
      isAdmin: identity.isAdmin,
    };
    return true;
  }
}

function readBearerToken(header?: string): string | undefined {
  return /^Bearer (\S+)$/i.exec(header ?? '')?.[1];
}
