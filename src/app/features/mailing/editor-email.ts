import { BreakpointObserver } from '@angular/cdk/layout';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, firstValueFrom, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { VariavelEmail } from '../../core/models/emails.models';
import { Assinatura, EmailEditorRequest, MarcaUnidade } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar } from '../../shared/ui';
import {
  ConteudoEditor,
  DispositivoEditor,
  EmailEditorComponent,
  ImagemEscolhida,
} from './email-editor/email-editor';
import { EnvioTesteDialog } from './envio-teste-dialog';
import { EstiloGlobalDialog } from './estilo-global-dialog';
import { MailingService } from './mailing.service';
import { MidiaPickerDialog } from './midia-picker-dialog';
import { PreviaEmailDialog } from './previa-email-dialog';
import { VariavelDialog } from './variavel-dialog';

/** Rascunho guardado no navegador (salvamento automatico). */
interface Rascunho {
  conteudo: ConteudoEditor;
  assunto: string;
  preHeader: string;
  salvoEm: string;
}

const CHAVE_RASCUNHO = 'nexordem.mailing.rascunho.';
const ESPERA_SALVAR_MS = 1500;

/**
 * Editor de e-mail em tela cheia: blocos a esquerda, e-mail no centro e propriedades a direita; barra com
 * desfazer/refazer, computador/celular, estilo, previa, teste e salvamento automatico do rascunho.
 * (Nas proximas fases o mesmo editor sera usado por templates e campanhas.)
 */
@Component({
  selector: 'app-editor-email',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatMenuModule,
    MatSelectModule,
    MatTooltipModule,
    EmailEditorComponent,
  ],
  template: `
    @if (telaPequena()) {
      <div class="aviso-tela">
        <img src="/assets/brand/nexordem-simbolo-colorido.svg" alt="" width="48" height="48" />
        <h1>O editor precisa de uma tela maior</h1>
        <p>
          Abra o editor de e-mail num computador (tela com pelo menos 1024px de largura). No celular
          você ainda pode ver contatos, listas e relatórios.
        </p>
        <a mat-flat-button routerLink="/mailing/contatos">Voltar ao Mailing</a>
      </div>
    } @else {
      <div class="pagina">
        <header class="barra">
          <a
            mat-icon-button
            routerLink="/mailing/midias"
            matTooltip="Voltar"
            aria-label="Voltar ao Mailing"
          >
            <mat-icon>arrow_back</mat-icon>
          </a>
          <div class="titulo">
            <span class="nome">Editor de e-mail</span>
            <span class="status" aria-live="polite">
              {{ unidadeAtual.unidade()?.nome }} ·
              @if (salvoEm(); as s) {
                Rascunho salvo às {{ s | date: 'HH:mm' }}
              } @else {
                Rascunho não salvo
              }
            </span>
          </div>

          <div class="grupo">
            <button
              mat-icon-button
              type="button"
              (click)="editor()?.desfazer()"
              [disabled]="!editor()?.podeDesfazer()"
              matTooltip="Desfazer (Ctrl+Z)"
              aria-label="Desfazer"
            >
              <mat-icon>undo</mat-icon>
            </button>
            <button
              mat-icon-button
              type="button"
              (click)="editor()?.refazer()"
              [disabled]="!editor()?.podeRefazer()"
              matTooltip="Refazer (Ctrl+Shift+Z)"
              aria-label="Refazer"
            >
              <mat-icon>redo</mat-icon>
            </button>
          </div>

          <mat-button-toggle-group
            class="dispositivo"
            [value]="editor()?.dispositivoAtual() ?? 'desktop'"
            (change)="dispositivo($event.value)"
            aria-label="Visualizar como"
            hideSingleSelectionIndicator
          >
            <mat-button-toggle value="desktop" matTooltip="Computador" aria-label="Computador">
              <mat-icon>computer</mat-icon>
            </mat-button-toggle>
            <mat-button-toggle value="celular" matTooltip="Celular" aria-label="Celular">
              <mat-icon>smartphone</mat-icon>
            </mat-button-toggle>
          </mat-button-toggle-group>

          <span class="espaco"></span>

          <button mat-button type="button" (click)="estilo()" [disabled]="!pronto()">
            <mat-icon>palette</mat-icon> Estilo
          </button>
          <button mat-button type="button" (click)="copiarVariavel()" [disabled]="!pronto()">
            <mat-icon>data_object</mat-icon> Variáveis
          </button>
          <button mat-button type="button" [matMenuTriggerFor]="mais" aria-label="Mais opções">
            <mat-icon>more_horiz</mat-icon>
          </button>
          <mat-menu #mais="matMenu">
            <button mat-menu-item type="button" (click)="recomecar()">
              <mat-icon>restart_alt</mat-icon> Começar do zero
            </button>
            <button mat-menu-item type="button" (click)="baixarHtml()">
              <mat-icon>download</mat-icon> Baixar HTML
            </button>
          </mat-menu>
          <button mat-stroked-button type="button" (click)="previa()" [disabled]="!pronto()">
            <mat-icon>visibility</mat-icon> Prévia
          </button>
          <button mat-stroked-button type="button" (click)="testar()" [disabled]="!pronto()">
            <mat-icon>send</mat-icon> Testar
          </button>
          <button mat-flat-button type="button" (click)="salvar(true)" [disabled]="!pronto()">
            <mat-icon>save</mat-icon> Salvar
          </button>
        </header>

        <div class="envelope">
          <label class="campo assunto">
            <span>Assunto</span>
            <input
              #assuntoInput
              type="text"
              [ngModel]="assunto()"
              (ngModelChange)="assunto.set($event); agendarSalvar()"
              maxlength="250"
              placeholder="Ex.: Novidades da {{ unidadeAtual.unidade()?.nome ?? 'unidade' }}"
            />
            <button
              type="button"
              class="mini"
              (click)="variavelNoAssunto(assuntoInput)"
              matTooltip="Inserir variável no assunto"
              aria-label="Inserir variável no assunto"
            >
              <mat-icon>data_object</mat-icon>
            </button>
            <span class="contador" [class.longo]="assunto().length > 60">{{
              assunto().length
            }}</span>
          </label>
          <label class="campo">
            <span>Pré-header</span>
            <input
              type="text"
              [ngModel]="preHeader()"
              (ngModelChange)="preHeader.set($event); agendarSalvar()"
              maxlength="250"
              placeholder="Texto que aparece ao lado do assunto na caixa de entrada"
            />
          </label>
        </div>

        <app-email-editor
          class="editor"
          [permitirHtml]="superAdmin"
          [escolherImagem]="escolherImagem"
          [variaveis]="variaveis()"
          [assinaturas]="assinaturas()"
          [marca]="marca()"
          (pronto)="aoFicarPronto()"
          (alterado)="agendarSalvar()"
        />
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      height: 100dvh;
      background: var(--nx-neutral-50);
    }
    .pagina {
      display: grid;
      grid-template-rows: auto auto minmax(0, 1fr);
      height: 100%;
    }
    .barra {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: var(--nx-neutral-0);
      border-bottom: 1px solid var(--nx-neutral-200);
    }
    .titulo {
      display: flex;
      flex-direction: column;
      margin-right: 12px;
      .nome {
        font-family: var(--nx-font-display);
        font-weight: 600;
        color: var(--nx-navy);
      }
      .status {
        font-size: 12px;
        color: var(--nx-slate);
      }
    }
    .grupo {
      display: flex;
    }
    .espaco {
      flex: 1;
    }
    .envelope {
      display: grid;
      grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
      gap: 12px;
      padding: 8px 12px;
      background: var(--nx-neutral-0);
      border-bottom: 1px solid var(--nx-neutral-200);
    }
    .campo {
      display: flex;
      align-items: center;
      gap: 8px;
      border: 1px solid var(--nx-neutral-300);
      border-radius: 10px;
      padding: 0 8px 0 12px;
      min-height: 40px;
      &:focus-within {
        border-color: var(--nx-teal);
        box-shadow: 0 0 0 1px var(--nx-teal);
      }
      > span:first-child {
        font-size: 13px;
        font-weight: 600;
        color: var(--nx-slate);
        white-space: nowrap;
      }
      input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        font: inherit;
        background: transparent;
        color: var(--nx-ink);
      }
    }
    .mini {
      display: inline-flex;
      border: 0;
      background: none;
      color: var(--nx-teal-700);
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;
      &:hover {
        background: var(--nx-teal-50);
      }
      mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
    }
    .contador {
      font-size: 12px;
      color: var(--nx-slate);
      &.longo {
        color: var(--nx-warning-text);
        font-weight: 600;
      }
    }
    .editor {
      display: block;
      min-height: 0;
    }
    .aviso-tela {
      max-width: 420px;
      margin: 0 auto;
      padding: 64px 24px;
      text-align: center;
      h1 {
        font-size: 20px;
        color: var(--nx-navy);
      }
      p {
        color: var(--nx-slate);
        line-height: 1.5;
      }
    }
  `,
})
export class EditorEmail implements OnDestroy {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly editor = viewChild(EmailEditorComponent);
  protected readonly telaPequena = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 1023.98px)')
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );
  protected readonly pronto = signal(false);
  protected readonly assunto = signal('');
  protected readonly preHeader = signal('');
  protected readonly salvoEm = signal<Date | null>(null);
  private readonly unidadeId = computed(() => this.unidadeAtual.id());
  protected readonly variaveis = signal<VariavelEmail[]>([]);
  protected readonly assinaturas = signal<Assinatura[]>([]);
  protected readonly marca = signal<MarcaUnidade | null>(null);
  private espera?: ReturnType<typeof setTimeout>;

  // ------------------------------ ganchos do editor ------------------------------

  protected readonly escolherImagem = async (): Promise<ImagemEscolhida | null> => {
    const id = this.unidadeId();
    if (!id) return null;
    const r = await firstValueFrom(
      this.dialog
        .open(MidiaPickerDialog, { data: { unidadeId: id }, width: '880px', maxWidth: '95vw' })
        .afterClosed(),
    );
    return r ?? null;
  };

  protected readonly pedirVariavel = async (): Promise<string | null> => {
    await this.carregarVariaveis();
    const r = await firstValueFrom(
      this.dialog
        .open(VariavelDialog, {
          data: { variaveis: this.variaveis() },
          width: '560px',
          maxWidth: '95vw',
        })
        .afterClosed(),
    );
    return r ?? null;
  };

  // ------------------------------ ciclo ------------------------------

  ngOnDestroy(): void {
    if (this.espera) {
      clearTimeout(this.espera);
      this.salvar(false);
    }
  }

  protected aoFicarPronto(): void {
    void this.carregarVariaveis();
    this.carregarAssinaturasEMarca();
    const r = this.lerRascunho();
    if (r) {
      this.editor()?.load(r.conteudo);
      this.assunto.set(r.assunto ?? '');
      this.preHeader.set(r.preHeader ?? '');
      this.salvoEm.set(new Date(r.salvoEm));
    }
    this.pronto.set(true);
  }

  protected agendarSalvar(): void {
    if (!this.pronto()) return;
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.salvar(false), ESPERA_SALVAR_MS);
  }

  protected salvar(avisar: boolean): void {
    clearTimeout(this.espera);
    this.espera = undefined;
    const ed = this.editor();
    const id = this.unidadeId();
    if (!ed || !id) return;
    const r: Rascunho = {
      conteudo: ed.getJson(),
      assunto: this.assunto(),
      preHeader: this.preHeader(),
      salvoEm: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CHAVE_RASCUNHO + id, JSON.stringify(r));
      this.salvoEm.set(new Date(r.salvoEm));
      if (avisar) this.notificacao.sucesso('Rascunho salvo neste navegador.');
    } catch {
      this.notificacao.erro(
        'Não foi possível salvar o rascunho: o armazenamento do navegador está cheio.',
      );
    }
  }

  private lerRascunho(): Rascunho | null {
    const id = this.unidadeId();
    if (!id) return null;
    try {
      const t = localStorage.getItem(CHAVE_RASCUNHO + id);
      return t ? (JSON.parse(t) as Rascunho) : null;
    } catch {
      return null;
    }
  }

  // ------------------------------ acoes da barra ------------------------------

  protected dispositivo(d: DispositivoEditor): void {
    this.editor()?.dispositivo(d);
  }

  protected estilo(): void {
    const ed = this.editor();
    if (!ed) return;
    this.dialog
      .open(EstiloGlobalDialog, { data: ed.estiloGlobal() })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((e) => ed.aplicarEstiloGlobal(e));
  }

  protected async copiarVariavel(): Promise<void> {
    const v = await this.pedirVariavel();
    if (!v) return;
    try {
      await navigator.clipboard.writeText(v);
      this.notificacao.info(
        `${v} copiada. Cole no texto (Ctrl+V) ou use o seletor "Variável" da barra do texto.`,
      );
    } catch {
      this.notificacao.info(`Use no texto: ${v}`);
    }
  }

  protected async variavelNoAssunto(campo: HTMLInputElement): Promise<void> {
    const inicio = campo.selectionStart ?? this.assunto().length;
    const fim = campo.selectionEnd ?? inicio;
    const v = await this.pedirVariavel();
    if (!v) return;
    const a = this.assunto();
    this.assunto.set((a.slice(0, inicio) + v + a.slice(fim)).slice(0, 250));
    this.agendarSalvar();
    setTimeout(() => {
      campo.focus();
      campo.setSelectionRange(inicio + v.length, inicio + v.length);
    });
  }

  protected recomecar(): void {
    confirmar(this.dialog, {
      titulo: 'Começar do zero?',
      mensagem: 'O conteúdo atual do editor será substituído pelo modelo inicial da marca.',
      confirmar: 'Começar do zero',
      perigo: true,
    })
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.editor()?.load(null);
        this.salvar(false);
      });
  }

  protected baixarHtml(): void {
    const r = this.compilar();
    if (!r) return;
    const url = URL.createObjectURL(new Blob([r], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'email.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  protected previa(): void {
    const dados = this.requisicao();
    if (!dados) return;
    this.dialog.open(PreviaEmailDialog, { data: dados, width: '960px', maxWidth: '96vw' });
  }

  protected testar(): void {
    const dados = this.requisicao();
    if (!dados) return;
    if (!dados.assunto.trim()) {
      this.notificacao.aviso('Preencha o assunto antes de enviar o teste.');
      return;
    }
    this.dialog.open(EnvioTesteDialog, { data: dados, width: '620px', maxWidth: '95vw' });
  }

  private compilar(): string | null {
    const ed = this.editor();
    if (!ed) return null;
    const r = ed.getHtml();
    if (r.erros.length) {
      console.warn('MJML:', r.erros);
    }
    if (!r.html) {
      this.notificacao.erro('Não foi possível gerar o HTML do e-mail.');
      return null;
    }
    return r.html;
  }

  private requisicao(): EmailEditorRequest | null {
    const id = this.unidadeId();
    const html = this.compilar();
    if (!id || !html) return null;
    this.salvar(false);
    return { unidadeId: id, assunto: this.assunto(), preHeader: this.preHeader() || null, html };
  }

  private async carregarVariaveis(): Promise<void> {
    const id = this.unidadeId();
    if (this.variaveis().length || !id) return;
    this.variaveis.set(await firstValueFrom(this.service.variaveis(id)));
  }

  /** Assinaturas (bloco "Assinatura") e logotipo da unidade (bloco "Logo"). */
  private carregarAssinaturasEMarca(): void {
    const id = this.unidadeId();
    if (!id) return;
    this.service.assinaturas(id).subscribe((l) => this.assinaturas.set(l));
    this.service.marca(id).subscribe((m) => this.marca.set(m));
  }
}
