import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePin, lucidePinOff } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { submitForm } from '../../../core/errors/submit-form';
import { NotificationService } from '../../../core/notifications/notification.service';
import { Status } from '../../../core/startup/startup.models';
import { SelectField, SelectOption } from '../../../shared/forms/select-field';
import { ValidSubmit } from '../../../shared/forms/valid-submit';
import { RequestDetails, TriageChanges } from '../data-access/request.models';

/** What only admins can change: the status, and whether the request is pinned. */
@Component({
  selector: 'app-request-triage',
  imports: [HlmButtonImports, NgIcon, ReactiveFormsModule, SelectField, ValidSubmit],
  providers: [provideIcons({ lucidePin, lucidePinOff })],
  template: `
    <h2 id="triage-heading" class="text-lg font-semibold">Manage request</h2>
    <form
      class="flex flex-wrap items-start gap-2"
      [formGroup]="form"
      (appValidSubmit)="saveStatus()"
    >
      <app-select-field
        class="w-full sm:w-64"
        label="Status"
        [options]="options()"
        [control]="form.controls.statusId"
      />
      <!-- A button, because the arrow keys would otherwise save every status they pass. -->
      <button
        hlmBtn
        variant="outline"
        type="submit"
        class="sm:mt-5"
        [attr.aria-disabled]="isSaving()"
      >
        Save status
      </button>
    </form>
    <button
      hlmBtn
      variant="outline"
      type="button"
      [attr.aria-disabled]="isSaving()"
      (click)="togglePin()"
    >
      <ng-icon aria-hidden="true" [name]="request().isPinned ? 'lucidePinOff' : 'lucidePin'" />
      {{ request().isPinned ? 'Unpin request' : 'Pin request' }}
    </button>
  `,
  host: {
    class: 'block space-y-4 border-t pt-4',
    role: 'group',
    'aria-labelledby': 'triage-heading',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestTriage {
  private readonly notifications = inject(NotificationService);

  readonly request = input.required<RequestDetails>();
  readonly statuses = input.required<Status[]>();
  readonly save = input.required<(changes: TriageChanges) => Promise<unknown>>();

  protected readonly form = new FormGroup({ statusId: new FormControl<string | null>(null) });
  protected readonly isSaving = signal(false);
  /** A retired status stays only as the current one, because the API accepts no other. */
  protected readonly options = computed<SelectOption[]>(() =>
    this.statuses()
      .filter(({ id, isActive }) => isActive || id === this.statusId())
      .map(({ id, name, isActive }) => ({
        value: id,
        label: isActive ? name : `${name} (retired)`,
      })),
  );
  private readonly statusId = computed(() => this.request().statusId);

  constructor() {
    effect(() => this.form.reset({ statusId: this.statusId() }));
  }

  protected async saveStatus(): Promise<void> {
    const { statusId } = this.form.getRawValue();
    if (!statusId || statusId === this.statusId()) return;
    if (await this.send({ statusId })) this.notifications.success('The status was changed.');
  }

  protected async togglePin(): Promise<void> {
    const isPinned = !this.request().isPinned;
    if (!(await this.send({ isPinned }))) return;
    this.notifications.success(isPinned ? 'The request is pinned.' : 'The request is unpinned.');
  }

  private async send(changes: TriageChanges): Promise<boolean> {
    if (this.isSaving()) return false;
    this.isSaving.set(true);
    const result = await submitForm(
      this.form,
      async () => {
        await this.save()(changes);
        return true;
      },
      (message) => this.notifications.error(message),
    );
    this.isSaving.set(false);
    return result ?? false;
  }
}
