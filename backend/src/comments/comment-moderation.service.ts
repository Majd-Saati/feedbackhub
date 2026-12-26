import { Injectable, NotFoundException } from '@nestjs/common';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { PrismaService } from '../database/prisma.service';

const pending = { isApproved: false };

@Injectable()
export class CommentModerationService {
  constructor(private readonly prisma: PrismaService) {}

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
    const updated = await this.prisma.$executeRaw`
      UPDATE comments SET is_approved = true WHERE id = ${id}::uuid`;
    if (updated === 0) throw new NotFoundException('This no longer exists.');
  }

  async remove(id: string): Promise<void> {
    await this.prisma.comment.delete({ where: { id }, select: { id: true } });
  }
}
