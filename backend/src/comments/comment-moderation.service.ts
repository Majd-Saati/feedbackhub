import { Injectable, NotFoundException } from '@nestjs/common';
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

  /** Written in SQL because Prisma would also mark the comment as edited. */
  async approve(id: string): Promise<void> {
    const [approved] = await this.prisma.$queryRaw<PublishedComment[]>`
      UPDATE comments SET is_approved = true
      WHERE id = ${id}::uuid AND NOT is_approved
      RETURNING request_id AS "requestId", author_id AS "authorId", body`;
    if (approved) {
      this.events.publish(approved);
      return;
    }
    // Approving twice is fine, but the comment has to exist.
    const existing = await this.prisma.comment.count({ where: { id } });
    if (existing === 0) throw new NotFoundException('This no longer exists.');
  }

  async remove(id: string): Promise<void> {
    await this.prisma.comment.delete({ where: { id }, select: { id: true } });
  }
}
