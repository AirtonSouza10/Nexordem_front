import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { ErroApi } from '../models/auth.models';

/** Requisicoes que tratam o erro na propria tela (ex.: previa automatica) nao mostram o snackbar. */
export const SEM_AVISO_DE_ERRO = new HttpContextToken<boolean>(() => false);

/** Mostra a mensagem padronizada da API ({codigo, mensagem, campos}) em um snackbar. */
export const erroInterceptor: HttpInterceptorFn = (req, next) => {
  const snack = inject(MatSnackBar);
  return next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status !== 401 && !req.context.get(SEM_AVISO_DE_ERRO)) {
        const avisar = (corpo: Partial<ErroApi> | null) => {
          const mensagem =
            erro.status === 0
              ? 'Não foi possível conectar ao servidor.'
              : (corpo?.mensagem ?? 'Ocorreu um erro inesperado.');
          snack.open(mensagem, 'Fechar', { duration: 5000, panelClass: 'snack-erro' });
        };
        if (erro.error instanceof Blob) {
          // downloads (PDF, planilha): a mensagem vem dentro do Blob
          erro.error
            .text()
            .then((t) => avisar(JSON.parse(t) as Partial<ErroApi>))
            .catch(() => avisar(null));
        } else {
          avisar(erro.error as Partial<ErroApi> | null);
        }
      }
      return throwError(() => erro);
    }),
  );
};
