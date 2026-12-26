import { Injectable, inject } from '@angular/core';
import { BrnDialogService } from '@spartan-ng/brain/dialog';
import { hlmDialogOverlayClass } from '@spartan-ng/helm/dialog';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialog, Confirmation } from './confirm-dialog';

/** Asks before something is lost for good. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialogs = inject(BrnDialogService);

  /** False when the user cancels, presses Escape or clicks outside. */
  async ask(confirmation: Confirmation): Promise<boolean> {
    const dialog = this.dialogs.open<Confirmation, boolean>(
      ConfirmDialog,
      undefined,
      confirmation,
      { role: 'alertdialog', backdropClass: hlmDialogOverlayClass.split(' ') },
    );
    return (await firstValueFrom(dialog.closed$)) ?? false;
  }
}
