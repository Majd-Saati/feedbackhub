import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { UserAvatar } from '../../../shared/ui/user-avatar/user-avatar';
import { PendingComment } from '../data-access/moderation.api';

@Component({
  selector: 'app-pending-comment-item',
  imports: [DatePipe, HlmButtonImports, NgIcon, RouterLink, UserAvatar],
  providers: [provideIcons({ lucideCheck, lucideTrash2 })],
  template: `
    <div class="flex items-center gap-3">
      <app-user-avatar [user]="comment().author" />
      <div class="min-w-0 text-sm">
        <p class="font-medium wrap-anywhere">{{ comment().author.displayName }}</p>
        <p class="text-xs text-muted-foreground wrap-anywhere">
          <time [attr.datetime]="comment().createdAt">{{
            comment().createdAt | date: 'MMM d, y, h:mm a'
          }}</time>
          on
          <a
            class="font-medium text-primary underline-offset-4 hover:underline"
            [routerLink]="['/requests', comment().request.id]"
            >{{ comment().request.title }}</a
          >
        </p>
      </div>
    </div>
    <p class="wrap-anywhere whitespace-pre-wrap">{{ comment().body }}</p>
    <div class="flex flex-wrap gap-2">
      <button
        hlmBtn
        size="sm"
        type="button"
        [attr.aria-disabled]="isBusy()"
        (click)="approved.emit()"
      >
        <ng-icon aria-hidden="true" name="lucideCheck" />
        Approve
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
        Delete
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
