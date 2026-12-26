import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TaxonomyDto } from './dto/taxonomy.dto';

const displayOrder = [
  { sortOrder: 'asc' as const },
  { name: 'asc' as const },
  { id: 'asc' as const },
];

@Injectable()
export class TaxonomyService {
  constructor(private readonly prisma: PrismaService) {}

  /** Includes retired values, because older requests still use them. */
  async getAll(): Promise<TaxonomyDto> {
    const [categories, statuses] = await Promise.all([
      this.prisma.category.findMany({
        select: { id: true, name: true, isActive: true },
        orderBy: displayOrder,
      }),
      this.prisma.status.findMany({
        select: {
          id: true,
          name: true,
          color: true,
          isActive: true,
          isDefault: true,
        },
        orderBy: displayOrder,
      }),
    ]);
    return { categories, statuses };
  }
}
