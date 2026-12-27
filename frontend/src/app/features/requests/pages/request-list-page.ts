import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMessagesSquare, lucidePlus, lucideSearchX, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { Subject, combineLatest, map, startWith } from 'rxjs';
import { Page } from '../../../core/http/page';
import { Loadable, toLoadable } from '../../../core/http/loadable';
import { StartupStore } from '../../../core/startup/startup.store';
import { LoadFailure } from '../../../shared/ui/load-failure/load-failure';
import { Pager } from '../../../shared/ui/pager/pager';
import { FilterChange, RequestFilters } from '../components/request-filters';
import { RequestItem } from '../components/request-item';
import { parseListQuery, toListParams } from '../data-access/request-list-query';
import { RequestListStore, isSameQuery } from '../data-access/request-list.store';
import { RequestSummary } from '../data-access/request.models';

@Component({
  selector: 'app-request-list-page',
  imports: [
    HlmButtonImports,
    HlmEmptyImports,
    HlmSkeletonImports,
    LoadFailure,
    NgIcon,
    Pager,
    RequestFilters,
    RequestItem,
    RouterLink,
  ],
  providers: [provideIcons({ lucideMessagesSquare, lucidePlus, lucideSearchX, lucideX })],
  templateUrl: './request-list-page.html',
  host: { class: 'block space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestListPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(RequestListStore);
  protected readonly startup = inject(StartupStore);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');
  private readonly retries = new Subject<void>();

  protected readonly taxonomy = computed(() => this.startup.loaded().taxonomy);
  protected readonly query = computed(() => parseListQuery(this.params(), this.taxonomy()), {
    equal: isSameQuery,
  });
  protected readonly state = toSignal<
    Loadable<Page<RequestSummary>>,
    Loadable<Page<RequestSummary>>
  >(
    combineLatest([toObservable(this.query), this.retries.pipe(startWith(undefined))]).pipe(
      map(([query]) => query),
      toLoadable((query) => this.store.load(query), this.store.recall(this.query())),
    ),
    { initialValue: { value: this.store.recall(this.query()), isLoading: true } },
  );
  protected readonly isFiltered = computed(() => {
    const { search, categoryId, statusId } = this.query();
    return Boolean(search || categoryId || statusId);
  });
  protected readonly clearedParams = computed(() =>
    toListParams({ sort: this.query().sort, page: 1, pageSize: this.query().pageSize }),
  );
  protected readonly placeholders = Array.from({ length: 5 }, (_, index) => index);

  protected applyFilters({ query, isTyping }: FilterChange): void {
    void this.router.navigate(['.'], {
      relativeTo: this.route,
      queryParams: toListParams(query),
      replaceUrl: isTyping,
    });
  }

  protected retry(): void {
    this.retries.next();
  }

  protected focusSummary(): void {
    this.summary()?.nativeElement.focus({ preventScroll: true });
  }
}
