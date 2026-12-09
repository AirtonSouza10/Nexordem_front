import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private readonly snack = inject(MatSnackBar);

  sucesso(mensagem: string): void {
    this.snack.open(mensagem, 'OK', { duration: 3500, panelClass: 'snack-sucesso' });
  }

  /** Aviso de validacao feito na propria tela (os erros da API ja sao exibidos pelo interceptor). */
  aviso(mensagem: string): void {
    this.snack.open(mensagem, 'OK', { duration: 5000, panelClass: 'snack-aviso' });
  }

  erro(mensagem: string): void {
    this.snack.open(mensagem, 'Fechar', { duration: 6000, panelClass: 'snack-erro' });
  }

  info(mensagem: string): void {
    this.snack.open(mensagem, 'OK', { duration: 4000, panelClass: 'snack-info' });
  }
}
