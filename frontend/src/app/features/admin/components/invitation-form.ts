import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { submitForm } from '../../../core/errors/submit-form';
import { NotificationService } from '../../../core/notifications/notification.service';
import { TextField } from '../../../shared/forms/text-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { WarnUnsaved } from '../../../shared/forms/warn-unsaved';
import { Invitation } from '../data-access/invitations.api';

@Component({
  selector: 'app-invitation-form',
  imports: [
    HlmButtonImports,
    I18NextEagerPipe,
    NgIcon,
    ReactiveFormsModule,
    TextField,
    ValidSubmit,
    WarnUnsaved,
  ],
  providers: [provideIcons({ lucidePlus })],
  template: `
    <form
      class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start"
      appWarnUnsaved
      [formGroup]="form"
      (appValidSubmit)="submit()"
    >
      <app-text-field
        class="sm:min-w-48 sm:flex-1"
        [label]="'admin.invitations.email' | i18nextEager"
        type="email"
        [control]="form.controls.email"
      />
      <button hlmBtn type="submit" class="sm:mt-5" [attr.aria-disabled]="isSaving()">
        <ng-icon aria-hidden="true" name="lucidePlus" />
        {{ (isSaving() ? 'common.saving' : 'admin.invitations.add') | i18nextEager }}
      </button>
    </form>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvitationForm {
  private readonly notifications = inject(NotificationService);

  readonly save = input.required<(email: string) => Promise<Invitation>>();
  readonly saved = output<Invitation>();

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });
  protected readonly isSaving = signal(false);

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    const invitation = await submitForm(
      this.form,
      () => this.save()(this.form.getRawValue().email),
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (!invitation) return;
    this.form.reset();
    this.saved.emit(invitation);
  }
}
