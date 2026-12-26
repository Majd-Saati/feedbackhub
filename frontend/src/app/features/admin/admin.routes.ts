import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  {
    path: '',
    title: 'Admin',
    loadComponent: () => import('./pages/admin-page').then((m) => m.AdminPage),
  },
];
