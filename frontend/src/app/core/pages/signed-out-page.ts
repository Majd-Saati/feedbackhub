import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLogIn } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { AuthService } from '../auth/auth.service';
import { SIGNED_OUT_PATH } from '../auth/session.guards';

/** Shown after signing out, and when sign-in could not be completed. */
@Component({
  selector: 'app-signed-out-page',
  imports: [HlmButtonImports, NgIcon],
  providers: [provideIcons({ lucideLogIn })],
  template: `
    <p class="text-lg font-semibold">FeedbackHub</p>
    @if (hasFailed) {
      <h1 class="text-2xl font-semibold">Sign-in could not be completed</h1>
      <p>Please try again.</p>
    } @else {
      <h1 class="text-2xl font-semibold">You are signed out</h1>
      <p>Sign in to see and submit requests.</p>
    }
    <button hlmBtn type="button" (click)="signIn()">
      <ng-icon aria-hidden="true" name="lucideLogIn" class="rtl:-scale-x-100" />
      Sign in
    </button>
  `,
  host: { class: 'mx-auto block max-w-md space-y-4 px-4 py-12', role: 'main' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignedOutPage {
  private readonly auth = inject(AuthService);
  private readonly location = inject(Location);

  protected readonly hasFailed = this.auth.status() === 'failed';

  protected signIn(): void {
    const path = this.location.path();
    void this.auth.signIn(path === SIGNED_OUT_PATH ? '/' : path);
  }
}
