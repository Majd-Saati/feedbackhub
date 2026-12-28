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
import { I18NextEagerPipe } from 'angular-i18next';
import { NotificationService } from '../../../core/notifications/notification.service';
import { HasUnsavedChanges } from '../../../shared/forms/unsaved-changes.guard';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { TaxonomyForm } from '../components/taxonomy-form';
import { RowAction, TaxonomyRow } from '../components/taxonomy-row';
import { TaxonomyInput, TaxonomyItem, TaxonomyKind } from '../data-access/taxonomy.api';
import { TaxonomyStore } from '../data-access/taxonomy.store';
import { LanguageService } from '../../../core/language/language.service';

/** Manages the categories or the statuses. The route says which. */
@Component({
  selector: 'app-taxonomy-page',
  imports: [I18NextEagerPipe, TaxonomyForm, TaxonomyRow],
  template: `
    <h1 #heading class="text-2xl font-semibold" tabindex="-1">
      {{ 'admin.' + kind() + '.title' | i18nextEager }}
    </h1>
    <p class="text-sm text-muted-foreground">
      {{ 'admin.' + kind() + '.explanation' | i18nextEager }}
    </p>
    <p class="sr-only" role="status">{{ announcement() }}</p>
    <ol class="space-y-2">
      @for (item of items(); track item.id; let isFirst = $first, isLast = $last) {
        <li>
          @if (editingId() === item.id) {
            <app-taxonomy-form
              isEditing
              class="rounded-lg border bg-card p-4"
              [nameLabel]="'admin.taxonomy.name' | i18nextEager"
              [submitLabel]="'common.save' | i18nextEager"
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
      <h2 id="add-heading" class="text-lg font-semibold">
        {{ 'admin.' + kind() + '.new' | i18nextEager }}
      </h2>
      <app-taxonomy-form
        [nameLabel]="'admin.taxonomy.name' | i18nextEager"
        [submitLabel]="'admin.' + kind() + '.add' | i18nextEager"
        [hasColor]="hasColor()"
        [save]="add"
        (saved)="announceAdded($event)"
      />
    </section>
  `,
  host: { class: 'block max-w-3xl space-y-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaxonomyPage implements HasUnsavedChanges {
  private readonly store = inject(TaxonomyStore);
  private readonly language = inject(LanguageService);
  private readonly confirm = inject(ConfirmService);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly forms = viewChildren(TaxonomyForm);
  private readonly rows = viewChildren(TaxonomyRow);

  /** From the route. */
  readonly kind = input.required<TaxonomyKind>();

  private readonly notifications = inject(NotificationService);
  protected readonly items = computed(() => this.store.itemsOf(this.kind()));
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

  protected announceAdded({ name }: TaxonomyItem): void {
    this.notifications.success(this.language.t('admin.taxonomy.added', { name }));
  }

  protected announceSaved(): void {
    this.notifications.success(this.language.t('common.changesSaved'));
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
    this.announcement.set(
      this.language.t('admin.taxonomy.moved', { name, position, total: this.items().length }),
    );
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
          this.notifications.success(this.language.t('admin.taxonomy.defaultChanged', { name }));
        }
        return;
      case 'retire':
      case 'restore': {
        const isActive = action === 'restore';
        if (await this.run(() => this.store.update(kind, id, { isActive }))) {
          this.notifications.success(
            this.language.t(isActive ? 'admin.taxonomy.wasRestored' : 'admin.taxonomy.wasRetired', {
              name,
            }),
          );
        }
      }
    }
  }

  private async remove({ id, name }: TaxonomyItem): Promise<void> {
    const isConfirmed = await this.confirm.ask({
      title: this.language.t('admin.taxonomy.deleteTitle', { name }),
      description: this.language.t('admin.taxonomy.deleteWarning'),
      confirmLabel: this.language.t(`admin.${this.kind()}.delete`),
    });
    if (!isConfirmed || !(await this.run(() => this.store.remove(this.kind(), id)))) return;
    this.notifications.success(this.language.t('admin.taxonomy.wasDeleted', { name }));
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
