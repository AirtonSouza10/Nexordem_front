import { Routes } from '@angular/router';
import { anonimoGuard, authGuard, perfilGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [anonimoGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'unidades',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/unidades/unidades-lista').then((m) => m.UnidadesLista),
      },
      {
        path: 'gestores',
        canActivate: [perfilGuard('SUPER_ADMIN')],
        loadComponent: () => import('./features/gestores/gestores-lista').then((m) => m.GestoresLista),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
