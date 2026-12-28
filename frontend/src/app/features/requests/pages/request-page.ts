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
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucidePencil, lucidePin, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { toPageTitle } from '../../../core/layout/app-title.strategy';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { UserAvatar } from '../../../shared/ui/user-avatar/user-avatar';
import { FormDialogs } from '../../../shared/ui/form-dialog/form-dialogs';
import { CommentsSection } from '../components/comments-section';
import { EditRequestDialog } from '../components/edit-request-dialog';
import { RequestLoadState } from '../components/request-load-state';
import { StatusBadge } from '../components/status-badge';
import { TriageDialog } from '../components/triage-dialog';
import { VoteControl } from '../components/vote-control';
import { RequestDetailsStore } from '../data-access/request-details.store';
import { toListParams } from '../data-access/request-list-query';
import { RequestListStore } from '../data-access/request-list.store';
import { RequestDetails } from '../data-access/request.models';
import { LanguageService } from '../../../core/language/language.service';
import { LocalDatePipe } from '../../../core/language/local-date.pipe';

@Component({
  selector: 'app-request-page',
  imports: [
    CommentsSection,
    HlmButtonImports,
    I18NextEagerPipe,
    LocalDatePipe,
    NgIcon,
    RequestLoadState,
    RouterLink,
    StatusBadge,
    UserAvatar,
    VoteControl,
  ],
  providers: [
    FormDialogs,
    RequestDetailsStore,
    provideIcons({ lucideArrowLeft, lucidePencil, lucidePin, lucideTrash2 }),
  ],
  templateUrl: './request-page.html',
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestPage implements HasUnsavedChanges {
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly dialogs = inject(FormDialogs);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);

  private readonly comments = viewChild(CommentsSection);
  private isDeleted = false;

  /** From the address. */
  readonly id = input.required<string>();

  protected readonly store = inject(RequestDetailsStore);
  protected readonly startup = inject(StartupStore);
  protected readonly isVotingEnabled = computed(
    () => this.startup.loaded().settings.features.voting,
  );
  protected readonly user = computed(() => this.startup.loaded().user);
  protected readonly isOwn = computed(() => this.store.request()?.author.id === this.user().id);
  /** Back to the same place in the list that was open last. */
  protected readonly list = toListLink(inject(RequestListStore).last());

  constructor() {
    const title = inject(Title);
    effect(() => {
      const id = this.id();
      // Only a new ID loads again, not a change to the request, such as a vote.
      untracked(() => this.store.load(id));
    });
    effect(() => {
      const request = this.store.request();
      if (request) title.setTitle(toPageTitle(request.title));
    });
  }

  hasUnsavedChanges(): boolean {
    if (this.isDeleted) return false;
    return this.dialogs.hasUnsavedChanges() || (this.comments()?.hasUnsavedChanges() ?? false);
  }

  protected async edit(): Promise<void> {
    const request = await this.dialogs.open<RequestDetails>(EditRequestDialog);
    if (request) this.notifications.success(this.language.t('common.changesSaved'));
  }

  protected async triage(): Promise<void> {
    const isChanged = await this.dialogs.open<boolean>(TriageDialog);
    if (isChanged) this.notifications.success(this.language.t('requests.updated'));
  }

  protected async remove(): Promise<void> {
    const isOwn = this.isOwn();
    const isConfirmed = await this.confirm.ask({
      title: this.language.t('requests.deleteTitle'),
      description: this.language.t('requests.deleteWarning'),
      confirmLabel: this.language.t('requests.deleteConfirm'),
    });
    if (!isConfirmed || !(await this.store.remove(isOwn))) return;
    this.isDeleted = true;
    this.notifications.success(this.language.t(isOwn ? 'requests.ownDeleted' : 'requests.deleted'));
    void this.router.navigate([this.list.path], {
      queryParams: this.list.params,
      replaceUrl: true,
    });
  }
}

function toListLink(last: ReturnType<RequestListStore['last']>) {
  const params = last && toListParams(last.query);
  return last?.scope === 'own'
    ? { path: '/my-requests', params, label: 'requests.backToOwn' }
    : { path: '/requests', params, label: 'requests.back' };
}
