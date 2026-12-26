import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { LoadFailure } from '../../../shared/ui/load-failure/load-failure';
import { RequestDetailsStore } from '../data-access/request-details.store';

/** What a page shows while it has no request: loading, not found, or failed. */
@Component({
  selector: 'app-request-load-state',
  imports: [HlmSkeletonImports, LoadFailure],
  template: `
    @if (store().isMissing()) {
      <div class="space-y-2">
        <h1 class="text-2xl font-semibold">Request not found</h1>
        <p>This request does not exist, or it was deleted.</p>
      </div>
    } @else if (store().hasFailed()) {
      <app-load-failure
        message="The request could not be loaded. Check your connection and try again."
        [isRetrying]="store().isLoading()"
        (retried)="retried.emit()"
      />
    } @else {
      <div class="space-y-4" role="status">
        <span class="sr-only">Loading the request…</span>
        <hlm-skeleton class="h-7 w-3/4" />
        <hlm-skeleton class="h-5 w-1/2" />
        <hlm-skeleton class="h-24" />
      </div>
    }
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestLoadState {
  readonly store = input.required<RequestDetailsStore>();
  readonly retried = output();
}
