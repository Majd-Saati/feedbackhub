import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  input,
  output,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClock, lucidePencil, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { UserAvatar } from '../../../shared/ui/user-avatar/user-avatar';
import { Comment } from '../data-access/request.models';
import { LocalDatePipe } from '../../../core/language/local-date.pipe';

@Component({
  selector: 'app-comment-item',
  imports: [HlmButtonImports, I18NextEagerPipe, LocalDatePipe, NgIcon, UserAvatar],
  providers: [provideIcons({ lucideClock, lucidePencil, lucideTrash2 })],
  template: `
    <app-user-avatar [user]="comment().author" />
    <div class="min-w-0 flex-1 space-y-2">
      <div>
        <p class="text-sm font-medium wrap-anywhere">{{ comment().author.displayName }}</p>
        <p class="text-xs text-muted-foreground">
          <time [attr.datetime]="comment().createdAt">{{
            comment().createdAt | localDate: 'dayAndTime'
          }}</time>
          @if (comment().isEdited) {
            <span> · {{ 'comments.edited' | i18nextEager }}</span>
          }
        </p>
      </div>
      @if (!comment().isApproved) {
        <p
          class="flex items-center gap-2 rounded-lg border border-dashed border-input px-3 py-2 text-xs"
        >
          <ng-icon aria-hidden="true" name="lucideClock" class="shrink-0" />
          {{ 'comments.pending' | i18nextEager }}
        </p>
      }
      <p class="wrap-anywhere whitespace-pre-wrap" dir="auto">{{ comment().body }}</p>
      @if (isOwn() || canDelete()) {
        <div class="flex gap-2">
          @if (isOwn()) {
            <button #edit hlmBtn variant="outline" size="sm" type="button" (click)="edited.emit()">
              <ng-icon aria-hidden="true" name="lucidePencil" />
              {{ 'common.edit' | i18nextEager }}
            </button>
          }
          <button hlmBtn variant="outline" size="sm" type="button" (click)="removed.emit()">
            <ng-icon aria-hidden="true" name="lucideTrash2" />
            {{ 'common.delete' | i18nextEager }}
          </button>
        </div>
      }
    </div>
  `,
  host: { class: 'flex gap-3' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommentItem {
  readonly comment = input.required<Comment>();
  readonly isOwn = input(false, { transform: booleanAttribute });
  /** The author can always delete it. Admins can too. */
  readonly canDelete = input(false, { transform: booleanAttribute });
  readonly edited = output();
  readonly removed = output();

  private readonly editButton = viewChild<unknown, ElementRef<HTMLElement>>('edit', {
    read: ElementRef,
  });

  focusEdit(): void {
    this.editButton()?.nativeElement.focus();
  }
}
