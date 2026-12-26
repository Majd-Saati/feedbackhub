import {
  applyDecorators,
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { ApiForbiddenResponse, ApiSecurity } from '@nestjs/swagger';
import { ApiErrorDto } from '../common/errors/api-error.dto';
import type { AuthenticatedRequest } from './authenticated-user';

export const IS_PUBLIC = 'auth:isPublic';
export const IS_ADMIN_ONLY = 'auth:isAdminOnly';

/** Opens a route to everyone. All other routes require sign-in. */
export const Public = () =>
  applyDecorators(SetMetadata(IS_PUBLIC, true), ApiSecurity({}));

export const AdminOnly = () =>
  applyDecorators(
    SetMetadata(IS_ADMIN_ONLY, true),
    ApiForbiddenResponse({
      type: ApiErrorDto,
      description: 'The user is not an admin.',
    }),
  );

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) throw new Error('CurrentUser was used on a public route.');
    return user;
  },
);
