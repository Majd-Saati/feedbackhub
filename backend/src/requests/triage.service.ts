import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { StatusesService } from '../taxonomy/statuses.service';
import { TriageRequestDto } from './dto/triage-request.dto';
import { TriagedRequestDto } from './dto/triaged-request.dto';

@Injectable()
export class TriageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly statuses: StatusesService,
  ) {}

  triage(id: string, changes: TriageRequestDto): Promise<TriagedRequestDto> {
    const { statusId, isPinned } = changes;
    return this.prisma.$transaction(async (tx) => {
      if (statusId) await this.statuses.assertActive(tx, statusId);
      const { updatedAt } = await tx.feedbackRequest.findUniqueOrThrow({
        where: { id },
        select: { updatedAt: true },
      });
      return tx.feedbackRequest.update({
        where: { id },
        // Pinning alone must not move the request up as "recently updated".
        data: { statusId, isPinned, ...(!statusId && { updatedAt }) },
        select: { id: true, statusId: true, isPinned: true, updatedAt: true },
      });
    });
  }
}
