import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subject, firstValueFrom, startWith } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';
import { Loadable, toLoadable } from '../../../core/http/loadable';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { LoadFailure } from '../../../shared/ui/load-failure/load-failure';
import { ListSkeleton } from '../components/list-skeleton';
import { SettingsForm } from '../components/settings-form';
import { Settings, SettingsApi } from '../data-access/settings.api';
import { LanguageService } from '../../../core/language/language.service';

@Component({
  selector: 'app-settings-page',
  imports: [I18NextEagerPipe, ListSkeleton, LoadFailure, SettingsForm],
  template: `
    <h1 class="text-2xl font-semibold">{{ 'admin.settings.title' | i18nextEager }}</h1>
    @if (state().error) {
      <app-load-failure
        [message]="'admin.settings.loadFailed' | i18nextEager"
        [isRetrying]="state().isLoading"
        (retried)="retries.next()"
      />
    } @else if (state().value; as settings) {
      <app-settings-form [settings]="settings" [save]="save" (saved)="refresh()" />
    } @else {
      <app-list-skeleton [label]="'admin.settings.loading' | i18nextEager" />
    }
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage implements HasUnsavedChanges {
  private readonly api = inject(SettingsApi);
  private readonly startup = inject(StartupStore);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly form = viewChild(SettingsForm);

  protected readonly retries = new Subject<void>();
  protected readonly state = toSignal<Loadable<Settings>, Loadable<Settings>>(
    this.retries.pipe(
      startWith(undefined),
      toLoadable(() => this.api.get()),
    ),
    { initialValue: { isLoading: true } },
  );
  protected readonly save = (changes: Partial<Settings>) =>
    firstValueFrom(this.api.update(changes));

  hasUnsavedChanges(): boolean {
    return this.form()?.hasUnsavedChanges() ?? false;
  }

  /** The settings also change what this admin sees, such as voting and the default theme. */
  protected refresh(): void {
    this.notifications.success(this.language.t('admin.settings.saved'));
    void this.startup.load();
  }
}
