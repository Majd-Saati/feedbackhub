import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module';
import { MailModule } from '../mail/mail.module';
import { RequestsModule } from '../requests/requests.module';
import { UsersModule } from '../users/users.module';
import { CommentNotificationsService } from './comment-notifications.service';

@Module({
  imports: [CommentsModule, MailModule, RequestsModule, UsersModule],
  providers: [CommentNotificationsService],
})
export class NotificationsModule {}
