import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { firstValueFrom } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';
import { StartupStore } from '../../../core/startup/startup.store';
import { FormDialog } from '../../../shared/ui/form-dialog/form-dialog';
import { RequestDetails, RequestInput } from '../data-access/request.models';
import { RequestsApi } from '../data-access/requests.api';
import { RequestForm } from './request-form';

/** Closes with the new request. */
@Component({
  selector: 'app-new-request-dialog',
  imports: [FormDialog, I18NextEagerPipe, RequestForm],
  template: `
    <app-form-dialog #frame [heading]="'requests.new' | i18nextEager" [isChanged]="isChanged(form)">
      <app-request-form
        #form
        [submitLabel]="'requests.send' | i18nextEager"
        [categories]="startup.loaded().taxonomy.categories"
        [save]="create"
        (saved)="dialog.close($event)"
        (cancelled)="frame.cancel()"
      />
    </app-form-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewRequestDialog {
  private readonly api = inject(RequestsApi);

  protected readonly dialog = inject<BrnDialogRef<RequestDetails>>(BrnDialogRef);
  protected readonly startup = inject(StartupStore);
  protected readonly create = (input: RequestInput) => firstValueFrom(this.api.create(input));
  protected readonly isChanged = (form: RequestForm) => () => form.hasUnsavedChanges();
}
