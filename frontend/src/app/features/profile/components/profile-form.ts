import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { submitForm } from '../../../shared/forms/submit-form';
import { TextField } from '../../../shared/forms/text-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';
import { UserAvatar } from '../../../shared/ui/user-avatar/user-avatar';

// The same limits as the API.
const MAX_NAME_LENGTH = 100;
const MAX_URL_LENGTH = 2048;

@Component({
  selector: 'app-profile-form',
  imports: [HlmButtonImports, ReactiveFormsModule, TextField, UserAvatar, ValidSubmit, WarnUnsaved],
  template: `
    <div class="flex items-center gap-3">
      <app-user-avatar [user]="user()" />
      <div class="min-w-0 wrap-anywhere">
        <p class="font-medium">{{ user().displayName }}</p>
        <p class="text-sm text-muted-foreground">{{ user().email }}</p>
      </div>
    </div>
    <form class="space-y-4" appWarnUnsaved [formGroup]="form" (appValidSubmit)="submit()">
      <app-text-field
        label="Name"
        hint="Shown next to your requests and comments."
        autocomplete="name"
        [control]="form.controls.displayName"
      />
      <app-text-field
        label="Avatar address"
        hint="An image address that starts with https. Leave it empty to show your initials."
        type="url"
        [control]="form.controls.avatarUrl"
      />
      <button hlmBtn type="submit" [attr.aria-disabled]="isSaving()">
        {{ isSaving() ? 'Saving…' : 'Save profile' }}
      </button>
    </form>
  `,
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileForm {
  private readonly startup = inject(StartupStore);
  private readonly notifications = inject(NotificationService);

  protected readonly user = () => this.startup.loaded().user;
  protected readonly isSaving = signal(false);

  readonly form = new FormGroup({
    displayName: new FormControl(this.user().displayName, {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(MAX_NAME_LENGTH)],
    }),
    avatarUrl: new FormControl(this.user().avatarUrl ?? '', {
      nonNullable: true,
      validators: Validators.maxLength(MAX_URL_LENGTH),
    }),
  });

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const { displayName, avatarUrl } = this.form.getRawValue();
    const user = await submitForm(
      this.form,
      () => this.startup.saveProfile({ displayName, avatarUrl: avatarUrl.trim() || null }),
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (!user) return;
    // The API can tidy the text, for example by removing spaces around it.
    this.form.reset({ displayName: user.displayName, avatarUrl: user.avatarUrl ?? '' });
    this.notifications.success('Your profile was saved.');
  }
}
