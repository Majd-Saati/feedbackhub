import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class RequestsService {
  constructor(private readonly prisma: PrismaService) {}

  /** For modules that show where something belongs. */
  async getTitles(ids: string[]): Promise<Map<string, string>> {
    const requests = await this.prisma.feedbackRequest.findMany({
      where: { id: { in: ids } },
      select: { id: true, title: true },
    });
    return new Map(requests.map(({ id, title }) => [id, title]));
  }

  /** Permanent. The database removes its votes and comments as well. */
  async remove(id: string): Promise<void> {
    await this.prisma.feedbackRequest.delete({
      where: { id },
      select: { id: true },
    });
  }
}
