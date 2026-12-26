import { Routes } from '@angular/router';

export const profileRoutes: Routes = [
  {
    path: '',
    title: 'Profile',
    loadComponent: () => import('./pages/profile-page').then((m) => m.ProfilePage),
  },
];
