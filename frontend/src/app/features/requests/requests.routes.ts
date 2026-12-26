import { Routes } from '@angular/router';
import { listDefaultsGuard } from './list-defaults.guard';

export const requestRoutes: Routes = [
  {
    path: '',
    title: 'Requests',
    canActivate: [listDefaultsGuard],
    // The menu link leads to the same page, only without its choices.
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
    loadComponent: () => import('./pages/request-list-page').then((m) => m.RequestListPage),
  },
  {
    path: ':id',
    title: 'Request',
    loadComponent: () => import('./pages/request-page').then((m) => m.RequestPage),
  },
];
