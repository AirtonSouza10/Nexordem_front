import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TemplateMailing, TemplateVersao } from '../../core/models/mailing.models';
import { EmptyState } from '../../shared/ui';
import { PreviaEmail } from '../emails/previa-email';
import { MailingService } from './mailing.service';

export interface DadosVersoesTemplate {
  templateId: number;
  versaoAtual: number;
  podeRestaurar: boolean;
}

/** Versoes anteriores do template: ver e restaurar. Fecha com o template restaurado. */
@Component({
  selector: 'app-template-versoes-dialog',
  imports: [
    DatePipe,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    EmptyState,
    PreviaEmail,
  ],
  template: `
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>Versões do template</h2>
    <mat-dialog-content>
      @if (!carregando() && !versoes().length) {
        <app-empty-state
          icone="history"
          titulo="Nenhuma versão anterior"
          descricao="A cada vez que você salva uma alteração, a versão anterior fica guardada aqui."
        />
      } @else {
        <div class="layout">
          <ul class="lista" role="listbox" aria-label="Versões">
            <li class="atual">Versão {{ dados.versaoAtual }} · atual</li>
            @for (v of versoes(); track v.versao) {
              <li>
                <button
                  type="button"
                  role="option"
                  [attr.aria-selected]="escolhida()?.versao === v.versao"
                  [class.ativa]="escolhida()?.versao === v.versao"
                  (click)="ver(v.versao)"
                >
                  <strong>Versão {{ v.versao }}</strong>
                  <span
                    >{{ v.criadoEm | date: 'dd/MM/yyyy HH:mm' }}
                    @if (v.criadoPorNome) {
                      · {{ v.criadoPorNome }}
                    }
                  </span>
                </button>
              </li>
            }
          </ul>
          <div class="previa">
            @if (escolhida()?.htmlCompilado; as h) {
              <app-previa-email [html]="h" />
            } @else {
              <p class="dica">Escolha uma versão para ver como era.</p>
            }
          </div>
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Fechar</button>
      @if (dados.podeRestaurar) {
        <button
          mat-flat-button
          type="button"
          [disabled]="!escolhida() || restaurando()"
          (click)="restaurar()"
        >
          <mat-icon>restore</mat-icon> Restaurar esta versão
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: 220px 1fr;
      gap: 16px;
      min-height: 420px;
    }
    .lista {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 60vh;
      overflow: auto;
      button {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        padding: 8px 10px;
        border: 1px solid var(--nx-border);
        border-radius: 8px;
        background: var(--nx-surface);
        font: inherit;
        cursor: pointer;
        span {
          font-size: 12px;
          color: var(--nx-text-muted, var(--nx-slate));
        }
        &.ativa {
          border-color: var(--nx-teal);
          box-shadow: 0 0 0 1px var(--nx-teal);
        }
      }
    }
    .atual {
      font-size: 13px;
      font-weight: 600;
      padding: 4px 2px;
    }
    .previa {
      --altura: 60vh;
    }
    .dica {
      color: var(--nx-text-muted, var(--nx-slate));
    }
  `,
})
export class TemplateVersoesDialog {
  protected readonly dados = inject<DadosVersoesTemplate>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<TemplateVersoesDialog, TemplateMailing>);
  private readonly service = inject(MailingService);

  protected readonly versoes = signal<TemplateVersao[]>([]);
  protected readonly escolhida = signal<TemplateVersao | null>(null);
  protected readonly carregando = signal(true);
  protected readonly restaurando = signal(false);

  constructor() {
    this.service.versoesTemplate(this.dados.templateId).subscribe({
      next: (l) => {
        this.versoes.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected ver(versao: number): void {
    this.service
      .versaoTemplate(this.dados.templateId, versao)
      .subscribe((v) => this.escolhida.set(v));
  }

  protected restaurar(): void {
    const v = this.escolhida();
    if (!v) return;
    this.restaurando.set(true);
    this.service.restaurarVersaoTemplate(this.dados.templateId, v.versao).subscribe({
      next: (t) => this.ref.close(t),
      error: () => this.restaurando.set(false),
    });
  }
}
