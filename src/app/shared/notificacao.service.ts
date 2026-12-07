import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private readonly snack = inject(MatSnackBar);

  sucesso(mensagem: string): void {
    this.snack.open(mensagem, 'OK', { duration: 3500 });
  }
}
