import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { RequestForm } from '../components/request-form';
import { RequestLoadState } from '../components/request-load-state';
import { RequestDetailsStore } from '../data-access/request-details.store';
import { RequestInput } from '../data-access/request.models';
import { RequestsApi } from '../data-access/requests.api';

@Component({
  selector: 'app-edit-request-page',
  imports: [HlmButtonImports, RequestForm, RequestLoadState, RouterLink],
  providers: [RequestDetailsStore],
  template: `
    @if (store.request(); as request) {
      <h1 class="text-2xl font-semibold">Edit request</h1>
      @if (isOwn()) {
        <app-request-form
          submitLabel="Save changes"
          [cancelLink]="['/requests', request.id]"
          [request]="request"
          [categories]="startup.loaded().taxonomy.categories"
          [save]="update"
          (saved)="close()"
        />
      } @else {
        <p>You can change only your own requests.</p>
        <a hlmBtn [routerLink]="['/requests', request.id]">Read the request</a>
      }
    } @else {
      <app-request-load-state [store]="store" (retried)="store.load(id())" />
    }
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditRequestPage implements HasUnsavedChanges {
  private readonly api = inject(RequestsApi);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly form = viewChild(RequestForm);

  /** From the address. */
  readonly id = input.required<string>();

  protected readonly store = inject(RequestDetailsStore);
  protected readonly startup = inject(StartupStore);
  protected readonly isOwn = computed(
    () => this.store.request()?.author.id === this.startup.loaded().user.id,
  );
  protected readonly update = (input: RequestInput) =>
    firstValueFrom(this.api.update(this.id(), input));

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.load(id));
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form()?.hasUnsavedChanges() ?? false;
  }

  protected close(): void {
    this.notifications.success('Your changes were saved.');
    void this.router.navigate(['/requests', this.id()], { replaceUrl: true });
  }
}
