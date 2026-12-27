import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  inject,
  input,
  output,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArchive,
  lucideArchiveRestore,
  lucideArrowDown,
  lucideArrowUp,
  lucideEllipsisVertical,
  lucidePencil,
  lucideStar,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { TaxonomyItem } from '../data-access/taxonomy.api';

export type RowAction = 'edit' | 'make-default' | 'retire' | 'restore' | 'delete';
type RowButton = 'up' | 'down' | 'menu';

/** One category or status, with everything an admin can do to it. */
@Component({
  selector: 'app-taxonomy-row',
  imports: [HlmButtonImports, HlmDropdownMenuImports, NgIcon],
  providers: [
    provideIcons({
      lucideArchive,
      lucideArchiveRestore,
      lucideArrowDown,
      lucideArrowUp,
      lucideEllipsisVertical,
      lucidePencil,
      lucideStar,
      lucideTrash2,
    }),
  ],
  template: `
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
      @if (item().color; as color) {
        <span
          class="size-2 shrink-0 rounded-full"
          aria-hidden="true"
          [style.background-color]="color"
        ></span>
      }
      <span class="min-w-0 font-medium wrap-anywhere">{{ item().name }}</span>
      @if (item().isDefault) {
        <span class="flex items-center gap-1 text-xs text-muted-foreground">
          <ng-icon aria-hidden="true" name="lucideStar" />
          Default
        </span>
      }
      @if (!item().isActive) {
        <span class="flex items-center gap-1 text-xs text-muted-foreground">
          <ng-icon aria-hidden="true" name="lucideArchive" />
          Retired
        </span>
      }
    </div>
    <div class="flex shrink-0 gap-1">
      <!-- Never disabled, because that would lose the focus at the end of the list. -->
      <button
        hlmBtn
        variant="ghost"
        size="icon"
        type="button"
        data-button="up"
        [attr.aria-label]="'Move ' + item().name + ' up'"
        [attr.aria-disabled]="isFirst()"
        [class.opacity-50]="isFirst()"
        (click)="move(-1)"
      >
        <ng-icon aria-hidden="true" name="lucideArrowUp" />
      </button>
      <button
        hlmBtn
        variant="ghost"
        size="icon"
        type="button"
        data-button="down"
        [attr.aria-label]="'Move ' + item().name + ' down'"
        [attr.aria-disabled]="isLast()"
        [class.opacity-50]="isLast()"
        (click)="move(1)"
      >
        <ng-icon aria-hidden="true" name="lucideArrowDown" />
      </button>
      <button
        hlmBtn
        variant="ghost"
        size="icon"
        type="button"
        align="end"
        data-button="menu"
        [attr.aria-label]="'More actions for ' + item().name"
        [hlmDropdownMenuTrigger]="menu"
      >
        <ng-icon aria-hidden="true" name="lucideEllipsisVertical" />
      </button>
    </div>
    <ng-template #menu>
      <div hlmDropdownMenu class="w-48" [attr.aria-label]="'More actions for ' + item().name">
        <button hlmDropdownMenuItem type="button" (triggered)="chosen.emit('edit')">
          <ng-icon aria-hidden="true" name="lucidePencil" />
          Edit
        </button>
        <!-- The default status cannot be retired or deleted. The page explains it. -->
        @if (!item().isDefault) {
          @if (item().isActive) {
            @if (hasDefault()) {
              <button hlmDropdownMenuItem type="button" (triggered)="chosen.emit('make-default')">
                <ng-icon aria-hidden="true" name="lucideStar" />
                Make default
              </button>
            }
            <button hlmDropdownMenuItem type="button" (triggered)="chosen.emit('retire')">
              <ng-icon aria-hidden="true" name="lucideArchive" />
              Retire
            </button>
          } @else {
            <button hlmDropdownMenuItem type="button" (triggered)="chosen.emit('restore')">
              <ng-icon aria-hidden="true" name="lucideArchiveRestore" />
              Restore
            </button>
          }
          <button hlmDropdownMenuItem type="button" (triggered)="chosen.emit('delete')">
            <ng-icon aria-hidden="true" name="lucideTrash2" />
            Delete
          </button>
        }
      </div>
    </ng-template>
  `,
  host: { class: 'flex items-center gap-2 rounded-lg border bg-card p-2 ps-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaxonomyRow {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly item = input.required<TaxonomyItem>();
  readonly isFirst = input(false, { transform: booleanAttribute });
  readonly isLast = input(false, { transform: booleanAttribute });
  /** Only statuses have a default. */
  readonly hasDefault = input(false, { transform: booleanAttribute });
  readonly moved = output<-1 | 1>();
  readonly chosen = output<RowAction>();

  focus(button: RowButton): void {
    this.element.nativeElement.querySelector<HTMLElement>(`[data-button=${button}]`)?.focus();
  }

  protected move(step: -1 | 1): void {
    if (step === -1 ? !this.isFirst() : !this.isLast()) this.moved.emit(step);
  }
}
