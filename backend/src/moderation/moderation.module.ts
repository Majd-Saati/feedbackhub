import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module';
import { RequestsModule } from '../requests/requests.module';
import { UsersModule } from '../users/users.module';
import { AdminCommentsController } from './admin-comments.controller';
import { PendingCommentsService } from './pending-comments.service';

@Module({
  imports: [CommentsModule, RequestsModule, UsersModule],
  controllers: [AdminCommentsController],
  providers: [PendingCommentsService],
})
export class ModerationModule {}
