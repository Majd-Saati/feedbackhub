import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ConfirmService } from '../ui/confirm/confirm.service';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** For leaving within the app. The form itself handles closing the browser tab. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (page) =>
  !page.hasUnsavedChanges() ||
  inject(ConfirmService).ask({
    title: 'Leave without saving?',
    description: 'Your changes will be lost.',
    confirmLabel: 'Leave page',
    cancelLabel: 'Keep editing',
  });
