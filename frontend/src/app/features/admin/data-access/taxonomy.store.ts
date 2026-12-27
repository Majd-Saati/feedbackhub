import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { readApiError } from '../../../core/errors/api-error';
import { StartupStore } from '../../../core/startup/startup.store';
import {
  TaxonomyApi,
  TaxonomyChanges,
  TaxonomyInput,
  TaxonomyItem,
  TaxonomyKind,
} from './taxonomy.api';

/**
 * Changes the lists that the whole app uses, so filters and forms are up to date at once.
 * Every change rejects on failure.
 */
@Injectable({ providedIn: 'root' })
export class TaxonomyStore {
  private readonly api = inject(TaxonomyApi);
  private readonly startup = inject(StartupStore);
  private readonly saving = signal(false);

  readonly isSaving = this.saving.asReadonly();

  itemsOf(kind: TaxonomyKind): TaxonomyItem[] {
    return this.startup.loaded().taxonomy[kind];
  }

  async create(kind: TaxonomyKind, input: TaxonomyInput): Promise<TaxonomyItem> {
    const created = await this.send(this.api.create(kind, input));
    this.change(kind, (items) => [...items, created]);
    return created;
  }

  async update(kind: TaxonomyKind, id: string, changes: TaxonomyChanges): Promise<TaxonomyItem> {
    const updated = await this.send(this.api.update(kind, id, changes));
    this.change(kind, (items) => items.map((item) => (item.id === id ? updated : item)));
    return updated;
  }

  async remove(kind: TaxonomyKind, id: string): Promise<void> {
    await this.send(this.api.remove(kind, id));
    this.change(kind, (items) => items.filter((item) => item.id !== id));
  }

  /** Moves an item by one place: -1 is up, 1 is down. */
  async move(kind: TaxonomyKind, id: string, step: -1 | 1): Promise<void> {
    const ids = this.itemsOf(kind).map((item) => item.id);
    const from = ids.indexOf(id);
    ids.splice(from, 1);
    ids.splice(from + step, 0, id);
    const ordered = await this.send(this.api.reorder(kind, ids));
    this.change(kind, () => ordered);
  }

  async makeDefault(id: string): Promise<void> {
    const status = await this.send(this.api.makeDefault(id));
    this.change('statuses', (items) =>
      items.map((item) => (item.id === id ? status : { ...item, isDefault: false })),
    );
  }

  private async send<T>(request: Observable<T>): Promise<T> {
    this.saving.set(true);
    try {
      return await firstValueFrom(request);
    } catch (error) {
      // Another admin changed the list, so this one is out of date.
      const { status, code } = readApiError(error) ?? {};
      if (status === 404 || code === 'LIST_OUTDATED') void this.startup.load();
      throw error;
    } finally {
      this.saving.set(false);
    }
  }

  private change(kind: TaxonomyKind, change: (items: TaxonomyItem[]) => TaxonomyItem[]): void {
    this.startup.changeTaxonomy({ [kind]: change(this.itemsOf(kind)) });
  }
}
