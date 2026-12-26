import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { SettingsModule } from '../settings/settings.module';
import { TaxonomyModule } from '../taxonomy/taxonomy.module';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';
import { PreferencesController } from './preferences.controller';
import { PreferencesService } from './preferences.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [IdentityModule, SettingsModule, TaxonomyModule],
  controllers: [UsersController, PreferencesController, InvitationsController],
  providers: [UsersService, PreferencesService, InvitationsService],
  exports: [UsersService, PreferencesService],
})
export class UsersModule {}
