import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLogIn } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { AuthService } from '../auth/auth.service';
import { SIGN_IN_FAILED_PATH } from '../auth/session.guards';

/** Shown when Keycloak sent the user back, but sign-in could not be completed. */
@Component({
  selector: 'app-sign-in-failed-page',
  imports: [HlmButtonImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideLogIn })],
  template: `
    <p class="text-lg font-semibold">FeedbackHub</p>
    <h1 class="text-2xl font-semibold">{{ 'session.signInFailed' | i18nextEager }}</h1>
    <p>{{ 'session.pleaseTryAgain' | i18nextEager }}</p>
    <button hlmBtn type="button" (click)="signIn()">
      <ng-icon aria-hidden="true" name="lucideLogIn" class="rtl:-scale-x-100" />
      {{ 'common.signIn' | i18nextEager }}
    </button>
  `,
  host: { class: 'mx-auto block max-w-md space-y-4 px-4 py-12', role: 'main' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInFailedPage {
  private readonly auth = inject(AuthService);
  private readonly location = inject(Location);

  protected signIn(): void {
    const path = this.location.path();
    void this.auth.signIn(path === SIGN_IN_FAILED_PATH ? '/' : path);
  }
}
