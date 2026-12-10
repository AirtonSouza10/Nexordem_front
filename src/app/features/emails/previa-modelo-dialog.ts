import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PreviaEmail as Previa } from '../../core/models/emails.models';
import { EmailsService } from './emails.service';
import { PreviaEmail } from './previa-email';

export interface DadosPreviaModelo {
  assunto: string;
  corpoHtml: string;
  unidadeId: number | null;
}

/** Previa de um e-mail de evento feito no editor visual, com dados de exemplo ou de uma inscricao. */
@Component({
  selector: 'app-previa-modelo-dialog',
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    PreviaEmail,
  ],
  template: `
    <h2 mat-dialog-title>Prévia do e-mail do evento</h2>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <mat-dialog-content>
      <div class="controles">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Código de uma inscrição (opcional)</mat-label>
          <input matInput [(ngModel)]="codigo" (keyup.enter)="carregar()" />
        </mat-form-field>
        <button mat-stroked-button type="button" (click)="carregar()" [disabled]="carregando()">
          <mat-icon>refresh</mat-icon> Atualizar
        </button>
      </div>
      @if (previa(); as p) {
        <p class="secundario">Dados de: {{ p.dadosDe }}</p>
        <p><strong>Assunto:</strong> {{ p.assunto }}</p>
        <app-previa-email [html]="p.html" />
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Fechar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .controles {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin: 4px 0 12px;
      mat-form-field {
        flex: 1 1 260px;
      }
    }
    .secundario {
      color: var(--nx-slate);
      font-size: 13px;
      margin: 0 0 4px;
    }
    app-previa-email {
      --altura: min(58vh, 640px);
    }
  `,
})
export class PreviaModeloDialog {
  private readonly dados = inject<DadosPreviaModelo>(MAT_DIALOG_DATA);
  private readonly service = inject(EmailsService);
  protected readonly previa = signal<Previa | null>(null);
  protected readonly carregando = signal(false);
  protected codigo = '';

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.service
      .previa({
        assunto: this.dados.assunto || 'E-mail do evento',
        corpoHtml: this.dados.corpoHtml,
        codigoInscricao: this.codigo.trim() || null,
        unidadeId: this.dados.unidadeId,
        visual: true,
      })
      .subscribe({
        next: (p) => {
          this.previa.set(p);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }
}
