import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { RequestForm } from '../components/request-form';
import { RequestDetails, RequestInput } from '../data-access/request.models';
import { RequestsApi } from '../data-access/requests.api';

@Component({
  selector: 'app-new-request-page',
  imports: [RequestForm],
  template: `
    <h1 class="text-2xl font-semibold">New request</h1>
    <app-request-form
      submitLabel="Send request"
      cancelLink="/requests"
      [categories]="startup.loaded().taxonomy.categories"
      [save]="create"
      (saved)="open($event)"
    />
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewRequestPage implements HasUnsavedChanges {
  private readonly api = inject(RequestsApi);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly form = viewChild(RequestForm);

  protected readonly startup = inject(StartupStore);
  protected readonly create = (input: RequestInput) => firstValueFrom(this.api.create(input));

  hasUnsavedChanges(): boolean {
    return this.form()?.hasUnsavedChanges() ?? false;
  }

  protected open({ id }: RequestDetails): void {
    this.notifications.success('Your request was sent.');
    // Replaces the form, so Back does not return to it.
    void this.router.navigate(['/requests', id], { replaceUrl: true });
  }
}
