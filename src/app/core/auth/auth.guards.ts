import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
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
    return auth.temPerfil(...perfis) ? true : inject(Router).createUrlTree(['/']);
  };

/** Impede abrir o login estando autenticado. */
export const anonimoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? inject(Router).createUrlTree(['/']) : true;
};

/** O administrador master nao usa os sistemas das empresas: vai para o painel master. */
export const foraDoMasterGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.temPerfil('ADMIN_MASTER') ? inject(Router).createUrlTree(['/master']) : true;
};
