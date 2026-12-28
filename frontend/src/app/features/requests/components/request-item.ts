import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMessageSquare, lucidePin, lucideThumbsUp } from '@ng-icons/lucide';
import { I18NextEagerPipe } from 'angular-i18next';
import { Status } from '../../../core/startup/startup.models';
import { RequestSummary } from '../data-access/request.models';
import { StatusBadge } from './status-badge';
import { LocalDatePipe } from '../../../core/language/local-date.pipe';

/** One request in the list. The title's link covers the whole item. */
@Component({
  selector: 'app-request-item',
  imports: [I18NextEagerPipe, LocalDatePipe, NgIcon, RouterLink, StatusBadge],
  providers: [provideIcons({ lucideMessageSquare, lucidePin, lucideThumbsUp })],
  template: `
    <h2 class="line-clamp-2 font-medium wrap-anywhere">
      <a
        class="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
        [routerLink]="['/requests', request().id]"
        ><bdi>{{ request().title }}</bdi></a
      >
    </h2>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      @if (request().isPinned) {
        <span class="flex items-center gap-1 font-medium text-primary">
          <ng-icon aria-hidden="true" name="lucidePin" />
          {{ 'requests.pinned' | i18nextEager }}
        </span>
      }
      @if (status(); as status) {
        <app-status-badge class="text-foreground" [status]="status" />
      }
      <span class="min-w-0 wrap-anywhere">{{ categoryName() }}</span>
      <span class="flex items-center gap-1">
        <ng-icon aria-hidden="true" name="lucideThumbsUp" />
        {{ 'requests.votes' | i18nextEager: { count: request().voteCount } }}
      </span>
      <span class="flex items-center gap-1">
        <ng-icon aria-hidden="true" name="lucideMessageSquare" />
        {{ 'requests.comments' | i18nextEager: { count: request().commentCount } }}
      </span>
      @if (showAuthor()) {
        <span class="min-w-0 wrap-anywhere">{{ request().author.displayName }}</span>
      }
      <time [attr.datetime]="request().createdAt">{{ request().createdAt | localDate }}</time>
    </div>
  `,
  host: {
    class:
      'relative block space-y-2 rounded-lg border bg-card p-4 transition-colors hover:border-input',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestItem {
  readonly request = input.required<RequestSummary>();
  /** Missing when an admin added it after this page was opened. */
  readonly status = input<Status>();
  readonly categoryName = input<string>();
  readonly showAuthor = input(true);
}
