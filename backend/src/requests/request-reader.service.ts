import { Injectable, NotFoundException } from '@nestjs/common';
import { CommentCountsService } from '../comments/comment-counts.service';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { UsersService } from '../users/users.service';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto';
import { RequestDetailsDto } from './dto/request-details.dto';
import { RequestSummaryDto } from './dto/request-summary.dto';
import { RequestsPageDto } from './dto/requests-page.dto';
import { toOrderBy, toWhere } from './request-query';

const summaryFields = (viewerId: string) =>
  ({
    id: true,
    title: true,
    categoryId: true,
    statusId: true,
    authorId: true,
    isPinned: true,
    createdAt: true,
    updatedAt: true,
    _count: { select: { votes: true } },
    votes: { where: { userId: viewerId }, select: { userId: true } },
  }) satisfies Prisma.FeedbackRequestSelect;

type SummaryRow = Prisma.FeedbackRequestGetPayload<{
  select: ReturnType<typeof summaryFields>;
}>;

@Injectable()
export class RequestReaderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly commentCounts: CommentCountsService,
  ) {}

  list(
    query: ListRequestsQueryDto,
    viewerId: string,
  ): Promise<RequestsPageDto> {
    return this.findPage(toWhere(query), query, viewerId);
  }

  /** Only the requests that the user wrote. */
  listOwn(
    query: ListRequestsQueryDto,
    userId: string,
  ): Promise<RequestsPageDto> {
    const where = { ...toWhere(query), authorId: userId };
    return this.findPage(where, query, userId);
  }

  async getDetails(id: string, viewerId: string): Promise<RequestDetailsDto> {
    const row = await this.prisma.feedbackRequest.findUnique({
      where: { id },
      select: { ...summaryFields(viewerId), description: true },
    });
    if (!row) throw new NotFoundException('This request no longer exists.');

    const [summary] = await this.toSummaries([row]);
    return { ...summary, description: row.description };
  }

  private async findPage(
    where: Prisma.FeedbackRequestWhereInput,
    { page, pageSize, sort }: ListRequestsQueryDto,
    viewerId: string,
  ): Promise<RequestsPageDto> {
    const [rows, total] = await Promise.all([
      this.prisma.feedbackRequest.findMany({
        where,
        select: summaryFields(viewerId),
        orderBy: toOrderBy(sort),
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.feedbackRequest.count({ where }),
    ]);
    return { items: await this.toSummaries(rows), total, page, pageSize };
  }

  /** Loads authors and comment counts once for the whole list. */
  private async toSummaries(rows: SummaryRow[]): Promise<RequestSummaryDto[]> {
    const [authors, commentCounts] = await Promise.all([
      this.users.getAuthors(rows.map(({ authorId }) => authorId)),
      this.commentCounts.countApproved(rows.map(({ id }) => id)),
    ]);
    return rows.map((row) => {
      const author = authors.get(row.authorId);
      if (!author) throw new Error(`Request ${row.id} has no author.`);
      return {
        id: row.id,
        title: row.title,
        categoryId: row.categoryId,
        statusId: row.statusId,
        isPinned: row.isPinned,
        author,
        voteCount: row._count.votes,
        hasVoted: row.votes.length > 0,
        commentCount: commentCounts.get(row.id) ?? 0,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    });
  }
}
