import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { I18NextEagerPipe } from 'angular-i18next';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from './page-sizes';

/** Moves through a list and sets how much one page shows. Both live in the address. */
@Component({
  selector: 'app-pager',
  imports: [HlmButtonImports, HlmInputImports, I18NextEagerPipe, NgIcon, RouterLink],
  providers: [provideIcons({ lucideChevronDown, lucideChevronLeft, lucideChevronRight })],
  template: `
    @if (total() > smallestSize) {
      <nav
        class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-4 text-sm"
        [attr.aria-label]="'pager.label' | i18nextEager"
      >
        <div class="flex items-center gap-3">
          <label class="flex items-center gap-2">
            {{ 'pager.perPage' | i18nextEager }}
            <span class="relative">
              <select
                hlmInput
                class="w-auto cursor-pointer appearance-none pe-8 text-sm pointer-coarse:text-base"
                (change)="showSize($event)"
              >
                @for (size of sizes(); track size) {
                  <option [value]="size" [selected]="size === pageSize()">{{ size }}</option>
                }
              </select>
              <ng-icon
                class="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
                name="lucideChevronDown"
              />
            </span>
          </label>
          <span class="text-muted-foreground">{{ 'pager.range' | i18nextEager: range() }}</span>
        </div>
        @if (pageCount() > 1) {
          <div class="flex items-center gap-2">
            @if (page() > 1) {
              <a
                hlmBtn
                variant="outline"
                size="icon"
                [attr.aria-label]="'pager.previous' | i18nextEager"
                routerLink="."
                queryParamsHandling="merge"
                [queryParams]="paramsOf(page() - 1)"
                (click)="followed.emit()"
              >
                <ng-icon aria-hidden="true" name="lucideChevronLeft" class="rtl:-scale-x-100" />
              </a>
            } @else {
              <button
                hlmBtn
                variant="outline"
                size="icon"
                type="button"
                disabled
                [attr.aria-label]="'pager.previous' | i18nextEager"
              >
                <ng-icon aria-hidden="true" name="lucideChevronLeft" class="rtl:-scale-x-100" />
              </button>
            }
            <label class="flex items-center gap-2">
              {{ 'pager.page' | i18nextEager }}
              <span class="relative">
                <select
                  hlmInput
                  class="w-auto cursor-pointer appearance-none pe-8 text-sm pointer-coarse:text-base"
                  (change)="showPage($event)"
                >
                  @for (number of pages(); track number) {
                    <option [value]="number" [selected]="number === page()">{{ number }}</option>
                  }
                </select>
                <ng-icon
                  class="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                  name="lucideChevronDown"
                />
              </span>
              {{ 'pager.ofPages' | i18nextEager: { count: pageCount() } }}
            </label>
            @if (page() < pageCount()) {
              <a
                hlmBtn
                variant="outline"
                size="icon"
                [attr.aria-label]="'pager.next' | i18nextEager"
                routerLink="."
                queryParamsHandling="merge"
                [queryParams]="paramsOf(page() + 1)"
                (click)="followed.emit()"
              >
                <ng-icon aria-hidden="true" name="lucideChevronRight" class="rtl:-scale-x-100" />
              </a>
            } @else {
              <button
                hlmBtn
                variant="outline"
                size="icon"
                type="button"
                disabled
                [attr.aria-label]="'pager.next' | i18nextEager"
              >
                <ng-icon aria-hidden="true" name="lucideChevronRight" class="rtl:-scale-x-100" />
              </button>
            }
          </div>
        }
      </nav>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pager {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  /** Lets the page move the focus, because the used link can disappear. */
  readonly followed = output();

  protected readonly smallestSize = PAGE_SIZES[0];
  /** Also shows a size that is not one of ours, so the list never lies. */
  protected readonly sizes = computed(() =>
    [...new Set([...PAGE_SIZES, this.pageSize()])].sort((a, b) => a - b),
  );
  protected readonly pageCount = computed(() => Math.ceil(this.total() / this.pageSize()));
  protected readonly pages = computed(() =>
    Array.from({ length: this.pageCount() }, (_, index) => index + 1),
  );
  protected readonly range = computed(() => {
    const first = (this.page() - 1) * this.pageSize() + 1;
    const last = Math.min(this.page() * this.pageSize(), this.total());
    return { first, last, total: this.total() };
  });

  /** The focus stays on the list of choices, so the arrow keys can go on. */
  protected showPage(event: Event): void {
    this.navigate(this.paramsOf(toNumber(event)));
  }

  /** Stays at the same place in the list, although the page number changes. */
  protected showSize(event: Event): void {
    const size = toNumber(event);
    const firstIndex = (this.page() - 1) * this.pageSize();
    this.navigate({
      ...this.paramsOf(Math.floor(firstIndex / size) + 1),
      size: size === DEFAULT_PAGE_SIZE ? null : size,
    });
  }

  protected paramsOf(page: number): Params {
    return { page: page > 1 ? page : null };
  }

  private navigate(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}

function toNumber(event: Event): number {
  return Number((event.target as HTMLSelectElement).value);
}
