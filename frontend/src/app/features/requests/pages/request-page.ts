import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePin } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { toPageTitle } from '../../../core/layout/app-title.strategy';
import { StartupStore } from '../../../core/startup/startup.store';
import { LoadFailure } from '../../../shared/ui/load-failure/load-failure';
import { UserAvatar } from '../../../shared/ui/user-avatar/user-avatar';
import { StatusBadge } from '../components/status-badge';
import { VoteControl } from '../components/vote-control';
import { RequestDetailsStore } from '../data-access/request-details.store';
import { toListParams } from '../data-access/request-list-query';
import { RequestListStore } from '../data-access/request-list.store';

@Component({
  selector: 'app-request-page',
  imports: [
    DatePipe,
    HlmButtonImports,
    HlmSkeletonImports,
    LoadFailure,
    NgIcon,
    RouterLink,
    StatusBadge,
    UserAvatar,
    VoteControl,
  ],
  providers: [RequestDetailsStore, provideIcons({ lucidePin })],
  templateUrl: './request-page.html',
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestPage {
  /** From the address. */
  readonly id = input.required<string>();

  protected readonly store = inject(RequestDetailsStore);
  protected readonly startup = inject(StartupStore);
  protected readonly isVotingEnabled = computed(
    () => this.startup.loaded().settings.features.voting,
  );
  /** Back to the same place in the list. */
  protected readonly listParams = toOptionalParams(inject(RequestListStore).lastQuery());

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
}

function toOptionalParams(query: ReturnType<RequestListStore['lastQuery']>) {
  return query && toListParams(query);
}
