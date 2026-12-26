import { Routes } from '@angular/router';

export const requestRoutes: Routes = [
  {
    path: '',
    title: 'Requests',
    loadComponent: () => import('./pages/request-list-page').then((m) => m.RequestListPage),
  },
];
