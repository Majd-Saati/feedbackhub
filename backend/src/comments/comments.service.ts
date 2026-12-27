import {
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { LockKind, takeTurns } from '../database/locks';
import { isForeignKeyViolation } from '../database/prisma-errors';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { SettingsService } from '../settings/settings.service';
import { UsersService } from '../users/users.service';
import { CommentEvents } from './comment-events';
import { isApprovedAfterEdit, isApprovedOnCreate } from './comment-rules';
import { CommentDto } from './dto/comment.dto';
import { CommentsPageDto } from './dto/comments-page.dto';

/** Stops floods, which would also fill the inbox of the request's author. */
const MAX_COMMENTS_PER_MINUTE = 10;
const MINUTE_MS = 60 * 1000;

const commentFields = {
  id: true,
  body: true,
  authorId: true,
  isApproved: true,
  createdAt: true,
  updatedAt: true,
};

type CommentRow = Prisma.CommentGetPayload<{ select: typeof commentFields }>;

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly users: UsersService,
    private readonly events: CommentEvents,
  ) {}

  /** Oldest first, so a discussion reads from top to bottom. */
  async list(
    requestId: string,
    { page, pageSize }: PageQueryDto,
    viewer: AuthenticatedUser,
  ): Promise<CommentsPageDto> {
    const where = { requestId, ...visibleTo(viewer) };
    const [rows, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        select: commentFields,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.comment.count({ where }),
    ]);
    return { items: await this.toDtos(rows), total, page, pageSize };
  }

  async create(
    requestId: string,
    body: string,
    { id: authorId, isAdmin }: AuthenticatedUser,
  ): Promise<CommentDto> {
    const requireApproval = await this.settings.get('comments.requireApproval');
    // Equal times mean that the comment was never edited.
    const now = new Date();
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        await assertBelowLimit(tx, authorId);
        return tx.comment.create({
          data: {
            requestId,
            authorId,
            body,
            isApproved: isApprovedOnCreate({ requireApproval, isAdmin }),
            createdAt: now,
            updatedAt: now,
          },
          select: commentFields,
        });
      });
      if (row.isApproved) this.events.publish({ requestId, authorId, body });
      return await this.toDto(row);
    } catch (error) {
      if (!isForeignKeyViolation(error)) throw error;
      throw new NotFoundException('This request no longer exists.');
    }
  }

  async updateOwn(
    id: string,
    body: string,
    { id: userId, isAdmin }: AuthenticatedUser,
  ): Promise<CommentDto> {
    const requireApproval = await this.settings.get('comments.requireApproval');
    const row = await this.prisma.$transaction(async (tx) => {
      const { isApproved } = await findOwn(tx, id, userId);
      return tx.comment.update({
        where: { id },
        data: {
          body,
          isApproved: isApprovedAfterEdit(isApproved, {
            requireApproval,
            isAdmin,
          }),
        },
        select: commentFields,
      });
    });
    return this.toDto(row);
  }

  async removeOwn(id: string, userId: string): Promise<void> {
    await findOwn(this.prisma, id, userId);
    await this.prisma.comment.delete({ where: { id }, select: { id: true } });
  }

  private async toDto(row: CommentRow): Promise<CommentDto> {
    const [comment] = await this.toDtos([row]);
    return comment;
  }

  private async toDtos(rows: CommentRow[]): Promise<CommentDto[]> {
    const authors = await this.users.getAuthors(
      rows.map(({ authorId }) => authorId),
    );
    return rows.map(({ authorId, ...comment }) => {
      const author = authors.get(authorId);
      if (!author) throw new Error(`Comment ${comment.id} has no author.`);
      const isEdited = comment.updatedAt > comment.createdAt;
      return { ...comment, author, isEdited };
    });
  }
}

function visibleTo({
  id,
  isAdmin,
}: AuthenticatedUser): Prisma.CommentWhereInput {
  return isAdmin ? {} : { OR: [{ isApproved: true }, { authorId: id }] };
}

/** Comments sent together are counted one by one, so none slips through. */
async function assertBelowLimit(
  tx: Prisma.TransactionClient,
  authorId: string,
): Promise<void> {
  await takeTurns(tx, LockKind.Comment, authorId);
  const recent = await tx.comment.count({
    where: { authorId, createdAt: { gt: new Date(Date.now() - MINUTE_MS) } },
  });
  if (recent >= MAX_COMMENTS_PER_MINUTE) {
    throw new ApiException(
      HttpStatus.TOO_MANY_REQUESTS,
      ApiErrorCode.CommentLimitReached,
      `You can add up to ${MAX_COMMENTS_PER_MINUTE} comments per minute. Wait a moment and try again.`,
    );
  }
}

async function findOwn(
  client: Prisma.TransactionClient,
  id: string,
  userId: string,
) {
  const comment = await client.comment.findUnique({
    where: { id },
    select: { authorId: true, isApproved: true },
  });
  if (!comment) throw new NotFoundException('This comment no longer exists.');
  if (comment.authorId !== userId) {
    throw new ForbiddenException('You can change only your own comments.');
  }
  return comment;
}
