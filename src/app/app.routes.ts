import { Routes } from '@angular/router';
import { anonimoGuard, authGuard, perfilGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [anonimoGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'inscricao',
    title: 'Inscrição em comissões',
    loadComponent: () =>
      import('./features/inscricao-publica/inscricao-publica').then((m) => m.InscricaoPublica),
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
        path: 'comissoes',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/comissoes/comissoes-lista').then((m) => m.ComissoesLista),
      },
      {
        path: 'comissoes/:id',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/comissoes/comissao-detalhe').then((m) => m.ComissaoDetalhe),
      },
      {
        path: 'inscricoes',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/inscricoes/inscricoes-lista').then((m) => m.InscricoesLista),
      },
      {
        path: 'pessoas',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/pessoas/pessoas-lista').then((m) => m.PessoasLista),
      },
      {
        path: 'pessoas/:id',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/pessoas/pessoa-ficha').then((m) => m.PessoaFicha),
      },
      {
        path: 'tipos-pessoa',
        canActivate: [perfilGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import('./features/tipos-pessoa/tipos-pessoa-lista').then((m) => m.TiposPessoaLista),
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
