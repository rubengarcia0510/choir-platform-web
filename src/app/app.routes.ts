import { Routes } from '@angular/router';

import { directorGuard } from './auth/director.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'ingresar',
    loadComponent: () => import('./auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    loadComponent: () => import('./auth/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'registro/verificar',
    loadComponent: () =>
      import('./auth/verify-email/verify-email.page').then((m) => m.VerifyEmailPage),
  },
  {
    path: 'app',
    canActivate: [directorGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'coro',
      },
      {
        path: 'coro',
        loadComponent: () => import('./pages/choir/choir.page').then((m) => m.ChoirPage),
      },
      {
        path: 'conciertos',
        loadComponent: () => import('./pages/concerts/concerts.page').then((m) => m.ConcertsPage),
      },
      {
        path: 'formaciones',
        loadComponent: () =>
          import('./pages/formations/formations.page').then((m) => m.FormationsPage),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found.page').then((m) => m.NotFoundPage),
  },
];
