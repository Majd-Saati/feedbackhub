import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../shared/forms/unsaved-changes.guard';

const loadTaxonomyPage = () => import('./pages/taxonomy-page').then((m) => m.TaxonomyPage);

export const adminRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/admin-area').then((m) => m.AdminArea),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'comments' },
      {
        path: 'comments',
        title: 'Comments waiting for approval',
        loadComponent: () =>
          import('./pages/pending-comments-page').then((m) => m.PendingCommentsPage),
      },
      {
        path: 'categories',
        title: 'Categories',
        data: { kind: 'categories' },
        canDeactivate: [unsavedChangesGuard],
        loadComponent: loadTaxonomyPage,
      },
      {
        path: 'statuses',
        title: 'Statuses',
        data: { kind: 'statuses' },
        canDeactivate: [unsavedChangesGuard],
        loadComponent: loadTaxonomyPage,
      },
      {
        path: 'invitations',
        title: 'Invitations',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/invitations-page').then((m) => m.InvitationsPage),
      },
      {
        path: 'settings',
        title: 'Settings',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
];
