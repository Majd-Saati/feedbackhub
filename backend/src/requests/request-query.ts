import type { Prisma } from '../generated/prisma/client';
import { RequestSort } from '../generated/prisma/enums';
import type { ListRequestsQueryDto } from './dto/list-requests-query.dto';

type Filters = Pick<ListRequestsQueryDto, 'search' | 'categoryId' | 'statusId'>;
type OrderBy = Prisma.FeedbackRequestOrderByWithRelationInput;

const sortOrders: Record<RequestSort, OrderBy> = {
  NEWEST: { createdAt: 'desc' },
  MOST_VOTED: { votes: { _count: 'desc' } },
  RECENTLY_UPDATED: { updatedAt: 'desc' },
};

export function toWhere(filters: Filters): Prisma.FeedbackRequestWhereInput {
  const { search, categoryId, statusId } = filters;
  const text = search
    ? { contains: escapeWildcards(search), mode: 'insensitive' as const }
    : undefined;
  return {
    ...(categoryId?.length && { categoryId: { in: categoryId } }),
    ...(statusId?.length && { statusId: { in: statusId } }),
    ...(text && { OR: [{ title: text }, { description: text }] }),
  };
}

/** Ends with a unique field, so items never repeat or go missing on pages. */
export function toOrderBy(sort: RequestSort): OrderBy[] {
  return [
    { isPinned: 'desc' },
    sortOrders[sort],
    ...(sort === RequestSort.NEWEST ? [] : [{ createdAt: 'desc' as const }]),
    { id: 'desc' },
  ];
}

/** Without this, searching for "100%" would also find "1000". */
function escapeWildcards(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
