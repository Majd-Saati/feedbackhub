import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';

/** Links to the previous and next page. The page number lives in the address. */
@Component({
  selector: 'app-pager',
  imports: [HlmButtonImports, NgIcon, RouterLink],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  template: `
    @if (pageCount() > 1) {
      <nav class="flex items-center justify-between gap-2" aria-label="Pages">
        <span class="flex-1">
          @if (page() > 1) {
            <a
              hlmBtn
              variant="outline"
              routerLink="."
              queryParamsHandling="merge"
              [queryParams]="{ page: page() - 1 }"
              (click)="followed.emit()"
            >
              <ng-icon aria-hidden="true" name="lucideChevronLeft" class="rtl:-scale-x-100" />
              Previous
            </a>
          }
        </span>
        <span class="text-sm">Page {{ page() }} of {{ pageCount() }}</span>
        <span class="flex-1 text-end">
          @if (page() < pageCount()) {
            <a
              hlmBtn
              variant="outline"
              routerLink="."
              queryParamsHandling="merge"
              [queryParams]="{ page: page() + 1 }"
              (click)="followed.emit()"
            >
              Next
              <ng-icon aria-hidden="true" name="lucideChevronRight" class="rtl:-scale-x-100" />
            </a>
          }
        </span>
      </nav>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pager {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  /** Lets the page move the focus, because the used link can disappear. */
  readonly followed = output();

  protected readonly pageCount = computed(() => Math.ceil(this.total() / this.pageSize()));
}
