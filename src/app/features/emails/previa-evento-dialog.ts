import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { FinalidadeEmailEvento, PreviaEmail as Previa } from '../../core/models/emails.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EmailsService } from './emails.service';
import { PreviaEmail } from './previa-email';

export interface DadosPreviaEvento {
  eventoId: number;
  finalidade: FinalidadeEmailEvento;
  rotulo: string;
  /** previa: mostra o e-mail; teste: envia para até 5 endereços. */
  modo: 'previa' | 'teste';
  /** Conteúdo ainda em edição; sem ele, vale o template em uso no evento. */
  conteudo?: { assunto: string | null; preHeader: string | null; html: string };
}

/** Prévia (com uma inscrição real do evento ou de exemplo) e envio de teste de um e-mail do evento. */
@Component({
  selector: 'app-previa-evento-dialog',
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
    <h2 mat-dialog-title>
      {{ dados.modo === 'teste' ? 'Enviar teste' : 'Prévia' }} · {{ dados.rotulo }}
    </h2>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <mat-dialog-content>
      <div class="controles">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Código de uma inscrição deste evento (opcional)</mat-label>
          <input
            matInput
            [(ngModel)]="codigo"
            (keyup.enter)="dados.modo === 'previa' && carregar()"
            placeholder="EVT-…"
          />
          <mat-hint>Sem código, usa um participante de exemplo com os dados do evento.</mat-hint>
        </mat-form-field>
        @if (dados.modo === 'previa') {
          <button mat-stroked-button type="button" (click)="carregar()" [disabled]="carregando()">
            <mat-icon>refresh</mat-icon> Atualizar
          </button>
        }
      </div>
      @if (dados.modo === 'teste') {
        <mat-form-field appearance="outline" class="emails">
          <mat-label>Enviar para</mat-label>
          <input
            matInput
            [(ngModel)]="emails"
            placeholder="voce@exemplo.com, colega@exemplo.com"
            (keyup.enter)="enviar()"
          />
          <mat-hint>Até 5 e-mails, separados por vírgula. O assunto chega com “[Teste]”.</mat-hint>
        </mat-form-field>
      } @else if (previa(); as p) {
        <p class="secundario">Dados de: {{ p.dadosDe }}</p>
        <p><strong>Assunto:</strong> {{ p.assunto }}</p>
        <app-previa-email [html]="p.html" />
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">
        {{ dados.modo === 'teste' ? 'Cancelar' : 'Fechar' }}
      </button>
      @if (dados.modo === 'teste') {
        <button mat-flat-button type="button" (click)="enviar()" [disabled]="carregando()">
          <mat-icon>send</mat-icon> Enviar teste
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .controles {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin: 4px 0 16px;
      mat-form-field {
        flex: 1 1 260px;
      }
    }
    .emails {
      width: 100%;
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
export class PreviaEventoDialog {
  protected readonly dados = inject<DadosPreviaEvento>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<PreviaEventoDialog>);
  private readonly service = inject(EmailsService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly previa = signal<Previa | null>(null);
  protected readonly carregando = signal(false);
  protected codigo = '';
  protected emails = '';

  constructor() {
    if (this.dados.modo === 'previa') this.carregar();
  }

  private requisicao() {
    return {
      codigoInscricao: this.codigo.trim() || null,
      assunto: this.dados.conteudo?.assunto ?? null,
      preHeader: this.dados.conteudo?.preHeader ?? null,
      html: this.dados.conteudo?.html ?? null,
    };
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.service
      .previaEvento(this.dados.eventoId, this.dados.finalidade, this.requisicao())
      .subscribe({
        next: (p) => {
          this.previa.set(p);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }

  protected enviar(): void {
    const lista = this.emails
      .split(/[,;\s]+/)
      .map((e) => e.trim())
      .filter(Boolean);
    if (!lista.length) {
      this.notificacao.aviso('Informe ao menos um e-mail.');
      return;
    }
    this.carregando.set(true);
    this.service
      .testeEvento(this.dados.eventoId, this.dados.finalidade, {
        ...this.requisicao(),
        emails: lista,
      })
      .subscribe({
        next: (r) => {
          this.carregando.set(false);
          this.notificacao.sucesso(
            `Teste colocado na fila para ${r.enviadosPara.join(', ')} (dados de ${r.dadosDe}).`,
          );
          this.ref.close(true);
        },
        error: () => this.carregando.set(false),
      });
  }
}
