import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';
import { PreferencesService } from './preferences.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [SettingsModule],
  controllers: [UsersController, InvitationsController],
  providers: [UsersService, PreferencesService, InvitationsService],
  exports: [UsersService, PreferencesService],
})
export class UsersModule {}
