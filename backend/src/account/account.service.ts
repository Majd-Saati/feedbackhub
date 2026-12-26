import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { PrismaService } from '../database/prisma.service';
import { KeycloakAccountsService } from '../identity/keycloak-accounts.service';
import { VotesService } from '../requests/votes.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly keycloakAccounts: KeycloakAccountsService,
    private readonly users: UsersService,
    private readonly votes: VotesService,
  ) {}

  /**
   * Keycloak goes first. If it fails, nothing has changed. If the database
   * fails after it, the user can repeat the request until the token expires.
   */
  async remove({ id, keycloakId }: AuthenticatedUser): Promise<void> {
    await this.keycloakAccounts.remove(keycloakId);
    await this.prisma.$transaction(async (tx) => {
      await this.votes.removeAllOf(tx, id);
      await this.users.anonymize(tx, id);
    });
  }
}
