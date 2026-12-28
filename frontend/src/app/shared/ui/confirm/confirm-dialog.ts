import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { I18NextEagerPipe } from 'angular-i18next';

export interface Confirmation {
  title: string;
  /** What happens, and whether it can be undone. */
  description: string;
  /** Names the action, such as "Delete request". */
  confirmLabel: string;
  cancelLabel?: string;
}

/** Opened by ConfirmService. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [HlmButtonImports, HlmDialogImports, I18NextEagerPipe],
  template: `
    <hlm-dialog-content [showCloseButton]="false">
      <hlm-dialog-header>
        <h2 hlmDialogTitle>{{ confirmation.title }}</h2>
        <p hlmDialogDescription>{{ confirmation.description }}</p>
      </hlm-dialog-header>
      <hlm-dialog-footer>
        <!-- Comes first, so it gets the focus and Enter does no harm. -->
        <button hlmBtn variant="outline" type="button" (click)="dialog.close(false)">
          {{ confirmation.cancelLabel ?? ('common.cancel' | i18nextEager) }}
        </button>
        <button hlmBtn variant="destructive" type="button" (click)="dialog.close(true)">
          {{ confirmation.confirmLabel }}
        </button>
      </hlm-dialog-footer>
    </hlm-dialog-content>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  protected readonly dialog = inject<BrnDialogRef<boolean>>(BrnDialogRef);
  protected readonly confirmation = injectBrnDialogContext<Confirmation>();
}
