import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMail, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { firstValueFrom } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';
import { NotificationService } from '../../../core/notifications/notification.service';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { LoadFailure } from '../../../shared/ui/load-failure/load-failure';
import { Pager } from '../../../shared/ui/pager/pager';
import { InvitationForm } from '../components/invitation-form';
import { ListSkeleton } from '../components/list-skeleton';
import { Invitation, InvitationsApi } from '../data-access/invitations.api';
import { injectPagedList } from '../data-access/paged-list';
import { LanguageService } from '../../../core/language/language.service';
import { LocalDatePipe } from '../../../core/language/local-date.pipe';

@Component({
  selector: 'app-invitations-page',
  imports: [
    HlmButtonImports,
    HlmEmptyImports,
    I18NextEagerPipe,
    InvitationForm,
    ListSkeleton,
    LoadFailure,
    LocalDatePipe,
    NgIcon,
    Pager,
  ],
  providers: [provideIcons({ lucideMail, lucideTrash2 })],
  template: `
    <h1 class="text-2xl font-semibold">{{ 'admin.invitations.title' | i18nextEager }}</h1>
    <p class="text-sm text-muted-foreground">
      {{ 'admin.invitations.explanation' | i18nextEager }}
    </p>
    <app-invitation-form [save]="add" (saved)="announceAdded($event)" />
    @if (list.state().error) {
      <app-load-failure
        [message]="'admin.invitations.loadFailed' | i18nextEager"
        [isRetrying]="list.state().isLoading"
        (retried)="list.reload()"
      />
    } @else if (list.state().value; as page) {
      <p #summary class="text-sm text-muted-foreground" role="status" tabindex="-1">
        {{ 'admin.invitations.total' | i18nextEager: { count: page.total } }}
      </p>
      @if (page.items.length) {
        <ul class="divide-y rounded-lg border bg-card">
          @for (invitation of page.items; track invitation.id) {
            <li class="flex items-center gap-3 p-2 ps-4">
              <div class="min-w-0 flex-1">
                <p class="font-medium wrap-anywhere">{{ invitation.email }}</p>
                <p class="text-xs text-muted-foreground">
                  {{
                    'admin.invitations.invitedOn'
                      | i18nextEager: { date: invitation.createdAt | localDate }
                  }}
                  ·
                  {{
                    invitation.acceptedAt
                      ? ('admin.invitations.joinedOn'
                        | i18nextEager: { date: invitation.acceptedAt | localDate })
                      : ('admin.invitations.notJoined' | i18nextEager)
                  }}
                </p>
              </div>
              <button
                hlmBtn
                variant="ghost"
                size="icon"
                type="button"
                [attr.aria-label]="
                  'admin.invitations.deleteFor' | i18nextEager: { email: invitation.email }
                "
                (click)="remove(invitation)"
              >
                <ng-icon aria-hidden="true" name="lucideTrash2" />
              </button>
            </li>
          }
        </ul>
        <app-pager
          [page]="page.page"
          [pageSize]="page.pageSize"
          [total]="page.total"
          (followed)="focusSummary()"
        />
      } @else {
        <hlm-empty>
          <hlm-empty-header>
            <hlm-empty-media variant="icon">
              <ng-icon aria-hidden="true" name="lucideMail" />
            </hlm-empty-media>
            <h2 hlmEmptyTitle>{{ 'admin.invitations.none' | i18nextEager }}</h2>
            <p hlmEmptyDescription>{{ 'admin.invitations.noneHint' | i18nextEager }}</p>
          </hlm-empty-header>
        </hlm-empty>
      }
    } @else {
      <app-list-skeleton [label]="'admin.invitations.loading' | i18nextEager" />
    }
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvitationsPage implements HasUnsavedChanges {
  private readonly api = inject(InvitationsApi);
  private readonly confirm = inject(ConfirmService);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly form = viewChild.required(InvitationForm);
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');
  private readonly isRemoving = signal(false);

  protected readonly list = injectPagedList((page, size) => this.api.list(page, size));
  protected readonly add = (email: string) => firstValueFrom(this.api.create(email));

  hasUnsavedChanges(): boolean {
    return this.form().hasUnsavedChanges();
  }

  protected announceAdded({ email }: Invitation): void {
    this.notifications.success(this.language.t('admin.invitations.added', { email }));
    this.list.reload();
  }

  protected async remove({ id, email, acceptedAt }: Invitation): Promise<void> {
    if (this.isRemoving()) return;
    const isConfirmed = await this.confirm.ask({
      title: this.language.t('admin.invitations.deleteTitle'),
      description: this.language.t(
        acceptedAt ? 'admin.invitations.deleteJoined' : 'admin.invitations.deleteNotJoined',
        { email },
      ),
      confirmLabel: this.language.t('admin.invitations.deleteConfirm'),
    });
    if (!isConfirmed) return;
    this.isRemoving.set(true);
    try {
      await firstValueFrom(this.api.remove(id));
      this.notifications.success(this.language.t('admin.invitations.deleted'));
      this.focusSummary();
    } catch {
      // The interceptor explains the error. Another admin probably deleted it.
    } finally {
      this.isRemoving.set(false);
      this.list.reload();
    }
  }

  protected focusSummary(): void {
    this.summary()?.nativeElement.focus();
  }
}
