import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';

/** Reserves the space of a list while it loads for the first time. */
@Component({
  selector: 'app-list-skeleton',
  imports: [HlmSkeletonImports],
  template: `
    <span class="sr-only">{{ label() }}</span>
    @for (placeholder of placeholders; track placeholder) {
      <div class="space-y-3 rounded-lg border bg-card p-4" aria-hidden="true">
        <hlm-skeleton class="h-5 w-1/2" />
        <hlm-skeleton class="h-4 w-1/3" />
      </div>
    }
  `,
  host: { class: 'block space-y-3', role: 'status' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListSkeleton {
  readonly label = input.required<string>();

  protected readonly placeholders = [1, 2, 3];
}
