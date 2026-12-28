import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { I18NextEagerPipe } from 'angular-i18next';
import { AuthService } from '../../../core/auth/auth.service';
import { SIGNED_OUT_PATH } from '../../../core/auth/session.guards';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { DeleteAccount } from '../components/delete-account';
import { PreferencesForm } from '../components/preferences-form';
import { ProfileForm } from '../components/profile-form';
import { ColorSettings } from '../components/color-settings';

@Component({
  selector: 'app-profile-page',
  imports: [ColorSettings, DeleteAccount, I18NextEagerPipe, PreferencesForm, ProfileForm],
  template: `
    <h1 class="text-2xl font-semibold">{{ 'layout.profile' | i18nextEager }}</h1>
    <section class="space-y-4" aria-labelledby="personal-heading">
      <h2 id="personal-heading" class="text-lg font-semibold">
        {{ 'profile.about' | i18nextEager }}
      </h2>
      <app-profile-form />
    </section>
    <section class="space-y-4 border-t pt-6" aria-labelledby="preferences-heading">
      <h2 id="preferences-heading" class="text-lg font-semibold">
        {{ 'profile.preferences' | i18nextEager }}
      </h2>
      <app-preferences-form />
    </section>
    <section class="space-y-4 border-t pt-6" aria-labelledby="colors-heading">
      <h2 id="colors-heading" class="text-lg font-semibold">
        {{ 'profile.colors' | i18nextEager }}
      </h2>
      <app-color-settings />
    </section>
    <section class="space-y-4 border-t pt-6" aria-labelledby="delete-heading">
      <h2 id="delete-heading" class="text-lg font-semibold">
        {{ 'profile.deleteAccount' | i18nextEager }}
      </h2>
      <app-delete-account (deleted)="leave()" />
    </section>
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage implements HasUnsavedChanges {
  private readonly auth = inject(AuthService);
  private readonly profile = viewChild.required(ProfileForm);
  private readonly preferences = viewChild.required(PreferencesForm);

  hasUnsavedChanges(): boolean {
    return this.profile().form.dirty || this.preferences().form.dirty;
  }

  /** The account is gone, so there is nothing left to save. */
  protected leave(): void {
    this.profile().form.markAsPristine();
    this.preferences().form.markAsPristine();
    void this.auth.signOut(SIGNED_OUT_PATH);
  }
}
