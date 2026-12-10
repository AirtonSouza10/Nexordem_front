import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

/**
 * LGPD: exclusao do contato a pedido do titular. Devolve { manterBloqueio } ou undefined.
 * Manter o bloqueio guarda so o e-mail na supressao, para que uma nova importacao nao volte a enviar.
 */
@Component({
  selector: 'app-excluir-titular-dialog',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>Excluir os dados de {{ dados.nome }}?</h2>
    <mat-dialog-content>
      <p>
        O contato é apagado e o histórico de envios fica anônimo (os números das campanhas não
        mudam). A exclusão fica registrada na auditoria, sem os dados pessoais.
      </p>
      <mat-checkbox [(ngModel)]="manterBloqueio">
        Manter {{ dados.email }} bloqueado na lista de supressão
      </mat-checkbox>
      <p class="dica">
        Recomendado: sem o bloqueio, o endereço pode voltar a receber e-mails se for importado de
        novo.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button
        mat-flat-button
        class="perigo"
        [mat-dialog-close]="{ manterBloqueio: manterBloqueio() }"
      >
        <mat-icon>delete_forever</mat-icon> Excluir definitivamente
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .dica {
      margin: 4px 0 0 40px;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    button.perigo {
      background: var(--nx-error);
      color: #fff;
    }
  `,
})
export class ExcluirTitularDialog {
  protected readonly dados = inject<{ nome: string; email: string }>(MAT_DIALOG_DATA);
  protected readonly manterBloqueio = signal(true);
}
