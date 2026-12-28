import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMessageSquare } from '@ng-icons/lucide';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { Observable, firstValueFrom } from 'rxjs';
import { I18NextEagerPipe } from 'angular-i18next';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { LoadFailure } from '../../../shared/ui/load-failure/load-failure';
import { Pager } from '../../../shared/ui/pager/pager';
import { ListSkeleton } from '../components/list-skeleton';
import { PendingCommentItem } from '../components/pending-comment-item';
import { ModerationApi, PendingComment } from '../data-access/moderation.api';
import { injectPagedList } from '../data-access/paged-list';
import { LanguageService } from '../../../core/language/language.service';

@Component({
  selector: 'app-pending-comments-page',
  imports: [
    HlmEmptyImports,
    I18NextEagerPipe,
    ListSkeleton,
    LoadFailure,
    NgIcon,
    Pager,
    PendingCommentItem,
  ],
  providers: [provideIcons({ lucideMessageSquare })],
  template: `
    <h1 class="text-2xl font-semibold">{{ 'admin.pending.title' | i18nextEager }}</h1>
    @if (list.state().error) {
      <app-load-failure
        [message]="'comments.loadFailed' | i18nextEager"
        [isRetrying]="list.state().isLoading"
        (retried)="list.reload()"
      />
    } @else if (list.state().value; as page) {
      <p #summary class="text-sm text-muted-foreground" role="status" tabindex="-1">
        {{ 'admin.pending.total' | i18nextEager: { count: page.total } }}
      </p>
      @if (page.items.length) {
        <ul class="space-y-3">
          @for (comment of page.items; track comment.id) {
            <li>
              <app-pending-comment-item
                [comment]="comment"
                [isBusy]="isBusy()"
                (approved)="approve(comment)"
                (removed)="remove(comment)"
              />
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
              <ng-icon aria-hidden="true" name="lucideMessageSquare" />
            </hlm-empty-media>
            <h2 hlmEmptyTitle>{{ 'admin.pending.none' | i18nextEager }}</h2>
            <p hlmEmptyDescription>
              {{
                (needsApproval() ? 'admin.pending.noneHint' : 'admin.pending.publishedHint')
                  | i18nextEager
              }}
            </p>
          </hlm-empty-header>
        </hlm-empty>
      }
    } @else {
      <app-list-skeleton [label]="'comments.loading' | i18nextEager" />
    }
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PendingCommentsPage {
  private readonly api = inject(ModerationApi);
  private readonly confirm = inject(ConfirmService);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly startup = inject(StartupStore);
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');
  private readonly isSending = signal(false);

  protected readonly list = injectPagedList((page, size) => this.api.listPending(page, size));
  protected readonly isBusy = computed(() => this.isSending() || this.list.state().isLoading);
  protected readonly needsApproval = computed(
    () => this.startup.loaded().settings.commentsRequireApproval,
  );

  protected async approve(comment: PendingComment): Promise<void> {
    await this.handle(this.api.approve(comment), this.language.t('admin.pending.approved'));
  }

  protected async remove({ id }: PendingComment): Promise<void> {
    if (this.isBusy()) return;
    const isConfirmed = await this.confirm.ask({
      title: this.language.t('comments.deleteTitle'),
      description: this.language.t('common.cannotBeUndone'),
      confirmLabel: this.language.t('comments.deleteConfirm'),
    });
    if (isConfirmed) await this.handle(this.api.remove(id), this.language.t('comments.deleted'));
  }

  protected focusSummary(): void {
    this.summary()?.nativeElement.focus();
  }

  private async handle(action: Observable<void>, message: string): Promise<void> {
    if (this.isBusy()) return;
    this.isSending.set(true);
    try {
      await firstValueFrom(action);
      this.notifications.success(message);
      // The used button is about to disappear.
      this.focusSummary();
    } catch {
      // The interceptor explains the error. The comment was probably changed or deleted.
    } finally {
      this.isSending.set(false);
      this.list.reload();
    }
  }
}
