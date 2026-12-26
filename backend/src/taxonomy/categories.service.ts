import { Injectable } from '@nestjs/common';
import { ValidationFailedException } from '../common/validation/validation-failed.exception';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { CategoryDto } from './dto/category.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import {
  lastActiveCategory,
  listOutdated,
  toTaxonomyError,
} from './taxonomy-errors';
import { isCompleteOrder, isLastActive } from './taxonomy-rules';

const categoryFields = { id: true, name: true, isActive: true };

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list(client: Prisma.TransactionClient = this.prisma): Promise<CategoryDto[]> {
    return client.category.findMany({
      select: categoryFields,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
    });
  }

  /**
   * Call inside the transaction that uses the category. The lock keeps it from
   * being retired before that transaction ends.
   */
  async assertActive(tx: Prisma.TransactionClient, id: string): Promise<void> {
    const active = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM categories WHERE id = ${id}::uuid AND is_active FOR SHARE`;
    if (active.length === 0) {
      throw new ValidationFailedException([
        { field: 'categoryId', message: 'Choose an active category.' },
      ]);
    }
  }

  async create({ name }: CreateCategoryDto): Promise<CategoryDto> {
    const last = await this.prisma.category.aggregate({
      _max: { sortOrder: true },
    });
    const sortOrder = (last._max.sortOrder ?? -1) + 1;
    try {
      return await this.prisma.category.create({
        data: { name, sortOrder },
        select: categoryFields,
      });
    } catch (error) {
      throw toTaxonomyError(error);
    }
  }

  async update(id: string, changes: UpdateCategoryDto): Promise<CategoryDto> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (changes.isActive === false) await assertNotLastActive(tx, id);
        return tx.category.update({
          where: { id },
          data: changes,
          select: categoryFields,
        });
      });
    } catch (error) {
      throw toTaxonomyError(error);
    }
  }

  reorder(ids: string[]): Promise<CategoryDto[]> {
    return this.prisma.$transaction(async (tx) => {
      if (!isCompleteOrder(await lockCategories(tx), ids)) throw listOutdated();
      await tx.$executeRaw`
        UPDATE categories
        SET sort_order = positions.position, updated_at = now()
        FROM unnest(${ids}::uuid[]) WITH ORDINALITY AS positions (id, position)
        WHERE categories.id = positions.id`;
      return this.list(tx);
    });
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        await assertNotLastActive(tx, id);
        await tx.category.delete({ where: { id }, select: { id: true } });
      });
    } catch (error) {
      throw toTaxonomyError(error);
    }
  }
}

async function assertNotLastActive(tx: Prisma.TransactionClient, id: string) {
  if (isLastActive(await lockCategories(tx), id)) throw lastActiveCategory();
}

/** Makes admins who act together take turns, so each sees the other's change. */
function lockCategories(tx: Prisma.TransactionClient) {
  return tx.$queryRaw<{ id: string; isActive: boolean }[]>`
    SELECT id, is_active AS "isActive"
    FROM categories
    ORDER BY id
    FOR NO KEY UPDATE`;
}
