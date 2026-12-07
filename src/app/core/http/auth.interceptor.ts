import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, Observable, shareReplay, switchMap, throwError, finalize } from 'rxjs';
import { LoginResponse } from '../models/auth.models';
import { AuthService } from '../auth/auth.service';

let refreshEmAndamento: Observable<LoginResponse> | null = null;

const comToken = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

/** Envia o access token e, em caso de 401, tenta renovar uma vez com o refresh token. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const ehAuth = req.url.includes('/auth/login') || req.url.includes('/auth/refresh');
  if (ehAuth) {
    return next(req);
  }

  return next(comToken(req, auth.accessToken)).pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status !== 401 || !auth.refreshToken) {
        return throwError(() => erro);
      }
      refreshEmAndamento ??= auth.refresh().pipe(
        shareReplay(1),
        finalize(() => (refreshEmAndamento = null)),
      );
      return refreshEmAndamento.pipe(
        switchMap((r) => next(comToken(req, r.accessToken))),
        catchError((e) => {
          auth.logout();
          return throwError(() => e);
        }),
      );
    }),
  );
};
