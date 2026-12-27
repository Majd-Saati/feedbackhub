import { ParamMap, Params } from '@angular/router';
import {
  Preferences,
  RequestSort,
  Taxonomy,
  sortLabels,
} from '../../../core/startup/startup.models';
import { toPageNumber, toPageSize } from '../../../core/http/page';
import { DEFAULT_PAGE_SIZE } from '../../../shared/ui/pager/page-sizes';
import { RequestListQuery } from './request.models';

// The same limit as the API.
export const MAX_SEARCH_LENGTH = 100;

/** Reads the list's state from the address. Anything invalid is ignored. */
export function parseListQuery(params: ParamMap, taxonomy: Taxonomy): RequestListQuery {
  const sort = params.get('sort');
  return {
    search: params.get('search')?.trim().slice(0, MAX_SEARCH_LENGTH) || undefined,
    categoryId: findId(taxonomy.categories, params.get('category')),
    statusId: findId(taxonomy.statuses, params.get('status')),
    sort: isSort(sort) ? sort : 'NEWEST',
    page: toPageNumber(params.get('page')),
    pageSize: toPageSize(params.get('size')),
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
    ...(query.pageSize !== DEFAULT_PAGE_SIZE && { size: query.pageSize }),
  };
}

export function toDefaultListQuery(preferences: Preferences): RequestListQuery {
  return {
    categoryId: preferences.defaultCategoryId ?? undefined,
    statusId: preferences.defaultStatusId ?? undefined,
    sort: preferences.defaultSort,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  };
}

function findId(items: { id: string }[], id: string | null): string | undefined {
  return items.find((item) => item.id === id)?.id;
}

function isSort(value: string | null): value is RequestSort {
  return value !== null && Object.hasOwn(sortLabels, value);
}
