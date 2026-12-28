import {
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { LockKind, takeTurns } from '../database/locks';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { SettingsService } from '../settings/settings.service';
import { CategoriesService } from '../taxonomy/categories.service';
import { StatusesService } from '../taxonomy/statuses.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';

const SUBMISSION_WINDOW_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly categories: CategoriesService,
    private readonly statuses: StatusesService,
  ) {}

  /** For modules that show where something belongs. */
  async getTitles(ids: string[]): Promise<Map<string, string>> {
    const requests = await this.prisma.feedbackRequest.findMany({
      where: { id: { in: ids } },
      select: { id: true, title: true },
    });
    return new Map(requests.map(({ id, title }) => [id, title]));
  }

  /** For notifications. Returns null when the request was deleted. */
  async getForEmail(id: string) {
    const request = await this.prisma.feedbackRequest.findUnique({
      where: { id },
      select: {
        authorId: true,
        title: true,
        _count: { select: { votes: true } },
      },
    });
    if (!request) return null;
    const { authorId, title, _count } = request;
    return { authorId, title, voteCount: _count.votes };
  }

  /**
   * True once per hour for each request, also when votes arrive together or at
   * several servers. Otherwise voting and withdrawing again and again would
   * fill an inbox. Written in SQL because Prisma would also mark the request
   * as updated.
   */
  async claimVoteEmail(id: string): Promise<boolean> {
    const claimed = await this.prisma.$executeRaw`
      UPDATE feedback_requests SET vote_email_at = now()
      WHERE id = ${id}::uuid
        AND (vote_email_at IS NULL OR vote_email_at < now() - interval '1 hour')`;
    return claimed > 0;
  }

  /** Returns the ID of the new request. */
  async create(input: CreateRequestDto, authorId: string): Promise<string> {
    const { title, description, categoryId } = input;
    const limit = await this.settings.get('submissions.dailyLimit');

    return this.prisma.$transaction(async (tx) => {
      await assertBelowLimit(tx, authorId, limit);
      await this.categories.assertActive(tx, categoryId);
      const statusId = await this.statuses.getDefaultId(tx);
      const { id } = await tx.feedbackRequest.create({
        data: { title, description, categoryId, statusId, authorId },
        select: { id: true },
      });
      return id;
    });
  }

  async updateOwn(
    id: string,
    { title, description, categoryId }: UpdateRequestDto,
    userId: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await findOwn(tx, id, userId);
      // A request may keep a category that was retired after it was sent.
      if (categoryId && categoryId !== current.categoryId) {
        await this.categories.assertActive(tx, categoryId);
      }
      await tx.feedbackRequest.update({
        where: { id },
        data: { title, description, categoryId },
        select: { id: true },
      });
    });
  }

  async removeOwn(id: string, userId: string): Promise<void> {
    await findOwn(this.prisma, id, userId);
    await this.remove(id);
  }

  /** Permanent. The database removes its votes and comments as well. */
  async remove(id: string): Promise<void> {
    await this.prisma.feedbackRequest.delete({
      where: { id },
      select: { id: true },
    });
  }
}

/** Requests sent together are counted one by one, so none slips through. */
async function assertBelowLimit(
  tx: Prisma.TransactionClient,
  authorId: string,
  limit: number,
): Promise<void> {
  await takeTurns(tx, LockKind.Submission, authorId);
  const windowStart = new Date(Date.now() - SUBMISSION_WINDOW_MS);
  const recent = await tx.feedbackRequest.count({
    where: { authorId, createdAt: { gt: windowStart } },
  });
  if (recent >= limit) {
    throw new ApiException(
      HttpStatus.TOO_MANY_REQUESTS,
      ApiErrorCode.SubmissionLimitReached,
      `You can send up to ${limit} requests within 24 hours. Try again later.`,
    );
  }
}

async function findOwn(
  client: Prisma.TransactionClient,
  id: string,
  userId: string,
) {
  const request = await client.feedbackRequest.findUnique({
    where: { id },
    select: { authorId: true, categoryId: true },
  });
  if (!request) throw new NotFoundException('This request no longer exists.');
  if (request.authorId !== userId) {
    throw new ForbiddenException('You can change only your own requests.');
  }
  return request;
}
