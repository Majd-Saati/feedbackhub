import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NotificationService } from '../../../core/notifications/notification.service';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { TaxonomyForm } from '../components/taxonomy-form';
import { RowAction, TaxonomyRow } from '../components/taxonomy-row';
import { TaxonomyInput, TaxonomyItem, TaxonomyKind } from '../data-access/taxonomy.api';
import { TaxonomyStore } from '../data-access/taxonomy.store';

const texts: Record<TaxonomyKind, { title: string; noun: string; explanation: string }> = {
  categories: {
    title: 'Categories',
    noun: 'category',
    explanation:
      'Retired categories stay on old requests, but nobody can choose them for new ones. At least one must stay active.',
  },
  statuses: {
    title: 'Statuses',
    noun: 'status',
    explanation:
      'New requests get the default status, so it cannot be retired or deleted. Retired statuses stay on old requests, but cannot be chosen again.',
  },
};

/** Manages the categories or the statuses. The route says which. */
@Component({
  selector: 'app-taxonomy-page',
  imports: [TaxonomyForm, TaxonomyRow],
  template: `
    <h1 #heading class="text-2xl font-semibold" tabindex="-1">{{ text().title }}</h1>
    <p class="text-sm text-muted-foreground">{{ text().explanation }}</p>
    <p class="sr-only" role="status">{{ announcement() }}</p>
    <ol class="space-y-2">
      @for (item of items(); track item.id; let isFirst = $first, isLast = $last) {
        <li>
          @if (editingId() === item.id) {
            <app-taxonomy-form
              isEditing
              class="rounded-lg border bg-card p-4"
              nameLabel="Name"
              submitLabel="Save"
              [hasColor]="hasColor()"
              [item]="item"
              [save]="updateOf(item.id)"
              (saved)="closeEditor(item.id); announceSaved()"
              (cancelled)="closeEditor(item.id)"
            />
          } @else {
            <app-taxonomy-row
              [item]="item"
              [isFirst]="isFirst"
              [isLast]="isLast"
              [hasDefault]="hasColor()"
              (moved)="move(item, $event)"
              (chosen)="act(item, $event)"
            />
          }
        </li>
      }
    </ol>
    <section class="space-y-4 border-t pt-6" aria-labelledby="add-heading">
      <h2 id="add-heading" class="text-lg font-semibold">New {{ text().noun }}</h2>
      <app-taxonomy-form
        nameLabel="Name"
        [submitLabel]="'Add ' + text().noun"
        [hasColor]="hasColor()"
        [save]="add"
        (saved)="notifications.success($event.name + ' was added.')"
      />
    </section>
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaxonomyPage implements HasUnsavedChanges {
  private readonly store = inject(TaxonomyStore);
  private readonly confirm = inject(ConfirmService);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly forms = viewChildren(TaxonomyForm);
  private readonly rows = viewChildren(TaxonomyRow);

  /** From the route. */
  readonly kind = input.required<TaxonomyKind>();

  protected readonly notifications = inject(NotificationService);
  protected readonly items = computed(() => this.store.itemsOf(this.kind()));
  protected readonly text = computed(() => texts[this.kind()]);
  protected readonly hasColor = computed(() => this.kind() === 'statuses');
  protected readonly editingId = signal<string | undefined>(undefined);
  protected readonly announcement = signal('');
  protected readonly add = (input: TaxonomyInput) => this.store.create(this.kind(), input);

  hasUnsavedChanges(): boolean {
    return this.forms().some((form) => form.hasUnsavedChanges());
  }

  protected updateOf(id: string): (input: TaxonomyInput) => Promise<TaxonomyItem> {
    return (input) => this.store.update(this.kind(), id, input);
  }

  protected announceSaved(): void {
    this.notifications.success('Your changes were saved.');
  }

  protected closeEditor(id: string): void {
    this.editingId.set(undefined);
    this.focusRow(id, 'menu');
  }

  protected async move({ id, name }: TaxonomyItem, step: -1 | 1): Promise<void> {
    if (!(await this.run(() => this.store.move(this.kind(), id, step)))) return;
    // The browser drops the focus of an element that moves.
    this.focusRow(id, step === -1 ? 'up' : 'down');
    const position = this.items().findIndex((item) => item.id === id) + 1;
    this.announcement.set(`${name} is now ${position} of ${this.items().length}.`);
  }

  protected async act(item: TaxonomyItem, action: RowAction): Promise<void> {
    const { id, name } = item;
    const kind = this.kind();
    switch (action) {
      case 'edit':
        return this.editingId.set(id);
      case 'delete':
        return this.remove(item);
      case 'make-default':
        if (await this.run(() => this.store.makeDefault(id))) {
          this.notifications.success(`New requests now get the status ${name}.`);
        }
        return;
      case 'retire':
      case 'restore': {
        const isActive = action === 'restore';
        if (await this.run(() => this.store.update(kind, id, { isActive }))) {
          this.notifications.success(`${name} was ${isActive ? 'restored' : 'retired'}.`);
        }
      }
    }
  }

  private async remove({ id, name }: TaxonomyItem): Promise<void> {
    const isConfirmed = await this.confirm.ask({
      title: `Delete ${name}?`,
      description: 'This works only if no request uses it. It cannot be undone.',
      confirmLabel: `Delete ${this.text().noun}`,
    });
    if (!isConfirmed || !(await this.run(() => this.store.remove(this.kind(), id)))) return;
    this.notifications.success(`${name} was deleted.`);
    this.heading().nativeElement.focus();
  }

  /** One change at a time. False when it failed, which the interceptor explains. */
  private async run(change: () => Promise<unknown>): Promise<boolean> {
    if (this.store.isSaving()) return false;
    try {
      await change();
      return true;
    } catch {
      return false;
    }
  }

  private focusRow(id: string, button: 'up' | 'down' | 'menu'): void {
    afterNextRender(
      () =>
        this.rows()
          .find((row) => row.item().id === id)
          ?.focus(button),
      { injector: this.injector },
    );
  }
}
