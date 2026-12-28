import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { PrismaService } from '../database/prisma.service';
import { KeycloakAccountsService } from '../identity/keycloak-accounts.service';
import { VotesService } from '../requests/votes.service';
import { PreferencesService } from '../users/preferences.service';
import { UsersService } from '../users/users.service';
import { AccountEvents } from './account-events';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly keycloakAccounts: KeycloakAccountsService,
    private readonly users: UsersService,
    private readonly votes: VotesService,
    private readonly preferences: PreferencesService,
    private readonly events: AccountEvents,
  ) {}

  /**
   * Keycloak goes first. If it fails, nothing has changed. If the database
   * fails after it, the user can repeat the request until the token expires.
   */
  async remove({ id, keycloakId, email }: AuthenticatedUser): Promise<void> {
    // Read first, because the preferences are deleted as well.
    const { language, notifyOnAccountDeletion } =
      await this.preferences.getEffective(id);
    await this.keycloakAccounts.remove(keycloakId);
    await this.prisma.$transaction(async (tx) => {
      await this.votes.removeAllOf(tx, id);
      await this.users.anonymize(tx, id);
    });
    this.events.publishDeletion({
      email,
      language,
      wantsEmail: notifyOnAccountDeletion,
    });
  }
}
