import { Module } from '@nestjs/common';
import { AccountModule } from '../account/account.module';
import { CommentsModule } from '../comments/comments.module';
import { MailModule } from '../mail/mail.module';
import { RequestsModule } from '../requests/requests.module';
import { UsersModule } from '../users/users.module';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [
    AccountModule,
    CommentsModule,
    MailModule,
    RequestsModule,
    UsersModule,
  ],
  providers: [NotificationsService],
})
export class NotificationsModule {}
