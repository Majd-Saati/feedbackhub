import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSlidersHorizontal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { debounceTime, merge, map } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';
import { RequestSort, Taxonomy, requestSorts } from '../../../core/startup/startup.models';
import { SelectField, SelectOption } from '../../../shared/forms/select-field';
import { TextField } from '../../../shared/forms/text-field';
import { MAX_SEARCH_LENGTH } from '../data-access/request-list-query';
import { isSameQuery } from '../data-access/request-list.store';
import { RequestListQuery } from '../data-access/request.models';
import { LanguageService } from '../../../core/language/language.service';

export interface FilterChange {
  query: RequestListQuery;
  /** Typing should not add a step to the browser history for every pause. */
  isTyping: boolean;
}

const SEARCH_DELAY_MS = 300;

@Component({
  selector: 'app-request-filters',
  imports: [HlmButtonImports, I18NextEagerPipe, NgIcon, SelectField, TextField],
  providers: [provideIcons({ lucideSlidersHorizontal })],
  template: `
    <div class="flex gap-2">
      <app-text-field
        class="min-w-0 flex-1"
        [label]="'requests.search' | i18nextEager"
        type="search"
        [control]="form.controls.search"
      />
      <button
        hlmBtn
        class="mt-5 sm:hidden"
        variant="outline"
        type="button"
        aria-controls="request-filters"
        [attr.aria-expanded]="isOpen()"
        (click)="isOpen.set(!isOpen())"
      >
        <ng-icon aria-hidden="true" name="lucideSlidersHorizontal" />
        {{
          (activeCount() ? 'requests.activeFilters' : 'requests.filters')
            | i18nextEager: { count: activeCount() }
        }}
      </button>
    </div>
    <div
      id="request-filters"
      class="gap-4 sm:grid sm:grid-cols-3"
      [class]="isOpen() ? 'grid' : 'hidden'"
    >
      <app-select-field
        [label]="'requests.category' | i18nextEager"
        [emptyLabel]="'requests.allCategories' | i18nextEager"
        [options]="categories()"
        [control]="form.controls.categoryId"
      />
      <app-select-field
        [label]="'requests.status' | i18nextEager"
        [emptyLabel]="'requests.allStatuses' | i18nextEager"
        [options]="statuses()"
        [control]="form.controls.statusId"
      />
      <app-select-field
        [label]="'requests.sortBy' | i18nextEager"
        [options]="sorts()"
        [control]="form.controls.sort"
      />
    </div>
  `,
  host: { role: 'search', class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestFilters {
  private readonly language = inject(LanguageService);
  readonly query = input.required<RequestListQuery>();
  readonly taxonomy = input.required<Taxonomy>();
  readonly changed = output<FilterChange>();

  protected readonly form = new FormGroup({
    search: new FormControl('', {
      nonNullable: true,
      validators: Validators.maxLength(MAX_SEARCH_LENGTH),
    }),
    categoryId: new FormControl<string | null>(null),
    statusId: new FormControl<string | null>(null),
    sort: new FormControl<string | null>('NEWEST'),
  });
  protected readonly sorts = computed(() =>
    this.language.options(requestSorts, (sort) => `sorts.${sort}`),
  );
  protected readonly categories = computed(() => this.toOptions(this.taxonomy().categories));
  protected readonly statuses = computed(() => this.toOptions(this.taxonomy().statuses));
  protected readonly isOpen = signal(false);
  protected readonly activeCount = computed(
    () => [this.query().categoryId, this.query().statusId].filter(Boolean).length,
  );

  private lastEmitted?: RequestListQuery;

  constructor() {
    effect(() => {
      const query = this.query();
      // Our own change comes back through the address. By then the user may have typed more.
      if (this.lastEmitted && isSameQuery(this.lastEmitted, query)) return;
      this.form.setValue(
        {
          search: query.search ?? '',
          categoryId: query.categoryId ?? null,
          statusId: query.statusId ?? null,
          sort: query.sort,
        },
        { emitEvent: false },
      );
    });

    const { search, ...selects } = this.form.controls;
    merge(
      search.valueChanges.pipe(
        debounceTime(SEARCH_DELAY_MS),
        map(() => true),
      ),
      ...Object.values(selects).map((control) => control.valueChanges.pipe(map(() => false))),
    )
      .pipe(takeUntilDestroyed())
      .subscribe((isTyping) => this.emit(isTyping));
  }

  private emit(isTyping: boolean): void {
    if (this.form.invalid) return;
    const { search, categoryId, statusId, sort } = this.form.getRawValue();
    const query: RequestListQuery = {
      search: search.trim() || undefined,
      categoryId: categoryId ?? undefined,
      statusId: statusId ?? undefined,
      sort: sort as RequestSort,
      // The old page number means nothing in a different list.
      page: 1,
      pageSize: this.query().pageSize,
    };
    if (isSameQuery(query, { ...this.query(), page: 1 })) return;
    this.lastEmitted = query;
    this.changed.emit({ query, isTyping });
  }

  /** Retired values stay available, because old requests still use them. */
  private toOptions(items: { id: string; name: string; isActive: boolean }[]): SelectOption[] {
    return items.map(({ id, name, isActive }) => ({
      value: id,
      label: isActive ? name : this.language.t('common.retiredName', { name }),
    }));
  }
}
