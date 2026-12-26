import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../shared/forms/unsaved-changes.guard';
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
    path: 'new',
    title: 'New request',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./pages/new-request-page').then((m) => m.NewRequestPage),
  },
  {
    path: ':id/edit',
    title: 'Edit request',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./pages/edit-request-page').then((m) => m.EditRequestPage),
  },
  {
    path: ':id',
    title: 'Request',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./pages/request-page').then((m) => m.RequestPage),
  },
];
