import { Module } from '@nestjs/common';
import { CommentModerationService } from './comment-moderation.service';

@Module({
  providers: [CommentModerationService],
  exports: [CommentModerationService],
})
export class CommentsModule {}
