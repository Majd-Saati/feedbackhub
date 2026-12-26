import { Injectable } from '@nestjs/common';
import { CommentModerationService } from '../comments/comment-moderation.service';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { RequestsService } from '../requests/requests.service';
import { UsersService } from '../users/users.service';
import { PendingCommentDto } from './dto/pending-comment.dto';
import { PendingCommentsPageDto } from './dto/pending-comments-page.dto';

@Injectable()
export class PendingCommentsService {
  constructor(
    private readonly comments: CommentModerationService,
    private readonly requests: RequestsService,
    private readonly users: UsersService,
  ) {}

  /** Adds the author and request, so an admin can judge without searching. */
  async list(query: PageQueryDto): Promise<PendingCommentsPageDto> {
    const { comments, total } = await this.comments.listPending(query);
    const [authors, titles] = await Promise.all([
      this.users.getAuthors(comments.map(({ authorId }) => authorId)),
      this.requests.getTitles(comments.map(({ requestId }) => requestId)),
    ]);

    const items = comments.flatMap<PendingCommentDto>((comment) => {
      const { id, body, createdAt, authorId, requestId } = comment;
      const author = authors.get(authorId);
      const title = titles.get(requestId);
      // The request may have been deleted since the comments were read.
      if (!author || title === undefined) return [];
      return [
        { id, body, createdAt, author, request: { id: requestId, title } },
      ];
    });
    return { items, total, page: query.page, pageSize: query.pageSize };
  }
}
