import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';

/** Shown in place of content that could not be loaded. */
@Component({
  selector: 'app-load-failure',
  imports: [HlmButtonImports],
  template: `
    <p role="alert">{{ message() }}</p>
    <!-- Not disabled while loading, because that would lose the keyboard focus. -->
    <button
      hlmBtn
      variant="outline"
      type="button"
      [attr.aria-disabled]="isRetrying()"
      (click)="retry()"
    >
      {{ isRetrying() ? 'Trying again…' : 'Try again' }}
    </button>
  `,
  host: { class: 'block space-y-4 py-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadFailure {
  readonly message = input.required<string>();
  readonly isRetrying = input(false, { transform: booleanAttribute });
  readonly retried = output();

  protected retry(): void {
    if (!this.isRetrying()) this.retried.emit();
  }
}
