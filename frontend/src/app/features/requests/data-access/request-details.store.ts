import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, firstValueFrom } from 'rxjs';
import { readApiError } from '../../../core/errors/api-error';
import { Loadable, toLoadable } from '../../../core/http/loadable';
import { RequestListStore } from './request-list.store';
import { RequestDetails } from './request.models';
import { RequestsApi } from './requests.api';

/** One open request. Provided by the page, so it ends together with it. */
@Injectable()
export class RequestDetailsStore {
  private readonly api = inject(RequestsApi);
  private readonly list = inject(RequestListStore);
  private readonly loads = new Subject<string>();
  private readonly state = signal<Loadable<RequestDetails>>({ isLoading: true });
  private readonly voting = signal(false);

  private removing = false;

  readonly request = computed(() => this.state().value);
  readonly isLoading = computed(() => this.state().isLoading);
  readonly hasFailed = computed(() => Boolean(this.state().error) && !this.isMissing());
  /** The API answers 400 for an ID that cannot exist. */
  readonly isMissing = computed(() =>
    [400, 404].includes(readApiError(this.state().error)?.status ?? 0),
  );

  constructor() {
    this.loads
      .pipe(
        toLoadable((id) => this.api.get(id)),
        takeUntilDestroyed(),
      )
      .subscribe((state) => this.state.set(state));
  }

  load(id: string): void {
    // Another request must not show the old one while it loads.
    if (this.request()?.id !== id) this.state.update(({ error }) => ({ error, isLoading: true }));
    this.loads.next(id);
  }

  /** Shows the vote at once, and undoes it if the API refuses. */
  async toggleVote(): Promise<void> {
    const request = this.request();
    if (!request || this.voting()) return;
    const { id, hasVoted, voteCount } = request;
    this.voting.set(true);
    this.patch(id, { hasVoted: !hasVoted, voteCount: voteCount + (hasVoted ? -1 : 1) });
    try {
      const result = await firstValueFrom(hasVoted ? this.api.withdrawVote(id) : this.api.vote(id));
      this.patch(id, result);
    } catch {
      // The interceptor explains the error.
      this.patch(id, { hasVoted, voteCount });
    } finally {
      this.voting.set(false);
    }
  }

  /** True once the request is gone. */
  async remove(): Promise<boolean> {
    const id = this.request()?.id;
    if (!id || this.removing) return false;
    this.removing = true;
    try {
      await firstValueFrom(this.api.remove(id));
      this.list.forgetResults();
      return true;
    } catch {
      // The interceptor explains the error.
      return false;
    } finally {
      this.removing = false;
    }
  }

  private patch(id: string, changes: Partial<RequestDetails>): void {
    this.state.update((state) =>
      state.value?.id === id ? { ...state, value: { ...state.value, ...changes } } : state,
    );
  }
}
