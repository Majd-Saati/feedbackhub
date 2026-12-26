import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth/session.guards';

export const routes: Routes = [
  {
    path: 'signed-out',
    title: 'Signed out',
    loadComponent: () => import('./core/pages/signed-out-page').then((m) => m.SignedOutPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'requests' },
      {
        path: 'requests',
        loadChildren: () =>
          import('./features/requests/requests.routes').then((m) => m.requestRoutes),
      },
      {
        path: 'profile',
        loadChildren: () =>
          import('./features/profile/profile.routes').then((m) => m.profileRoutes),
      },
      {
        path: 'admin',
        canMatch: [adminGuard],
        loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes),
      },
      {
        path: 'access-denied',
        title: 'Access denied',
        loadComponent: () =>
          import('./core/pages/access-denied-page').then((m) => m.AccessDeniedPage),
      },
      {
        path: '**',
        title: 'Page not found',
        loadComponent: () => import('./core/pages/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
