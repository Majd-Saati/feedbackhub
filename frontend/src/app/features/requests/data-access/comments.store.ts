import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Page } from '../../../core/http/page';
import { CommentsApi } from './comments.api';
import { Comment } from './request.models';

interface CommentsState {
  items: Comment[];
  total: number;
  /** New comments shown before the pages in between are loaded. */
  aheadIds: ReadonlySet<string>;
}

/** The comments of one request. Provided by the component that shows them. */
@Injectable()
export class CommentsStore {
  private readonly api = inject(CommentsApi);
  private readonly state = signal<CommentsState | undefined>(undefined);
  private readonly loading = signal(false);
  private readonly failed = signal(false);
  private requestId = '';
  private pageSize = 0;

  readonly comments = computed(() => this.state()?.items);
  readonly total = computed(() => this.state()?.total ?? 0);
  readonly hasMore = computed(() => this.total() > (this.state()?.items.length ?? 0));
  readonly isLoading = this.loading.asReadonly();
  /** The first page could not be loaded. */
  readonly hasFailed = this.failed.asReadonly();

  async open(requestId: string): Promise<void> {
    this.requestId = requestId;
    this.state.set(undefined);
    this.failed.set(false);
    this.loading.set(false);
    await this.loadMore();
  }

  async loadMore(): Promise<void> {
    if (this.loading()) return;
    const requestId = this.requestId;
    this.loading.set(true);
    try {
      const page = await firstValueFrom(this.api.list(requestId, this.nextPage()));
      if (requestId !== this.requestId) return;
      this.merge(page);
      this.failed.set(false);
    } catch {
      if (requestId === this.requestId) this.failed.set(!this.state());
    } finally {
      if (requestId === this.requestId) this.loading.set(false);
    }
  }

  async add(body: string): Promise<Comment> {
    const comment = await firstValueFrom(this.api.create(this.requestId, body));
    this.update(({ items, total, aheadIds }) => ({
      items: [...items, comment],
      total: total + 1,
      aheadIds: this.hasMore() ? new Set([...aheadIds, comment.id]) : aheadIds,
    }));
    return comment;
  }

  async edit(id: string, body: string): Promise<Comment> {
    const comment = await firstValueFrom(this.api.update(id, body));
    this.update((state) => ({
      ...state,
      items: state.items.map((item) => (item.id === id ? comment : item)),
    }));
    return comment;
  }

  /** Only admins can remove the comments of others. */
  async remove(id: string, isOwn: boolean): Promise<void> {
    await firstValueFrom(isOwn ? this.api.remove(id) : this.api.removeAny(id));
    this.update((state) => ({
      ...state,
      items: state.items.filter((item) => item.id !== id),
      total: state.total - 1,
    }));
  }

  /** Deleting moves the later comments forward, so a page can be needed twice. */
  private nextPage(): number {
    const state = this.state();
    if (!state) return 1;
    const inOrder = state.items.filter(({ id }) => !state.aheadIds.has(id)).length;
    return Math.floor(inOrder / this.pageSize) + 1;
  }

  private merge({ items, total, pageSize }: Page<Comment>): void {
    this.pageSize = pageSize;
    const { items: known, aheadIds } = this.state() ?? { items: [], aheadIds: new Set<string>() };
    const newIds = new Set(items.map(({ id }) => id));
    this.state.set({
      items: [...known.filter(({ id }) => !newIds.has(id)), ...items].sort(byAge),
      total,
      aheadIds: new Set([...aheadIds].filter((id) => !newIds.has(id))),
    });
  }

  private update(change: (state: CommentsState) => CommentsState): void {
    this.state.update((state) => state && change(state));
  }
}

/** The same order as the API. */
function byAge(a: Comment, b: Comment): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return a.id < b.id ? -1 : 1;
}
