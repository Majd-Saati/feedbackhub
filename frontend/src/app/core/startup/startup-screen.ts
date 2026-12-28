import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { I18NextEagerPipe } from 'angular-i18next';
import { SIGNED_OUT_PATH } from '../auth/session.guards';
import { AuthService } from '../auth/auth.service';
import { StartupStore } from './startup.store';

/** Shown instead of the app until the startup data is loaded. */
@Component({
  selector: 'app-startup-screen',
  imports: [HlmButtonImports, HlmSpinnerImports, I18NextEagerPipe],
  template: `
    <p class="text-lg font-semibold">FeedbackHub</p>
    @if (startup.failure(); as failure) {
      <p role="alert">{{ failure.message }}</p>
      <div class="flex flex-wrap gap-2">
        @if (failure.canRetry) {
          <!-- Not disabled while loading, because that would lose the keyboard focus. -->
          <button
            hlmBtn
            type="button"
            [attr.aria-disabled]="startup.isLoading()"
            (click)="startup.load()"
          >
            {{ (startup.isLoading() ? 'common.tryingAgain' : 'common.tryAgain') | i18nextEager }}
          </button>
        }
        <button hlmBtn variant="outline" type="button" (click)="signOut()">
          {{ 'common.signOut' | i18nextEager }}
        </button>
      </div>
    } @else {
      <p class="flex items-center gap-2" role="status">
        <hlm-spinner role="presentation" aria-hidden="true" />
        {{ 'session.loading' | i18nextEager }}
      </p>
    }
  `,
  host: { class: 'mx-auto block max-w-md space-y-4 px-4 py-12' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StartupScreen {
  private readonly auth = inject(AuthService);
  protected readonly startup = inject(StartupStore);

  protected signOut(): void {
    void this.auth.signOut(SIGNED_OUT_PATH);
  }
}
