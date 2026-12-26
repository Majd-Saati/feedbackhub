import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { PreferencesService } from './preferences.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [SettingsModule],
  controllers: [UsersController],
  providers: [UsersService, PreferencesService],
  exports: [UsersService, PreferencesService],
})
export class UsersModule {}
