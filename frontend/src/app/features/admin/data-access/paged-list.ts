import { Signal, computed, effect, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, combineLatest, startWith } from 'rxjs';
import { Loadable, toLoadable } from '../../../core/http/loadable';
import { Page, toPageNumber, toPageSize } from '../../../core/http/page';

export interface PagedList<T> {
  state: Signal<Loadable<Page<T>>>;
  /** After a change or a failure. */
  reload: () => void;
}

/** A list whose page number and size are in the address. Call it while a page component is created. */
export function injectPagedList<T>(
  load: (page: number, pageSize: number) => Observable<Page<T>>,
): PagedList<T> {
  const route = inject(ActivatedRoute);
  const router = inject(Router);
  const reloads = new Subject<void>();
  const params = toSignal(route.queryParamMap, { requireSync: true });
  const page = computed(() => toPageNumber(params().get('page')));
  const pageSize = computed(() => toPageSize(params().get('size')));
  const state = toSignal<Loadable<Page<T>>, Loadable<Page<T>>>(
    combineLatest([
      toObservable(computed(() => ({ page: page(), pageSize: pageSize() }))),
      reloads.pipe(startWith(undefined)),
    ]).pipe(toLoadable(([query]) => load(query.page, query.pageSize))),
    { initialValue: { isLoading: true } },
  );

  // Handling the last item of a page leaves it empty, so show the page before it.
  effect(() => {
    const { value, isLoading } = state();
    if (isLoading || !value || value.items.length || value.page === 1) return;
    const lastPage = Math.max(1, Math.ceil(value.total / value.pageSize));
    void router.navigate([], {
      relativeTo: route,
      queryParams: { page: lastPage > 1 ? lastPage : null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  });

  return { state, reload: () => reloads.next() };
}
