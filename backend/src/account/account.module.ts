import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { RequestsModule } from '../requests/requests.module';
import { UsersModule } from '../users/users.module';
import { AccountEvents } from './account-events';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';

@Module({
  imports: [IdentityModule, RequestsModule, UsersModule],
  controllers: [AccountController],
  providers: [AccountEvents, AccountService],
  exports: [AccountEvents],
})
export class AccountModule {}
