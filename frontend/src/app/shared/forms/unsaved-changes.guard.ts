import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { I18NEXT_SERVICE } from 'angular-i18next';
import { ConfirmService } from '../ui/confirm/confirm.service';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** For leaving within the app. The form itself handles closing the browser tab. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (page) => {
  if (!page.hasUnsavedChanges()) return true;
  const i18next = inject(I18NEXT_SERVICE);
  return inject(ConfirmService).ask({
    title: i18next.t('forms.leaveTitle'),
    description: i18next.t('forms.changesLost'),
    confirmLabel: i18next.t('forms.leave'),
    cancelLabel: i18next.t('forms.keepEditing'),
  });
};
