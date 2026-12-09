import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Observable } from 'rxjs';

export interface DadosConfirmacao {
  titulo: string;
  mensagem: string;
  confirmar?: string;
  cancelar?: string;
  perigo?: boolean;
  /** Icone no topo (padrao: 'warning' quando perigo, 'help' nos demais). */
  icone?: string;
}

@Component({
  selector: 'app-confirmacao-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="cabeca">
      <span class="icone" [class.perigo]="dados.perigo" aria-hidden="true">
        <mat-icon>{{ dados.icone ?? (dados.perigo ? 'warning' : 'help') }}</mat-icon>
      </span>
      <h2 mat-dialog-title>{{ dados.titulo }}</h2>
    </div>
    <mat-dialog-content>{{ dados.mensagem }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">{{ dados.cancelar ?? 'Cancelar' }}</button>
      <button
        mat-flat-button
        [class.perigo]="dados.perigo"
        [mat-dialog-close]="true"
        cdkFocusInitial
      >
        {{ dados.confirmar ?? 'Confirmar' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .cabeca {
      display: flex;
      align-items: center;
      gap: var(--nx-space-1);
      padding: var(--nx-space-6) var(--nx-space-6) 0;
    }
    .cabeca h2 {
      padding: 0 !important;
      margin: 0;
    }
    .cabeca h2::before {
      display: none;
    }
    .icone {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 40px;
      height: 40px;
      margin-right: var(--nx-space-2);
      border-radius: var(--nx-radius-md);
      background: var(--nx-navy-50);
      color: var(--nx-navy);
    }
    .icone.perigo {
      background: var(--nx-error-bg);
      color: var(--nx-error-text);
    }
    mat-dialog-content {
      color: var(--nx-text-muted);
      line-height: var(--nx-leading-normal);
    }
    button.perigo {
      --mat-button-filled-container-color: var(--nx-error);
      --mat-button-filled-label-text-color: var(--nx-text-on-dark);
    }
  `,
})
export class ConfirmacaoDialog {
  protected readonly dados = inject<DadosConfirmacao>(MAT_DIALOG_DATA);
}

/** Abre a confirmacao e emite true se o usuario confirmar. */
export function confirmar(dialog: MatDialog, dados: DadosConfirmacao): Observable<boolean> {
  return dialog.open(ConfirmacaoDialog, { data: dados, width: '420px' }).afterClosed();
}
