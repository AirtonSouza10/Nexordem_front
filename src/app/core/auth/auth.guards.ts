import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
import { Perfil } from '../models/auth.models';
import { AuthService } from './auth.service';

/** Exige usuario autenticado. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? true : inject(Router).createUrlTree(['/login']);
};

/** Exige um dos perfis informados (o backend tambem valida). */
export const perfilGuard =
  (...perfis: Perfil[]): CanActivateFn =>
  () => {
    const auth = inject(AuthService);
    return auth.temPerfil(...perfis) ? true : inject(Router).createUrlTree(['/sistemas']);
  };

/** Impede abrir o login estando autenticado. */
export const anonimoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? inject(Router).createUrlTree(['/sistemas']) : true;
};

/** Completa a sessao salva antes do hub e depois aplica a decisao. */
function comSessaoCompleta(
  decidir: () => boolean | UrlTree,
): boolean | UrlTree | Observable<boolean | UrlTree> {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.sessaoIncompleta()) {
    return decidir();
  }
  return auth.recarregarUsuario().pipe(
    map(() => decidir()),
    // sem conseguir completar (token expirado, sem rede): o interceptor ja cuida do 401
    catchError(() => of(router.createUrlTree(['/login']))),
  );
}

/**
 * Exige que o usuario tenha o sistema liberado (o backend tambem valida a cada requisicao).
 * Some-se aos perfilGuard de cada rota. O master vai para o painel dele.
 */
export const sistemaGuard =
  (codigo: string): CanActivateFn =>
  () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return comSessaoCompleta(() => {
      if (auth.temPerfil('ADMIN_MASTER')) return router.createUrlTree(['/master']);
      return auth.sistemas().some((s) => s.codigo === codigo)
        ? true
        : router.createUrlTree(['/sistemas'], { queryParams: { hub: 1 } });
    });
  };

/**
 * Entrada do hub (/sistemas): o master vai para o painel; quem tem um unico sistema entra direto
 * nele (a nao ser que tenha pedido o hub, com ?hub=1); os demais veem "Meus sistemas".
 */
export const entradaHubGuard: CanActivateFn = (rota) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return comSessaoCompleta(() => {
    if (auth.temPerfil('ADMIN_MASTER')) return router.createUrlTree(['/master']);
    const sistemas = auth.sistemas();
    if (sistemas.length === 1 && !rota.queryParamMap.has('hub')) {
      return router.parseUrl(sistemas[0].rotaEntrada || '/inicio');
    }
    return true;
  });
};
