import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Page } from '../../../core/http/page';
import { RequestListQuery, RequestSummary } from './request.models';
import { RequestsApi } from './requests.api';

/** Remembers the last list, so returning to it shows the same place at once. */
@Injectable({ providedIn: 'root' })
export class RequestListStore {
  private readonly api = inject(RequestsApi);
  private readonly last = signal<
    { query: RequestListQuery; page?: Page<RequestSummary> } | undefined
  >(undefined);

  load(query: RequestListQuery): Observable<Page<RequestSummary>> {
    return this.api.list(query).pipe(tap((page) => this.last.set({ query, page })));
  }

  recall(query: RequestListQuery): Page<RequestSummary> | undefined {
    const last = this.last();
    return last && isSameQuery(last.query, query) ? last.page : undefined;
  }

  /** Keeps the place, but not the items, because one of them is gone. */
  forgetResults(): void {
    this.last.update((last) => last && { query: last.query });
  }

  lastQuery(): RequestListQuery | undefined {
    return this.last()?.query;
  }
}

export function isSameQuery(a: RequestListQuery, b: RequestListQuery): boolean {
  return (
    a.search === b.search &&
    a.categoryId === b.categoryId &&
    a.statusId === b.statusId &&
    a.sort === b.sort &&
    a.page === b.page &&
    a.pageSize === b.pageSize
  );
}
