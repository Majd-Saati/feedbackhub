import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { I18NextEagerPipe } from 'angular-i18next';
import { StartupStore } from '../../../core/startup/startup.store';
import { FormDialog } from '../../../shared/ui/form-dialog/form-dialog';
import { RequestDetailsStore } from '../data-access/request-details.store';
import { RequestDetails, RequestInput } from '../data-access/request.models';
import { RequestForm } from './request-form';

/** Edits the request of the page that opened it. Closes with the result. */
@Component({
  selector: 'app-edit-request-dialog',
  imports: [FormDialog, I18NextEagerPipe, RequestForm],
  template: `
    <app-form-dialog
      #frame
      [heading]="'requests.edit' | i18nextEager"
      [isChanged]="isChanged(form)"
    >
      <app-request-form
        #form
        [submitLabel]="'common.saveChanges' | i18nextEager"
        [request]="request"
        [categories]="startup.loaded().taxonomy.categories"
        [save]="update"
        (saved)="dialog.close($event)"
        (cancelled)="frame.cancel()"
      />
    </app-form-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditRequestDialog {
  private readonly store = inject(RequestDetailsStore);

  protected readonly dialog = inject<BrnDialogRef<RequestDetails>>(BrnDialogRef);
  protected readonly startup = inject(StartupStore);
  protected readonly request = this.store.request();
  protected readonly update = (input: RequestInput) => this.store.update(input);
  protected readonly isChanged = (form: RequestForm) => () => form.hasUnsavedChanges();
}
