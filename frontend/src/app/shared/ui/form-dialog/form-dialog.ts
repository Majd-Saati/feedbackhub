import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  inject,
  input,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { I18NEXT_SERVICE, I18NextEagerPipe } from 'angular-i18next';
import { ConfirmService } from '../confirm/confirm.service';
import { FormDialogs } from './form-dialogs';

/** The frame around a form in a dialog. Opened with FormDialogs. */
@Component({
  selector: 'app-form-dialog',
  imports: [HlmButtonImports, HlmDialogImports, I18NextEagerPipe, NgIcon],
  providers: [provideIcons({ lucideX })],
  template: `
    <hlm-dialog-content class="max-w-xl" [showCloseButton]="false">
      <hlm-dialog-header class="pe-8">
        <h2 hlmDialogTitle>{{ heading() }}</h2>
      </hlm-dialog-header>
      <ng-content />
      <!-- Last, so the first field gets the focus. -->
      <button
        hlmBtn
        variant="ghost"
        size="icon"
        type="button"
        class="absolute end-2 top-2"
        [attr.aria-label]="'common.close' | i18nextEager"
        (click)="cancel()"
      >
        <ng-icon aria-hidden="true" name="lucideX" />
      </button>
    </hlm-dialog-content>
  `,
  host: {
    '(document:keydown.escape)': 'cancelWithKey($event)',
    '(document:keydown.enter)': 'submitWithKey($event)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormDialog implements OnInit {
  private readonly dialog = inject(BrnDialogRef);
  private readonly dialogs = inject(FormDialogs);
  private readonly confirm = inject(ConfirmService);
  private readonly i18next = inject(I18NEXT_SERVICE);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private isAsking = false;

  readonly heading = input.required<string>();
  readonly isChanged = input.required<() => boolean>();

  ngOnInit(): void {
    this.dialogs.watch(() => this.isChanged()());
  }

  /** Clicking outside does nothing, because that happens by accident. */
  async cancel(): Promise<void> {
    if (this.isAsking) return;
    this.isAsking = true;
    const canClose =
      !this.isChanged()() ||
      (await this.confirm.ask({
        title: this.i18next.t('forms.closeTitle'),
        description: this.i18next.t('forms.changesLost'),
        confirmLabel: this.i18next.t('forms.discard'),
        cancelLabel: this.i18next.t('forms.keepEditing'),
      }));
    this.isAsking = false;
    if (canClose) this.dialog.close();
  }

  protected cancelWithKey(event: Event): void {
    // The confirmation above this dialog has already used the key.
    if (!event.defaultPrevented) void this.cancel();
  }

  /** Enter saves from every field. Shift and Enter still start a new line. */
  protected submitWithKey(event: Event): void {
    const { isComposing, repeat } = event as KeyboardEvent;
    const target = event.target as Element;
    // Buttons and links have their own action. Only a checkbox is a button without one.
    if (isComposing || target.closest('button:not([role=checkbox]), a')) return;
    // Keyboards on a touch screen have no other way to start a new line.
    if (target.matches('textarea') && matchMedia('(pointer: coarse)').matches) return;
    event.preventDefault();
    // Holding the key that opened the dialog must not send the empty form.
    if (!repeat) this.element.nativeElement.querySelector('form')?.requestSubmit();
  }
}
