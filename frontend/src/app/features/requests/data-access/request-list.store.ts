import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Page } from '../../../core/http/page';
import { RequestListQuery, RequestScope, RequestSummary } from './request.models';
import { RequestsApi } from './requests.api';

interface LastList {
  scope: RequestScope;
  query: RequestListQuery;
  page?: Page<RequestSummary>;
}

/** Remembers the last list, so returning to it shows the same place at once. */
@Injectable({ providedIn: 'root' })
export class RequestListStore {
  private readonly api = inject(RequestsApi);
  private readonly lastList = signal<LastList | undefined>(undefined);

  readonly last = this.lastList.asReadonly();

  load(scope: RequestScope, query: RequestListQuery): Observable<Page<RequestSummary>> {
    return this.api
      .list(scope, query)
      .pipe(tap((page) => this.lastList.set({ scope, query, page })));
  }

  recall(scope: RequestScope, query: RequestListQuery): Page<RequestSummary> | undefined {
    const last = this.lastList();
    return last?.scope === scope && isSameQuery(last.query, query) ? last.page : undefined;
  }

  /** Keeps the place, but not the items, because one of them is gone. */
  forgetResults(): void {
    this.lastList.update((last) => last && { scope: last.scope, query: last.query });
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
