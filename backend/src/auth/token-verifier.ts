import {
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { errors, jwtVerify } from 'jose';
import type { JWTPayload, JWTVerifyGetKey } from 'jose';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { Environment } from '../config/environment';
import type { Identity } from './authenticated-user';

export const TOKEN_KEYS = Symbol('TOKEN_KEYS');

const ADMIN_ROLE = 'admin';
const MAX_DISPLAY_NAME_LENGTH = 100;

/** Problems with fetching Keycloak's keys, rather than with the token. */
const keySourceErrors = new Set<string>([
  errors.JOSEError.code,
  errors.JWKSTimeout.code,
  errors.JWKSInvalid.code,
]);

interface KeycloakClaims extends JWTPayload {
  email?: string;
  email_verified?: boolean;
  name?: string;
  realm_access?: { roles?: string[] };
}

@Injectable()
export class TokenVerifier {
  private readonly logger = new Logger(TokenVerifier.name);

  constructor(
    @Inject(TOKEN_KEYS) private readonly keys: JWTVerifyGetKey,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  async verify(token: string): Promise<Identity> {
    return toIdentity(await this.readClaims(token));
  }

  private async readClaims(token: string): Promise<KeycloakClaims> {
    try {
      const { payload } = await jwtVerify<KeycloakClaims>(token, this.keys, {
        issuer: this.config.get('KEYCLOAK_ISSUER_URL', { infer: true }),
        audience: this.config.get('KEYCLOAK_AUDIENCE', { infer: true }),
        algorithms: ['RS256'],
        requiredClaims: ['sub', 'exp'],
      });
      return payload;
    } catch (error) {
      if (isTokenProblem(error)) {
        throw new UnauthorizedException('Your session is invalid or expired.');
      }
      this.logger.error(`Could not load Keycloak keys: ${String(error)}`);
      throw new ServiceUnavailableException(
        'Sign-in cannot be checked right now. Please try again.',
      );
    }
  }
}

function isTokenProblem(error: unknown): boolean {
  return error instanceof errors.JOSEError && !keySourceErrors.has(error.code);
}

function toIdentity(claims: KeycloakClaims): Identity {
  if (!claims.sub) {
    throw new UnauthorizedException('Your session is invalid or expired.');
  }
  // Registration rules rely on the email, so it must be confirmed.
  if (!claims.email || claims.email_verified !== true) {
    throw new ApiException(
      HttpStatus.FORBIDDEN,
      ApiErrorCode.EmailNotVerified,
      'Confirm your email address, then sign in again.',
    );
  }
  const email = claims.email.toLowerCase();
  return {
    keycloakId: claims.sub,
    email,
    displayName: (claims.name?.trim() || email.split('@')[0]).slice(
      0,
      MAX_DISPLAY_NAME_LENGTH,
    ),
    isAdmin: claims.realm_access?.roles?.includes(ADMIN_ROLE) ?? false,
  };
}
