import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { I18NextEagerPipe } from 'angular-i18next';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { LoadFailure } from '../../../shared/ui/load-failure/load-failure';
import { CommentsStore } from '../data-access/comments.store';
import { Comment } from '../data-access/request.models';
import { CommentForm } from './comment-form';
import { CommentItem } from './comment-item';
import { LanguageService } from '../../../core/language/language.service';

@Component({
  selector: 'app-comments-section',
  imports: [
    CommentForm,
    CommentItem,
    HlmButtonImports,
    HlmSkeletonImports,
    I18NextEagerPipe,
    LoadFailure,
  ],
  providers: [CommentsStore],
  templateUrl: './comments-section.html',
  host: { class: 'block space-y-4 border-t pt-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommentsSection {
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly language = inject(LanguageService);
  private readonly injector = inject(Injector);
  private readonly startup = inject(StartupStore);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly items = viewChildren(CommentItem);
  private readonly forms = viewChildren(CommentForm);

  readonly requestId = input.required<string>();

  protected readonly store = inject(CommentsStore);
  protected readonly user = computed(() => this.startup.loaded().user);
  protected readonly editingId = signal<string | undefined>(undefined);
  /** The API decides. This only tells the user what to expect. */
  protected readonly approvalHint = computed(() => {
    const { settings, user } = this.startup.loaded();
    return settings.commentsRequireApproval && !user.isAdmin
      ? this.language.t('comments.approvalHint')
      : undefined;
  });
  protected readonly add = (body: string) => this.store.add(body);

  constructor() {
    effect(() => {
      const id = this.requestId();
      untracked(() => {
        this.editingId.set(undefined);
        void this.store.open(id);
      });
    });
  }

  hasUnsavedChanges(): boolean {
    return this.forms().some((form) => form.hasUnsavedChanges());
  }

  protected updateOf(id: string): (body: string) => Promise<Comment> {
    return (body) => this.store.edit(id, body);
  }

  protected announceSaved({ isApproved }: Comment): void {
    this.notifications.success(
      this.language.t(isApproved ? 'comments.saved' : 'comments.savedPending'),
    );
  }

  /** The form disappears, so the focus returns to the button that opened it. */
  protected closeEditor(id: string): void {
    this.editingId.set(undefined);
    afterNextRender(
      () =>
        this.items()
          .find((item) => item.comment().id === id)
          ?.focusEdit(),
      { injector: this.injector },
    );
  }

  protected async remove({ id, author }: Comment): Promise<void> {
    const isOwn = author.id === this.user().id;
    const isConfirmed = await this.confirm.ask({
      title: this.language.t('comments.deleteTitle'),
      description: this.language.t('common.cannotBeUndone'),
      confirmLabel: this.language.t('comments.deleteConfirm'),
    });
    if (!isConfirmed) return;
    try {
      await this.store.remove(id, isOwn);
    } catch {
      // The interceptor explains the error.
      return;
    }
    this.notifications.success(this.language.t(isOwn ? 'comments.ownDeleted' : 'comments.deleted'));
    this.heading().nativeElement.focus();
  }
}
