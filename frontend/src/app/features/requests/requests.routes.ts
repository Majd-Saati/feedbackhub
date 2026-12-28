import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../shared/forms/unsaved-changes.guard';
import { listDefaultsGuard } from './list-defaults.guard';

export const requestRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'requests.title',
    canActivate: [listDefaultsGuard],
    canDeactivate: [unsavedChangesGuard],
    // The menu link leads to the same page, only without its choices.
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
    loadComponent: () => import('./pages/request-list-page').then((m) => m.RequestListPage),
  },
  // Both are dialogs now. Old links lead to the page that opens them.
  { path: 'new', redirectTo: '' },
  { path: ':id/edit', redirectTo: ':id' },
  {
    path: ':id',
    title: 'requests.pageTitle',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./pages/request-page').then((m) => m.RequestPage),
  },
];
