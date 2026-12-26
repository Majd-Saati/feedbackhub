import { Injectable, NotFoundException } from '@nestjs/common';
import { ValidationFailedException } from '../common/validation/validation-failed.exception';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { CreateStatusDto } from './dto/create-status.dto';
import { StatusDto } from './dto/status.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import {
  defaultStatusRequired,
  listOutdated,
  statusRetired,
  toTaxonomyError,
} from './taxonomy-errors';
import { isCompleteOrder } from './taxonomy-rules';

const statusFields = {
  id: true,
  name: true,
  color: true,
  isActive: true,
  isDefault: true,
};

@Injectable()
export class StatusesService {
  constructor(private readonly prisma: PrismaService) {}

  list(client: Prisma.TransactionClient = this.prisma): Promise<StatusDto[]> {
    return client.status.findMany({
      select: statusFields,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
    });
  }

  /**
   * Call inside the transaction that uses the status. The lock keeps it from
   * being retired before that transaction ends.
   */
  async assertActive(tx: Prisma.TransactionClient, id: string): Promise<void> {
    const active = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM statuses WHERE id = ${id}::uuid AND is_active FOR SHARE`;
    if (active.length === 0) {
      throw new ValidationFailedException([
        { field: 'statusId', message: 'Choose an active status.' },
      ]);
    }
  }

  /** The status given to new requests, locked like in assertActive. */
  async getDefaultId(tx: Prisma.TransactionClient): Promise<string> {
    const [status] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM statuses WHERE is_default FOR SHARE`;
    if (!status) throw new Error('There is no default status.');
    return status.id;
  }

  async create({ name, color }: CreateStatusDto): Promise<StatusDto> {
    const last = await this.prisma.status.aggregate({
      _max: { sortOrder: true },
    });
    const sortOrder = (last._max.sortOrder ?? -1) + 1;
    try {
      return await this.prisma.status.create({
        data: { name, color, sortOrder },
        select: statusFields,
      });
    } catch (error) {
      throw toTaxonomyError(error);
    }
  }

  async update(id: string, changes: UpdateStatusDto): Promise<StatusDto> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (changes.isActive === false) await assertNotDefault(tx, id);
        return tx.status.update({
          where: { id },
          data: changes,
          select: statusFields,
        });
      });
    } catch (error) {
      throw toTaxonomyError(error);
    }
  }

  makeDefault(id: string): Promise<StatusDto> {
    return this.prisma.$transaction(async (tx) => {
      const status = (await lockStatuses(tx)).find((item) => item.id === id);
      if (!status) throw new NotFoundException('This no longer exists.');
      if (!status.isActive) throw statusRetired();

      await tx.status.updateMany({
        where: { isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
      return tx.status.update({
        where: { id },
        data: { isDefault: true },
        select: statusFields,
      });
    });
  }

  reorder(ids: string[]): Promise<StatusDto[]> {
    return this.prisma.$transaction(async (tx) => {
      if (!isCompleteOrder(await lockStatuses(tx), ids)) throw listOutdated();
      await tx.$executeRaw`
        UPDATE statuses
        SET sort_order = positions.position, updated_at = now()
        FROM unnest(${ids}::uuid[]) WITH ORDINALITY AS positions (id, position)
        WHERE statuses.id = positions.id`;
      return this.list(tx);
    });
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        await assertNotDefault(tx, id);
        await tx.status.delete({ where: { id }, select: { id: true } });
      });
    } catch (error) {
      throw toTaxonomyError(error);
    }
  }
}

/** The default is always active, so at least one status stays available. */
async function assertNotDefault(tx: Prisma.TransactionClient, id: string) {
  const statuses = await lockStatuses(tx);
  if (statuses.some((status) => status.id === id && status.isDefault)) {
    throw defaultStatusRequired();
  }
}

/** Makes admins who act together take turns, so each sees the other's change. */
function lockStatuses(tx: Prisma.TransactionClient) {
  return tx.$queryRaw<{ id: string; isActive: boolean; isDefault: boolean }[]>`
    SELECT id, is_active AS "isActive", is_default AS "isDefault"
    FROM statuses
    ORDER BY id
    FOR NO KEY UPDATE`;
}
