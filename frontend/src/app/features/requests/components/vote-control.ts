import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideThumbsUp } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';

/** An old vote can still be withdrawn while voting is off. The API works the same way. */
@Component({
  selector: 'app-vote-control',
  imports: [HlmButtonImports, NgIcon],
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
        {{ hasVoted() ? 'Withdraw vote' : 'Vote' }}
      </button>
    }
    <span class="text-sm" role="status">
      {{ countText() }}{{ hasVoted() ? ', including yours' : '' }}
    </span>
    @if (!isEnabled()) {
      <span class="text-sm text-muted-foreground">Voting is switched off at the moment.</span>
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

  protected readonly countText = computed(() => {
    const count = this.count();
    return count === 1 ? '1 vote' : `${count} votes`;
  });
}
