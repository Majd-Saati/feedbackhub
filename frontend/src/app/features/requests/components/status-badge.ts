import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Status } from '../../../core/startup/startup.models';

/** The admin chooses the color, so it is only a dot. The name is always readable. */
@Component({
  selector: 'app-status-badge',
  template: `
    <span
      class="size-2 shrink-0 rounded-full"
      aria-hidden="true"
      [style.background-color]="status().color"
    ></span>
    <span class="min-w-0 wrap-anywhere">{{ status().name }}</span>
  `,
  host: {
    class:
      'inline-flex items-center gap-1.5 rounded-lg border bg-card px-2 py-0.5 text-xs font-medium',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadge {
  readonly status = input.required<Status>();
}
