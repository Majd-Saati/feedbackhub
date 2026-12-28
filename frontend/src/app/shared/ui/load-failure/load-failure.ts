import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRotateCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';

/** Shown in place of content that could not be loaded. */
@Component({
  selector: 'app-load-failure',
  imports: [HlmButtonImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideRotateCw })],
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
      <ng-icon aria-hidden="true" name="lucideRotateCw" />
      {{ (isRetrying() ? 'common.tryingAgain' : 'common.tryAgain') | i18nextEager }}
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
