import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth/session.guards';

export const routes: Routes = [
  {
    path: 'sign-in-failed',
    title: 'session.signInFailed',
    loadComponent: () => import('./core/pages/sign-in-failed-page').then((m) => m.SignInFailedPage),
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
        path: 'my-requests',
        loadChildren: () =>
          import('./features/requests/requests.routes').then((m) => m.ownRequestRoutes),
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
        title: 'pages.accessDeniedTitle',
        loadComponent: () =>
          import('./core/pages/access-denied-page').then((m) => m.AccessDeniedPage),
      },
      {
        path: '**',
        title: 'pages.notFound',
        loadComponent: () => import('./core/pages/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
