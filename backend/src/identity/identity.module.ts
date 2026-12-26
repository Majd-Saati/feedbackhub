import { Module } from '@nestjs/common';
import { KeycloakAccountsService } from './keycloak-accounts.service';

@Module({
  providers: [KeycloakAccountsService],
  exports: [KeycloakAccountsService],
})
export class IdentityModule {}
