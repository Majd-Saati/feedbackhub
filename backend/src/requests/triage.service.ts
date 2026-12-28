import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { StatusesService } from '../taxonomy/statuses.service';
import { TriageRequestDto } from './dto/triage-request.dto';
import { TriagedRequestDto } from './dto/triaged-request.dto';
import { RequestEvents } from './request-events';

@Injectable()
export class TriageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly statuses: StatusesService,
    private readonly events: RequestEvents,
  ) {}

  async triage(
    id: string,
    changes: TriageRequestDto,
    adminId: string,
  ): Promise<TriagedRequestDto> {
    const { statusId, isPinned } = changes;
    const { before, after } = await this.prisma.$transaction(async (tx) => {
      if (statusId) await this.statuses.assertActive(tx, statusId);
      const before = await tx.feedbackRequest.findUniqueOrThrow({
        where: { id },
        select: { statusId: true, updatedAt: true },
      });
      const after = await tx.feedbackRequest.update({
        where: { id },
        // Pinning alone must not move the request up as "recently updated".
        data: {
          statusId,
          isPinned,
          ...(!statusId && { updatedAt: before.updatedAt }),
        },
        select: {
          id: true,
          statusId: true,
          isPinned: true,
          updatedAt: true,
          status: { select: { name: true } },
        },
      });
      return { before, after };
    });
    const { status, ...triaged } = after;
    if (triaged.statusId !== before.statusId) {
      this.events.publishStatusChange({
        requestId: id,
        statusName: status.name,
        changedById: adminId,
      });
    }
    return triaged;
  }
}
