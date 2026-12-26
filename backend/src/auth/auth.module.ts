import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { createRemoteJWKSet } from 'jose';
import { Environment } from '../config/environment';
import { UsersModule } from '../users/users.module';
import { AdminGuard } from './admin.guard';
import { AuthenticationGuard } from './authentication.guard';
import { TOKEN_KEYS, TokenVerifier } from './token-verifier';

@Module({
  imports: [UsersModule],
  providers: [
    TokenVerifier,
    {
      provide: TOKEN_KEYS,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) =>
        createRemoteJWKSet(
          new URL(
            `${config.get('KEYCLOAK_INTERNAL_URL', { infer: true })}/protocol/openid-connect/certs`,
          ),
        ),
    },
    // Order matters: the admin check needs the authenticated user.
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: AdminGuard },
  ],
})
export class AuthModule {}
