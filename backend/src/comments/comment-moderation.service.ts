import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { PrismaService } from '../database/prisma.service';
import { CommentEvents } from './comment-events';
import type { PublishedComment } from './comment-events';

const pending = { isApproved: false };

@Injectable()
export class CommentModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: CommentEvents,
  ) {}

  /** Oldest first, so nobody waits longer than needed. */
  async listPending({ page, pageSize }: PageQueryDto) {
    const [comments, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: pending,
        select: {
          id: true,
          body: true,
          createdAt: true,
          updatedAt: true,
          authorId: true,
          requestId: true,
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.comment.count({ where: pending }),
    ]);
    return { comments, total };
  }

  /**
   * Approves only the version the admin read. Otherwise the author could
   * replace the text just before the approval. Written in SQL because Prisma
   * would also mark the comment as edited.
   */
  async approve(id: string, readVersion: Date): Promise<void> {
    const [approved] = await this.prisma.$queryRaw<PublishedComment[]>`
      UPDATE comments SET is_approved = true
      WHERE id = ${id}::uuid AND NOT is_approved
        AND updated_at = ${readVersion}::timestamptz
      RETURNING request_id AS "requestId", author_id AS "authorId", body`;
    if (approved) {
      this.events.publish(approved);
      return;
    }
    const comment = await this.prisma.comment.findUnique({
      where: { id },
      select: { isApproved: true },
    });
    if (!comment) throw new NotFoundException('This no longer exists.');
    // Approving twice is fine.
    if (comment.isApproved) return;
    throw new ApiException(
      HttpStatus.CONFLICT,
      ApiErrorCode.CommentChanged,
      'The author changed this comment. Read it again before you approve it.',
    );
  }

  async remove(id: string): Promise<void> {
    await this.prisma.comment.delete({ where: { id }, select: { id: true } });
  }
}
