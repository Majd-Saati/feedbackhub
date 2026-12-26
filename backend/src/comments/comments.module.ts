import { Module } from '@nestjs/common';
import { CommentCountsService } from './comment-counts.service';
import { CommentModerationService } from './comment-moderation.service';

@Module({
  providers: [CommentModerationService, CommentCountsService],
  exports: [CommentModerationService, CommentCountsService],
})
export class CommentsModule {}
