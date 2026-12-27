import { Routes } from '@angular/router';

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
    ],
  },
];
