import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { submitForm } from '../../../core/errors/submit-form';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { CheckboxField } from '../../../shared/forms/checkbox-field';
import { SelectField, SelectOption } from '../../../shared/forms/select-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { FormDialog } from '../../../shared/ui/form-dialog/form-dialog';
import { RequestDetailsStore } from '../data-access/request-details.store';
import { TriageChanges } from '../data-access/request.models';

/** What only admins can change: the status, and the pin. Closes with true after a change. */
@Component({
  selector: 'app-triage-dialog',
  imports: [
    CheckboxField,
    FormDialog,
    HlmButtonImports,
    HlmDialogImports,
    ReactiveFormsModule,
    SelectField,
    ValidSubmit,
  ],
  template: `
    <app-form-dialog #frame heading="Status and pin" [isChanged]="isChanged">
      <form class="space-y-4" [formGroup]="form" (appValidSubmit)="submit()">
        <app-select-field label="Status" [options]="options" [control]="form.controls.statusId" />
        <app-checkbox-field
          label="Pinned"
          hint="Pinned requests are listed first."
          [control]="form.controls.isPinned"
        />
        <hlm-dialog-footer>
          <button hlmBtn variant="outline" type="button" (click)="frame.cancel()">Cancel</button>
          <button hlmBtn type="submit" [attr.aria-disabled]="isSaving()">
            {{ isSaving() ? 'Saving…' : 'Save changes' }}
          </button>
        </hlm-dialog-footer>
      </form>
    </app-form-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TriageDialog {
  private readonly dialog = inject<BrnDialogRef<boolean>>(BrnDialogRef);
  private readonly notifications = inject(NotificationService);
  private readonly store = inject(RequestDetailsStore);
  private readonly request = this.store.request();

  protected readonly form = new FormGroup({
    statusId: new FormControl<string | null>(this.request?.statusId ?? null),
    isPinned: new FormControl(this.request?.isPinned ?? false, { nonNullable: true }),
  });
  protected readonly isSaving = signal(false);
  protected readonly isChanged = () => Object.keys(this.changes()).length > 0;
  /** A retired status stays only as the current one, because the API accepts no other. */
  protected readonly options: SelectOption[] = inject(StartupStore)
    .loaded()
    .taxonomy.statuses.filter(({ id, isActive }) => isActive || id === this.request?.statusId)
    .map(({ id, name, isActive }) => ({ value: id, label: isActive ? name : `${name} (retired)` }));

  protected async submit(): Promise<void> {
    if (this.isSaving()) return;
    const changes = this.changes();
    if (!Object.keys(changes).length) return this.dialog.close();
    this.isSaving.set(true);
    const isSaved = await submitForm(
      this.form,
      async () => {
        await this.store.triage(changes);
        return true;
      },
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    if (isSaved) this.dialog.close(true);
  }

  /** Only what differs, because a new status marks the request as updated. */
  private changes(): TriageChanges {
    const { statusId, isPinned } = this.form.getRawValue();
    return {
      ...(statusId && statusId !== this.request?.statusId && { statusId }),
      ...(isPinned !== this.request?.isPinned && { isPinned }),
    };
  }
}
