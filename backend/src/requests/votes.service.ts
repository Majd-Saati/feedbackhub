import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { isForeignKeyViolation } from '../database/prisma-errors';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { SettingsService } from '../settings/settings.service';
import { VoteResultDto } from './dto/vote-result.dto';
import { RequestEvents } from './request-events';

@Injectable()
export class VotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly events: RequestEvents,
  ) {}

  /** Voting twice is not an error: the database keeps a single vote. */
  async vote(requestId: string, userId: string): Promise<VoteResultDto> {
    if (!(await this.settings.get('features.voting'))) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        ApiErrorCode.VotingDisabled,
        'Voting is switched off at the moment.',
      );
    }
    try {
      const { count } = await this.prisma.vote.createMany({
        data: { requestId, userId },
        skipDuplicates: true,
      });
      if (count > 0) this.events.publishVote({ requestId, voterId: userId });
    } catch (error) {
      if (isForeignKeyViolation(error)) throw requestMissing();
      throw error;
    }
    return { voteCount: await this.count(requestId), hasVoted: true };
  }

  /** Works while voting is off, so nobody is stuck with an old vote. */
  async withdraw(requestId: string, userId: string): Promise<VoteResultDto> {
    await this.prisma.vote.deleteMany({ where: { requestId, userId } });
    return { voteCount: await this.count(requestId), hasVoted: false };
  }

  /** Part of deleting an account. */
  async removeAllOf(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    await tx.vote.deleteMany({ where: { userId } });
  }

  private async count(requestId: string): Promise<number> {
    const request = await this.prisma.feedbackRequest.findUnique({
      where: { id: requestId },
      select: { _count: { select: { votes: true } } },
    });
    if (!request) throw requestMissing();
    return request._count.votes;
  }
}

const requestMissing = () =>
  new NotFoundException('This request no longer exists.');
