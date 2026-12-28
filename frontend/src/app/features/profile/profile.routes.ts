import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../shared/forms/unsaved-changes.guard';

export const profileRoutes: Routes = [
  {
    path: '',
    title: 'layout.profile',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./pages/profile-page').then((m) => m.ProfilePage),
  },
];
