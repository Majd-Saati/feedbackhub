import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';
import { UserAvatar } from '../../../shared/ui/user-avatar/user-avatar';
import { PendingComment } from '../data-access/moderation.api';
import { LocalDatePipe } from '../../../core/language/local-date.pipe';

@Component({
  selector: 'app-pending-comment-item',
  imports: [HlmButtonImports, I18NextEagerPipe, LocalDatePipe, NgIcon, RouterLink, UserAvatar],
  providers: [provideIcons({ lucideCheck, lucideTrash2 })],
  template: `
    <div class="flex items-center gap-3">
      <app-user-avatar [user]="comment().author" />
      <div class="min-w-0 text-sm">
        <p class="font-medium wrap-anywhere">{{ comment().author.displayName }}</p>
        <p class="text-xs text-muted-foreground wrap-anywhere">
          <time [attr.datetime]="comment().createdAt">{{
            comment().createdAt | localDate: 'dayAndTime'
          }}</time>
          {{ 'admin.pending.on' | i18nextEager }}
          <a
            class="font-medium text-primary underline-offset-4 hover:underline"
            [routerLink]="['/requests', comment().request.id]"
            >{{ comment().request.title }}</a
          >
        </p>
      </div>
    </div>
    <p class="wrap-anywhere whitespace-pre-wrap" dir="auto">{{ comment().body }}</p>
    <div class="flex flex-wrap gap-2">
      <button
        hlmBtn
        size="sm"
        type="button"
        [attr.aria-disabled]="isBusy()"
        (click)="approved.emit()"
      >
        <ng-icon aria-hidden="true" name="lucideCheck" />
        {{ 'admin.pending.approve' | i18nextEager }}
      </button>
      <button
        hlmBtn
        variant="outline"
        size="sm"
        type="button"
        [attr.aria-disabled]="isBusy()"
        (click)="removed.emit()"
      >
        <ng-icon aria-hidden="true" name="lucideTrash2" />
        {{ 'common.delete' | i18nextEager }}
      </button>
    </div>
  `,
  host: { class: 'block space-y-3 rounded-lg border bg-card p-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PendingCommentItem {
  readonly comment = input.required<PendingComment>();
  readonly isBusy = input.required<boolean>();
  readonly approved = output();
  readonly removed = output();
}
