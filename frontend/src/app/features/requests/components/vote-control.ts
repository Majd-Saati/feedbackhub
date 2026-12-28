import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideThumbsUp } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { I18NextEagerPipe } from 'angular-i18next';

/** An old vote can still be withdrawn while voting is off. The API works the same way. */
@Component({
  selector: 'app-vote-control',
  imports: [HlmButtonImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideThumbsUp })],
  template: `
    @if (isEnabled() || hasVoted()) {
      <button
        hlmBtn
        type="button"
        [variant]="hasVoted() ? 'outline' : 'default'"
        (click)="toggled.emit()"
      >
        <ng-icon aria-hidden="true" name="lucideThumbsUp" />
        {{ (hasVoted() ? 'requests.withdrawVote' : 'requests.vote') | i18nextEager }}
      </button>
    }
    <span class="text-sm" role="status">
      {{
        (hasVoted() ? 'requests.votesWithYours' : 'requests.votes')
          | i18nextEager: { count: count() }
      }}
    </span>
    @if (!isEnabled()) {
      <span class="text-sm text-muted-foreground">{{ 'requests.votingOff' | i18nextEager }}</span>
    }
  `,
  host: { class: 'flex flex-wrap items-center gap-x-3 gap-y-2' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VoteControl {
  readonly count = input.required<number>();
  readonly hasVoted = input.required<boolean>();
  readonly isEnabled = input.required<boolean>();
  readonly toggled = output();
}
