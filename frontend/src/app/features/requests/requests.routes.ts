import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../shared/forms/unsaved-changes.guard';
import { RequestScope } from './data-access/request.models';
import { listDefaultsGuard } from './list-defaults.guard';

/** The user's own requests. Saved filters do not apply, because they could hide some of them. */
export const ownRequestRoutes: Routes = [
  {
    path: '',
    title: 'requests.ownTitle',
    data: { scope: 'own' satisfies RequestScope },
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./pages/request-list-page').then((m) => m.RequestListPage),
  },
];

export const requestRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'requests.title',
    data: { scope: 'all' satisfies RequestScope },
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
