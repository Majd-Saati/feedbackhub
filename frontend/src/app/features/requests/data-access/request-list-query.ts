import { ParamMap, Params } from '@angular/router';
import { Preferences, RequestSort, Taxonomy } from '../../../core/startup/startup.models';
import { RequestListQuery } from './request.models';

// The same limits as the API.
export const MAX_SEARCH_LENGTH = 100;
const MAX_PAGE = 10_000;

export const sortLabels: Record<RequestSort, string> = {
  NEWEST: 'Newest',
  MOST_VOTED: 'Most voted',
  RECENTLY_UPDATED: 'Recently updated',
};

/** Reads the list's state from the address. Anything invalid is ignored. */
export function parseListQuery(params: ParamMap, taxonomy: Taxonomy): RequestListQuery {
  const page = Number(params.get('page'));
  const sort = params.get('sort');
  return {
    search: params.get('search')?.trim().slice(0, MAX_SEARCH_LENGTH) || undefined,
    categoryId: findId(taxonomy.categories, params.get('category')),
    statusId: findId(taxonomy.statuses, params.get('status')),
    sort: isSort(sort) ? sort : 'NEWEST',
    page: Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1,
  };
}

/** The sort order is always included, so a cleared list differs from one never opened. */
export function toListParams(query: RequestListQuery): Params {
  return {
    ...(query.search && { search: query.search }),
    ...(query.categoryId && { category: query.categoryId }),
    ...(query.statusId && { status: query.statusId }),
    sort: query.sort,
    ...(query.page > 1 && { page: query.page }),
  };
}

export function toDefaultListQuery(preferences: Preferences): RequestListQuery {
  return {
    categoryId: preferences.defaultCategoryId ?? undefined,
    statusId: preferences.defaultStatusId ?? undefined,
    sort: preferences.defaultSort,
    page: 1,
  };
}

function findId(items: { id: string }[], id: string | null): string | undefined {
  return items.find((item) => item.id === id)?.id;
}

function isSort(value: string | null): value is RequestSort {
  return value !== null && Object.hasOwn(sortLabels, value);
}
