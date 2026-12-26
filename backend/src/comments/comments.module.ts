import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { UsersModule } from '../users/users.module';
import { CommentCountsService } from './comment-counts.service';
import { CommentEvents } from './comment-events';
import { CommentModerationService } from './comment-moderation.service';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';

@Module({
  imports: [SettingsModule, UsersModule],
  controllers: [CommentsController],
  providers: [
    CommentsService,
    CommentModerationService,
    CommentCountsService,
    CommentEvents,
  ],
  exports: [CommentModerationService, CommentCountsService, CommentEvents],
})
export class CommentsModule {}
