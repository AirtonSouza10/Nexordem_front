import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { ErroApi } from '../models/auth.models';

/** Mostra a mensagem padronizada da API ({codigo, mensagem, campos}) em um snackbar. */
export const erroInterceptor: HttpInterceptorFn = (req, next) => {
  const snack = inject(MatSnackBar);
  return next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status !== 401) {
        const corpo = erro.error as Partial<ErroApi> | null;
        const mensagem =
          erro.status === 0
            ? 'Não foi possível conectar ao servidor.'
            : (corpo?.mensagem ?? 'Ocorreu um erro inesperado.');
        snack.open(mensagem, 'Fechar', { duration: 5000, panelClass: 'snack-erro' });
      }
      return throwError(() => erro);
    }),
  );
};
