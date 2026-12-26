import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CommentCountsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Requests without approved comments are left out. */
  async countApproved(requestIds: string[]): Promise<Map<string, number>> {
    const groups = await this.prisma.comment.groupBy({
      by: ['requestId'],
      where: { requestId: { in: requestIds }, isApproved: true },
      _count: true,
    });
    return new Map(groups.map(({ requestId, _count }) => [requestId, _count]));
  }
}
