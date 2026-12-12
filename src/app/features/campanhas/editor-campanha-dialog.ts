import { Component, inject, OnInit, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom } from 'rxjs';
import { VariavelEmail } from '../../core/models/emails.models';
import { Assinatura, MarcaUnidade } from '../../core/models/mailing.models';
import { paraLista } from '../../core/variaveis/variaveis';
import { VariaveisService } from '../../core/variaveis/variaveis.service';
import { NotificacaoService } from '../../shared/notificacao.service';
import { confirmar } from '../../shared/ui';
import {
  ConteudoEditor,
  DispositivoEditor,
  EmailEditorComponent,
  ImagemEscolhida,
} from '../mailing/email-editor/email-editor';
import { MailingService } from '../mailing/mailing.service';
import { MidiaPickerDialog } from '../mailing/midia-picker-dialog';
import { prepararMjml } from '../mailing/templates-apoio';

export interface DadosEditorCampanha {
  unidadeId: number | null;
  titulo: string;
  /** Estado salvo do editor, ou o MJML de um template de fábrica. */
  conteudoJson: unknown | null;
  mjml: string | null;
}

export interface ResultadoEditorCampanha {
  conteudoJson: ConteudoEditor;
  html: string;
}

/**
 * O editor visual (o mesmo do Mailing) em tela cheia para o conteúdo da campanha do evento: blocos de evento,
 * "Exibir só se…" e rodapé com descadastro. Fecha com o JSON do editor e o HTML compilado.
 */
@Component({
  selector: 'app-editor-campanha-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatTooltipModule,
    EmailEditorComponent,
  ],
  template: `
    <div class="barra">
      <div class="titulo">
        <span class="nome">Conteúdo da campanha</span>
        <span class="status">{{ dados.titulo }}</span>
      </div>
      <div class="grupo">
        <button
          mat-icon-button
          type="button"
          (click)="editor()?.desfazer()"
          [disabled]="!editor()?.podeDesfazer()"
          matTooltip="Desfazer"
          aria-label="Desfazer"
        >
          <mat-icon>undo</mat-icon>
        </button>
        <button
          mat-icon-button
          type="button"
          (click)="editor()?.refazer()"
          [disabled]="!editor()?.podeRefazer()"
          matTooltip="Refazer"
          aria-label="Refazer"
        >
          <mat-icon>redo</mat-icon>
        </button>
        <span class="separador"></span>
        <button
          mat-icon-button
          type="button"
          (click)="dispositivo('desktop')"
          [class.ativo]="editor()?.dispositivoAtual() === 'desktop'"
          matTooltip="Computador"
          aria-label="Ver como no computador"
        >
          <mat-icon>computer</mat-icon>
        </button>
        <button
          mat-icon-button
          type="button"
          (click)="dispositivo('celular')"
          [class.ativo]="editor()?.dispositivoAtual() === 'celular'"
          matTooltip="Celular"
          aria-label="Ver como no celular"
        >
          <mat-icon>smartphone</mat-icon>
        </button>
      </div>
      <span class="espaco"></span>
      <button mat-button type="button" (click)="cancelar()">Cancelar</button>
      <button mat-flat-button type="button" (click)="concluir()" [disabled]="!pronto()">
        <mat-icon>check</mat-icon> Concluir
      </button>
    </div>
    @if (desconhecidas().length) {
      <div class="faixa" role="alert">
        <mat-icon aria-hidden="true">error</mat-icon>
        Variável que não existe nos e-mails do evento: {{ desconhecidas().join(', ') }}
      </div>
    }
    <app-email-editor
      class="editor"
      [escolherImagem]="escolherImagem"
      [variaveis]="variaveis()"
      [toleradas]="toleradas()"
      [assinaturas]="assinaturas()"
      [marca]="marca()"
      [modoEvento]="true"
      [rodapeDescadastro]="true"
      (pronto)="aoFicarPronto()"
      (alterado)="alterado = true"
      (desconhecidas)="desconhecidas.set($event)"
    />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--nx-surface);
    }
    .barra {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 16px;
      border-bottom: 1px solid var(--nx-border);
    }
    .titulo {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .nome {
      font-weight: 600;
    }
    .status {
      font-size: 13px;
      color: var(--nx-text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .grupo {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    .separador {
      width: 1px;
      height: 24px;
      margin: 0 6px;
      background: var(--nx-border);
    }
    .ativo {
      background: color-mix(in srgb, var(--nx-teal-600, #0e7c70) 12%, transparent);
    }
    .espaco {
      flex: 1;
    }
    .faixa {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: #fee4e2;
      color: #b42318;
    }
    .editor {
      flex: 1;
      min-height: 0;
    }
  `,
})
export class EditorCampanhaDialog implements OnInit {
  protected readonly dados = inject<DadosEditorCampanha>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EditorCampanhaDialog, ResultadoEditorCampanha>);
  private readonly dialog = inject(MatDialog);
  private readonly mailing = inject(MailingService);
  private readonly registro = inject(VariaveisService);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly editor = viewChild(EmailEditorComponent);
  protected readonly variaveis = signal<VariavelEmail[]>([]);
  protected readonly toleradas = signal<string[]>([]);
  protected readonly assinaturas = signal<Assinatura[]>([]);
  protected readonly marca = signal<MarcaUnidade | null>(null);
  protected readonly desconhecidas = signal<string[]>([]);
  protected readonly pronto = signal(false);
  protected alterado = false;

  async ngOnInit(): Promise<void> {
    this.ref.disableClose = true;
    const c = await firstValueFrom(this.registro.contexto('EVENTO_INSCRICAO'));
    this.toleradas.set(c.toleradas);
    this.variaveis.set(paraLista(c));
  }

  protected readonly escolherImagem = async (): Promise<ImagemEscolhida | null> => {
    const id = this.dados.unidadeId;
    if (!id) return null;
    const r = await firstValueFrom(
      this.dialog
        .open(MidiaPickerDialog, { data: { unidadeId: id }, width: '880px', maxWidth: '95vw' })
        .afterClosed(),
    );
    return r ?? null;
  };

  protected async aoFicarPronto(): Promise<void> {
    const id = this.dados.unidadeId;
    if (id) {
      // assinaturas e logotipo da unidade (quem só organiza o evento pode não ter acesso ao Mailing)
      this.mailing
        .assinaturas(id)
        .subscribe({ next: (l) => this.assinaturas.set(l), error: () => {} });
      try {
        this.marca.set(await firstValueFrom(this.mailing.marca(id)));
      } catch {
        this.marca.set(null);
      }
    }
    this.editor()?.load(
      (this.dados.conteudoJson as ConteudoEditor | null) ??
        prepararMjml(this.dados.mjml ?? '', this.marca()),
    );
    this.alterado = false;
    this.pronto.set(true);
  }

  protected dispositivo(d: DispositivoEditor): void {
    this.editor()?.dispositivo(d);
  }

  protected concluir(): void {
    const ed = this.editor();
    if (!ed) return;
    ed.conferirVariaveis();
    if (this.desconhecidas().length) {
      this.notificacao.erro('Corrija as variáveis destacadas antes de concluir.');
      return;
    }
    const r = ed.getHtml();
    if (!r.html) {
      this.notificacao.erro('Não foi possível gerar o HTML do e-mail.');
      return;
    }
    this.ref.close({ conteudoJson: ed.getJson(), html: r.html });
  }

  protected cancelar(): void {
    if (!this.alterado) {
      this.ref.close();
      return;
    }
    confirmar(this.dialog, {
      titulo: 'Descartar alterações?',
      mensagem: 'O que foi feito no editor desde que ele abriu será perdido.',
      confirmar: 'Descartar',
      perigo: true,
    }).subscribe((ok) => ok && this.ref.close());
  }
}
