import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { PreviaEmail } from '../../core/models/emails.models';
import { Contato, EmailEditorRequest, VerificacaoEmail } from '../../core/models/mailing.models';
import { PreviaEmail as PreviaEmailHtml } from '../emails/previa-email';
import { ChecagensLista } from './checagens-lista';
import { MailingService } from './mailing.service';
import { SeletorContato } from './seletor-contato';

/**
 * Pre-visualizacao do e-mail como vai chegar (HTML limpo pelo servidor, variaveis preenchidas com os dados
 * de um contato ou de exemplo), no computador e no celular, com as checagens e a versao texto.
 */
@Component({
  selector: 'app-previa-email-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressBarModule,
    MatTabsModule,
    SeletorContato,
    ChecagensLista,
    PreviaEmailHtml,
  ],
  template: `
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Gerando a prévia" />
    }
    <div class="cabecalho">
      <h2 mat-dialog-title>Pré-visualização</h2>
      <button mat-icon-button mat-dialog-close aria-label="Fechar">
        <mat-icon>close</mat-icon>
      </button>
    </div>
    <mat-dialog-content class="conteudo">
      <div class="controles">
        <app-seletor-contato class="contato" [unidadeId]="dados.unidadeId" [(contato)]="contato" />
        <mat-button-toggle-group
          [value]="largura()"
          (change)="largura.set($event.value)"
          aria-label="Tamanho da tela"
          hideSingleSelectionIndicator
        >
          <mat-button-toggle value="desktop"
            ><mat-icon>computer</mat-icon> Computador</mat-button-toggle
          >
          <mat-button-toggle value="celular"
            ><mat-icon>smartphone</mat-icon> Celular</mat-button-toggle
          >
        </mat-button-toggle-group>
      </div>
      @if (previa(); as p) {
        <div class="envelope">
          <div><span class="rotulo">Assunto</span> {{ p.assunto || '(sem assunto)' }}</div>
          @if (dados.preHeader) {
            <div><span class="rotulo">Pré-header</span> {{ dados.preHeader }}</div>
          }
          <div><span class="rotulo">Dados de</span> {{ p.dadosDe }}</div>
        </div>
      }
      <mat-tab-group animationDuration="0ms" class="abas">
        <mat-tab label="E-mail">
          <div class="moldura" [class.celular]="largura() === 'celular'">
            @if (previa(); as p) {
              <app-previa-email [html]="p.html" />
            }
          </div>
        </mat-tab>
        <mat-tab [label]="rotuloChecagens()">
          @if (verificacao(); as v) {
            <div class="checagens"><app-checagens-lista [itens]="v.itens" /></div>
          }
        </mat-tab>
        <mat-tab label="Versão texto">
          @if (verificacao(); as v) {
            <pre class="texto">{{ v.textoPlano }}</pre>
          }
        </mat-tab>
      </mat-tab-group>
    </mat-dialog-content>
  `,
  styles: `
    .cabecalho {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-right: 12px;
    }
    .conteudo {
      max-height: none;
    }
    .controles {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin-bottom: 12px;
    }
    .contato {
      flex: 1 1 280px;
    }
    .envelope {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 10px 12px;
      background: var(--nx-neutral-25);
      border: 1px solid var(--nx-neutral-100);
      border-radius: 10px;
      margin-bottom: 8px;
    }
    .rotulo {
      display: inline-block;
      min-width: 84px;
      color: var(--nx-slate);
      font-size: 13px;
    }
    .moldura {
      margin: 12px auto 0;
      width: 100%;
      max-width: 760px;
      height: min(58vh, 680px);
      border: 1px solid var(--nx-neutral-200);
      border-radius: 12px;
      overflow: hidden;
      transition: max-width 0.2s;
      &.celular {
        max-width: 380px;
        border-radius: 28px;
        border-width: 8px;
        border-color: var(--nx-navy);
      }
      app-previa-email {
        --altura: 100%;
        height: 100%;
      }
    }
    .checagens {
      padding: 12px 0;
    }
    .texto {
      white-space: pre-wrap;
      font-family: var(--nx-font-mono, monospace);
      font-size: 13px;
      background: var(--nx-neutral-25);
      padding: 12px;
      border-radius: 10px;
      max-height: 60vh;
      overflow: auto;
    }
  `,
})
export class PreviaEmailDialog {
  protected readonly dados = inject<EmailEditorRequest>(MAT_DIALOG_DATA);
  private readonly service = inject(MailingService);
  protected readonly contato = signal<Contato | null>(null);
  protected readonly largura = signal<'desktop' | 'celular'>('desktop');
  protected readonly previa = signal<PreviaEmail | null>(null);
  protected readonly verificacao = signal<VerificacaoEmail | null>(null);
  protected readonly carregando = signal(false);

  constructor() {
    this.service.verificar(this.dados).subscribe((v) => this.verificacao.set(v));
    effect(() => {
      const c = this.contato();
      untracked(() => this.carregar(c?.id ?? null));
    });
  }

  protected rotuloChecagens(): string {
    const v = this.verificacao();
    return v ? `Checagens (${v.itens.length})` : 'Checagens';
  }

  private carregar(contatoId: number | null): void {
    this.carregando.set(true);
    this.service.previa({ ...this.dados, contatoId }).subscribe({
      next: (p) => {
        this.previa.set(p);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }
}
