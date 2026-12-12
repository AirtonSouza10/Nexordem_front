import { BreakpointObserver } from '@angular/cdk/layout';
import { DatePipe } from '@angular/common';
import { Location } from '@angular/common';
import {
  Component,
  computed,
  HostListener,
  inject,
  input,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { filter, firstValueFrom, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  EmailEventoTemplate,
  FinalidadeEmailEvento,
  ModeloEmail,
  VariavelEmail,
} from '../../core/models/emails.models';
import { documentoInicial } from './email-editor/editor-config';
import { EmailsService } from '../emails/emails.service';
import { VariaveisService } from '../../core/variaveis/variaveis.service';
import {
  mensagemProblemas,
  nomesAceitos,
  paraLista,
  problemasVariaveis,
} from '../../core/variaveis/variaveis';
import { TrocarModeloDialog } from '../emails/trocar-modelo-dialog';
import { PreviaEventoDialog } from '../emails/previa-evento-dialog';
import { PreviaModeloDialog } from '../emails/previa-modelo-dialog';
import {
  Assinatura,
  Campanha,
  campanhaEditavel,
  EmailEditorRequest,
  MarcaUnidade,
  TemplateMailing,
  TemplateRequest,
} from '../../core/models/mailing.models';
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
import {
  DadosPropriedadesTemplate,
  PropriedadesTemplate,
  TemplatePropriedadesDialog,
} from './template-propriedades-dialog';
import { TemplateVersoesDialog } from './template-versoes-dialog';
import { gerarMiniatura, prepararMjml } from './templates-apoio';
import { VariavelDialog } from './variavel-dialog';

/** Rascunho guardado no navegador (salvamento automatico). */
interface Rascunho {
  conteudo: ConteudoEditor;
  assunto: string;
  preHeader: string;
  salvoEm: string;
  /** Veio de um template no modo conteudo. */
  modoConteudo?: boolean;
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
            [routerLink]="voltarPara()"
            [queryParams]="emCampanha ? { passo: 2 } : emEvento ? { aba: 'emails' } : null"
            matTooltip="Voltar"
            aria-label="Voltar"
          >
            <mat-icon>arrow_back</mat-icon>
          </a>
          <div class="titulo">
            @if (emModelo) {
              <span class="nome">E-mail do evento · {{ modeloAtual()?.nome ?? '…' }}</span>
              <span class="status" aria-live="polite">
                @if (alteradoSemSalvar()) {
                  Alterações não salvas
                } @else if (salvoEm(); as s) {
                  Salvo às {{ s | date: 'HH:mm' }}
                } @else {
                  {{ modeloAtual()?.visual ? 'Sem alterações' : 'Ainda no modelo simples' }}
                }
              </span>
            } @else if (emEvento) {
              <span class="nome">E-mail do evento · {{ templateEvento()?.rotulo ?? '…' }}</span>
              <span class="status" aria-live="polite">
                @if (templateEvento(); as t) {
                  Personalizado para este evento · versão {{ t.versao }} ·
                }
                @if (alteradoSemSalvar()) {
                  Alterações não salvas
                } @else if (salvoEm(); as s) {
                  Salvo às {{ s | date: 'HH:mm' }}
                } @else {
                  Sem alterações
                }
              </span>
            } @else if (emCampanha) {
              <span class="nome">Campanha · {{ campanhaAtual()?.nome ?? '…' }}</span>
              <span class="status" aria-live="polite">
                @if (salvandoCampanha()) {
                  Salvando…
                } @else if (salvoEm(); as s) {
                  Salvo às {{ s | date: 'HH:mm' }}
                } @else {
                  Conteúdo da campanha
                }
              </span>
            } @else if (emTemplate) {
              <span class="nome"
                >{{ emTemplateEvento ? 'E-mail de evento' : 'Template' }} ·
                {{ templateAtual()?.nome ?? 'novo' }}</span
              >
              <span class="status" aria-live="polite">
                @if (templateAtual(); as t) {
                  Versão {{ t.versao }} ·
                }
                @if (alteradoSemSalvar()) {
                  Alterações não salvas
                } @else if (salvoEm(); as s) {
                  Salvo às {{ s | date: 'HH:mm' }}
                } @else {
                  {{ templateAtual() ? 'Sem alterações' : 'Ainda não salvo' }}
                }
              </span>
            } @else {
              <span class="nome">Editor de e-mail</span>
              <span class="status" aria-live="polite">
                {{ unidadeAtual.unidade()?.nome }} ·
                @if (salvoEm(); as s) {
                  Rascunho salvo às {{ s | date: 'HH:mm' }}
                } @else {
                  Rascunho não salvo
                }
              </span>
            }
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
            @if (emTemplate) {
              <button mat-menu-item type="button" (click)="propriedades()">
                <mat-icon>tune</mat-icon> Propriedades do template
              </button>
              <button
                mat-menu-item
                type="button"
                (click)="verVersoes()"
                [disabled]="!templateAtual()"
              >
                <mat-icon>history</mat-icon> Versões anteriores
              </button>
            } @else if (emEvento) {
              <button mat-menu-item type="button" (click)="trocarModeloEvento()">
                <mat-icon>dashboard_customize</mat-icon> Trocar modelo
              </button>
            } @else if (!emModelo) {
              @if (!emCampanha) {
                <a mat-menu-item routerLink="/mailing/templates">
                  <mat-icon>dashboard_customize</mat-icon> Usar um template
                </a>
              }
              @if (gestao) {
                <button mat-menu-item type="button" (click)="salvarComoTemplate()">
                  <mat-icon>bookmark_add</mat-icon> Salvar como template
                </button>
              }
            }
            <button mat-menu-item type="button" (click)="alternarModo()">
              <mat-icon>{{ editor()?.modoConteudo() ? 'lock_open' : 'lock' }}</mat-icon>
              {{ editor()?.modoConteudo() ? 'Mudar para edição livre' : 'Ver no modo conteúdo' }}
            </button>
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
          @if (!emModelo) {
            <button mat-stroked-button type="button" (click)="testar()" [disabled]="!pronto()">
              <mat-icon>send</mat-icon> Testar
            </button>
          }
          @if (emModelo) {
            <button
              mat-flat-button
              type="button"
              (click)="salvarModelo()"
              [disabled]="!pronto() || salvandoTemplate()"
            >
              <mat-icon>save</mat-icon> Salvar e-mail
            </button>
          } @else if (emEvento) {
            <button
              mat-flat-button
              type="button"
              (click)="salvarEvento()"
              [disabled]="!pronto() || salvandoTemplate()"
            >
              <mat-icon>save</mat-icon> Salvar e-mail
            </button>
          } @else if (emTemplate) {
            <button
              mat-flat-button
              type="button"
              (click)="salvarTemplate()"
              [disabled]="!pronto() || salvandoTemplate()"
            >
              <mat-icon>save</mat-icon> Salvar template
            </button>
          } @else if (emCampanha) {
            <button
              mat-flat-button
              type="button"
              (click)="concluirCampanha()"
              [disabled]="!pronto() || salvandoCampanha()"
            >
              <mat-icon>check</mat-icon> Salvar e voltar
            </button>
          } @else {
            <button mat-flat-button type="button" (click)="salvar(true)" [disabled]="!pronto()">
              <mat-icon>save</mat-icon> Salvar
            </button>
          }
        </header>

        @if (emEvento) {
          <div class="faixa-conteudo" role="status">
            <mat-icon>event</mat-icon>
            <span
              >Vale só para este evento. Use as variáveis do participante, da inscrição e do evento.
              O rodapé de descadastro vira um aviso de que o e-mail decorre da inscrição.</span
            >
          </div>
        }
        @if (emModelo) {
          <div class="faixa-conteudo" role="status">
            <mat-icon>event</mat-icon>
            <span
              >E-mail automático dos eventos. O assunto fica no cadastro do modelo; use as variáveis
              do participante e do evento. O rodapé de descadastro vira um aviso de que o e-mail
              decorre da inscrição.</span
            >
          </div>
        } @else {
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
        }

        @if (problemaVariaveis(); as aviso) {
          <div class="faixa-variaveis" role="alert">
            <mat-icon>error</mat-icon>
            <span
              >{{ aviso }} Elas aparecem destacadas em vermelho no e-mail. Corrija ou remova antes
              de salvar.</span
            >
          </div>
        }
        @if (editor()?.modoConteudo()) {
          <div class="faixa-conteudo" role="status">
            <mat-icon>lock</mat-icon>
            <span
              ><strong>Modo conteúdo:</strong> o layout está travado. Troque os textos, imagens e
              links das áreas com contorno tracejado.</span
            >
            <button mat-button type="button" (click)="alternarModo()">
              Mudar para edição livre
            </button>
          </div>
        }
        <app-email-editor
          class="editor"
          [permitirHtml]="superAdmin"
          [escolherImagem]="escolherImagem"
          [variaveis]="variaveis()"
          [toleradas]="toleradas()"
          [assinaturas]="assinaturas()"
          [marca]="marca()"
          [modoEvento]="emModelo || emEvento || emTemplateEvento"
          (pronto)="aoFicarPronto()"
          (alterado)="agendarSalvar()"
          (desconhecidas)="desconhecidasCorpo.set($event)"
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
    .faixa-variaveis {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: var(--nx-danger-50, #fef3f2);
      color: var(--nx-danger-700, #b42318);
      border-bottom: 1px solid var(--nx-danger-200, #fecdca);
      font-size: 14px;
    }
    .pagina {
      display: grid;
      grid-template-rows: auto auto auto minmax(0, 1fr);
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
      grid-row: 4;
    }
    .faixa-conteudo {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 12px;
      background: var(--nx-teal-50, #e8f8f6);
      color: var(--nx-teal-800, #0b5c53);
      border-bottom: 1px solid var(--nx-neutral-200);
      font-size: 13px;
      span {
        flex: 1;
      }
      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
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
  private readonly emails = inject(EmailsService);
  private readonly registro = inject(VariaveisService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  protected readonly superAdmin = this.auth.temPerfil('SUPER_ADMIN');
  protected readonly gestao = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR');

  /** /mailing/templates/:templateId (editar template). */
  readonly templateId = input<string>();
  /** ?template=id: abre o editor com uma copia do template ("Usar"). */
  readonly template = input<string>();
  /** /modelos-email/:modeloId/editor (e-mail automatico dos eventos). */
  readonly modeloId = input<string>();
  protected readonly emModelo = /^\/modelos-email\/\d+\/editor/.test(this.router.url);
  protected readonly modeloAtual = signal<ModeloEmail | null>(null);
  /** /eventos/:eventoId/emails-automaticos/:finalidade/editor (personalizado do evento). */
  readonly eventoId = input<string>();
  readonly finalidade = input<FinalidadeEmailEvento>();
  protected readonly emEvento = /^\/eventos\/\d+\/emails-automaticos\/[A-Z_]+\/editor/.test(
    this.router.url,
  );
  protected readonly templateEvento = signal<EmailEventoTemplate | null>(null);
  /** /mailing/campanhas/:campanhaId/conteudo (conteudo de uma campanha). */
  readonly campanhaId = input<string>();
  /** ?branco=1: a campanha recomeca do documento inicial. */
  readonly branco = input<string>();
  protected readonly emCampanha = /^\/mailing\/campanhas\/\d+\/conteudo/.test(this.router.url);
  protected readonly campanhaAtual = signal<Campanha | null>(null);
  protected readonly salvandoCampanha = signal(false);
  protected readonly voltarPara = computed(() =>
    this.emModelo
      ? ['/modelos-email', this.modeloId()]
      : this.emEvento
        ? ['/eventos', this.eventoId()]
        : this.emCampanha
          ? ['/mailing/campanhas', this.campanhaId()]
          : this.emTemplateEvento
            ? ['/modelos-email']
            : ['/mailing/templates'],
  );
  /** Editando um template (novo ou existente) em vez do rascunho. */
  protected readonly emTemplate = this.router.url.startsWith('/mailing/templates/');
  /** Template de e-mail de evento (automático ou de divulgação), aberto pela galeria dos modelos de e-mail. */
  protected readonly emTemplateEvento =
    this.emTemplate && /[?&]evento=1(&|$)/.test(this.router.url);
  protected readonly templateAtual = signal<TemplateMailing | null>(null);
  protected readonly alteradoSemSalvar = signal(false);
  protected readonly salvandoTemplate = signal(false);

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
  protected readonly toleradas = signal<string[]>([]);
  /** Variaveis desconhecidas no corpo (o editor confere e destaca). */
  protected readonly desconhecidasCorpo = signal<string[]>([]);
  /** Aviso das variaveis que nao existem (corpo, assunto e pre-header); null = tudo certo. */
  protected readonly problemaVariaveis = computed(() => {
    const lista = this.variaveis();
    if (!lista.length) return null;
    const p = problemasVariaveis(
      [this.assunto(), this.preHeader()],
      nomesAceitos(lista, this.toleradas()),
    );
    const desconhecidas = [...new Set([...p.desconhecidas, ...this.desconhecidasCorpo()])];
    return mensagemProblemas({ desconhecidas, formatacoes: p.formatacoes });
  });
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

  @HostListener('window:beforeunload', ['$event'])
  protected aoSair(e: BeforeUnloadEvent): void {
    if ((this.emTemplate || this.emModelo || this.emEvento) && this.alteradoSemSalvar())
      e.preventDefault();
  }

  protected async aoFicarPronto(): Promise<void> {
    void this.carregarVariaveis();
    await this.carregarAssinaturasEMarca();
    const ed = this.editor();
    try {
      if (this.emModelo) {
        await this.carregarModelo();
      } else if (this.emEvento) {
        await this.carregarEvento();
      } else if (this.emCampanha) {
        await this.carregarCampanha();
      } else if (this.emTemplate) {
        const id = Number(this.templateId());
        if (id) {
          const t = await firstValueFrom(this.service.template(id));
          ed?.load(this.conteudoDe(t));
          this.assunto.set(t.assunto ?? '');
          this.preHeader.set(t.preHeader ?? '');
          this.templateAtual.set(t);
        } else {
          ed?.load(null);
        }
      } else if (this.template()) {
        await this.usarTemplate(Number(this.template()));
      } else {
        const r = this.lerRascunho();
        if (r) {
          ed?.load(r.conteudo, !!r.modoConteudo);
          this.assunto.set(r.assunto ?? '');
          this.preHeader.set(r.preHeader ?? '');
          this.salvoEm.set(new Date(r.salvoEm));
        }
      }
    } catch {
      // erro ja avisado pelo interceptor; fica o documento inicial
    }
    this.pronto.set(true);
  }

  /** E-mail de evento: o estado salvo do editor ou o documento inicial da marca. */
  private async carregarModelo(): Promise<void> {
    const id = Number(this.modeloId());
    const [m, v] = await Promise.all([
      firstValueFrom(this.emails.modelo(id)),
      firstValueFrom(this.emails.modeloVisual(id)),
    ]);
    this.modeloAtual.set(m);
    this.assunto.set(m.assunto);
    // primeiro uso: o documento da marca com a saudacao do participante (contato.* nao existe nos eventos)
    this.editor()?.load(
      (v.conteudoJson as ConteudoEditor | null) ??
        documentoInicial().replaceAll('{{contato.primeiroNome', '{{participante.primeiroNome'),
    );
  }

  protected async salvarModelo(): Promise<void> {
    const ed = this.editor();
    const m = this.modeloAtual();
    const html = this.compilar();
    if (!ed || !m || !html || !this.variaveisValidas()) return;
    this.salvandoTemplate.set(true);
    try {
      const r = await firstValueFrom(
        this.emails.salvarModeloVisual(m.id, { conteudoJson: ed.getJson(), html }),
      );
      this.modeloAtual.set(r);
      this.alteradoSemSalvar.set(false);
      this.salvoEm.set(new Date());
      this.notificacao.sucesso('E-mail do evento salvo. Os próximos envios já usam esta versão.');
    } catch {
      // erro avisado pelo interceptor
    } finally {
      this.salvandoTemplate.set(false);
    }
  }

  /** Personalizado do evento (criado pelo "Personalizar para este evento", se ainda nao existe). */
  private async carregarEvento(): Promise<void> {
    const eventoId = Number(this.eventoId());
    const f = this.finalidade()!;
    let t: EmailEventoTemplate;
    try {
      t = await firstValueFrom(this.emails.templateEvento(eventoId, f));
    } catch {
      t = await firstValueFrom(this.emails.personalizar(eventoId, f));
    }
    this.templateEvento.set(t);
    this.assunto.set(t.assunto ?? '');
    this.preHeader.set(t.preHeader ?? '');
    this.editor()?.load(this.conteudoDe(t));
  }

  protected async salvarEvento(): Promise<void> {
    const ed = this.editor();
    const t = this.templateEvento();
    const html = this.compilar();
    if (!ed || !t || !html || !this.variaveisValidas()) return;
    this.salvandoTemplate.set(true);
    try {
      const r = await firstValueFrom(
        this.emails.salvarTemplateEvento(t.eventoId, t.finalidade, {
          assunto: this.assunto() || null,
          preHeader: this.preHeader() || null,
          conteudoJson: ed.getJson(),
          html,
        }),
      );
      this.templateEvento.set(r);
      this.alteradoSemSalvar.set(false);
      this.salvoEm.set(new Date());
      this.notificacao.sucesso('E-mail do evento salvo. Os próximos envios já usam esta versão.');
    } catch {
      // erro avisado pelo interceptor
    } finally {
      this.salvandoTemplate.set(false);
    }
  }

  /** Galeria de modelos: troca o conteúdo do personalizado do evento (o anterior fica nas versões). */
  protected async trocarModeloEvento(): Promise<void> {
    const t = this.templateEvento();
    if (!t) return;
    if (this.alteradoSemSalvar()) {
      const ok = await firstValueFrom(
        confirmar(this.dialog, {
          titulo: 'Descartar alterações?',
          mensagem: 'Há alterações não salvas. Trocar o modelo descarta essas alterações.',
          confirmar: 'Trocar modelo',
          perigo: true,
        }),
      );
      if (!ok) return;
    }
    const ref = this.dialog.open(TrocarModeloDialog, {
      data: { eventoId: t.eventoId, finalidade: t.finalidade, rotulo: t.rotulo },
      width: '880px',
      maxWidth: '96vw',
    });
    const novo = await firstValueFrom(ref.afterClosed());
    if (!novo) return;
    this.templateEvento.set(novo);
    this.assunto.set(novo.assunto ?? '');
    this.preHeader.set(novo.preHeader ?? '');
    this.editor()?.load(this.conteudoDe(novo));
    this.alteradoSemSalvar.set(false);
    this.notificacao.sucesso('Modelo aplicado. Ajuste o que quiser e salve.');
  }

  /** Prévia ou teste do personalizado do evento, com o conteúdo ainda em edição. */
  private abrirEvento(modo: 'previa' | 'teste'): void {
    const t = this.templateEvento();
    const html = this.compilar();
    if (!t || !html) return;
    this.dialog.open(PreviaEventoDialog, {
      data: {
        eventoId: t.eventoId,
        finalidade: t.finalidade,
        rotulo: t.rotulo,
        modo,
        conteudo: { assunto: this.assunto() || null, preHeader: this.preHeader() || null, html },
      },
      width: modo === 'teste' ? '620px' : '960px',
      maxWidth: '96vw',
    });
  }

  /** Conteudo da campanha (ou de um template escolhido no assistente, ou em branco). */
  private async carregarCampanha(): Promise<void> {
    const c = await firstValueFrom(this.service.campanha(Number(this.campanhaId())));
    this.campanhaAtual.set(c);
    if (!campanhaEditavel(c.status)) {
      this.notificacao.aviso('Esta campanha já foi disparada; o conteúdo não pode mais mudar.');
      this.router.navigate(['/mailing/campanhas', c.id]);
      return;
    }
    const ed = this.editor();
    this.assunto.set(c.assunto ?? '');
    this.preHeader.set(c.preHeader ?? '');
    if (this.template()) {
      const t = await firstValueFrom(this.service.template(Number(this.template())));
      ed?.load(this.conteudoDe(t), t.modoEdicao === 'CONTEUDO_APENAS');
      if (!c.assunto) this.assunto.set(t.assunto ?? '');
      if (!c.preHeader) this.preHeader.set(t.preHeader ?? '');
      await this.salvarCampanha(false);
      this.notificacao.sucesso(`Template “${t.nome}” aplicado à campanha.`);
    } else if (this.branco()) {
      ed?.load(null);
      await this.salvarCampanha(false);
    } else if (c.conteudoJson || c.mjml) {
      ed?.load(this.conteudoDe(c));
    } else {
      ed?.load(null);
    }
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  /** Grava conteudo, assunto e pre-header na campanha. */
  private async salvarCampanha(avisar: boolean): Promise<boolean> {
    const ed = this.editor();
    const c = this.campanhaAtual();
    if (!ed || !c) return false;
    const html = this.compilar();
    if (!html) return false;
    this.salvandoCampanha.set(true);
    try {
      const salva = await firstValueFrom(
        this.service.salvarConteudoCampanha(c.id, {
          conteudoJson: ed.getJson(),
          html,
          assunto: this.assunto(),
          preHeader: this.preHeader(),
        }),
      );
      this.campanhaAtual.set(salva);
      this.salvoEm.set(new Date());
      if (avisar) this.notificacao.sucesso('Conteúdo da campanha salvo.');
      return true;
    } catch {
      return false;
    } finally {
      this.salvandoCampanha.set(false);
    }
  }

  protected async concluirCampanha(): Promise<void> {
    clearTimeout(this.espera);
    this.espera = undefined;
    if (await this.salvarCampanha(false)) {
      this.router.navigate(['/mailing/campanhas', this.campanhaId()], {
        queryParams: { passo: 3 },
      });
    }
  }

  /** Conteudo do template para o editor: o estado salvo ou, nos de fabrica, o MJML com o logo da unidade. */
  private conteudoDe(t: { conteudoJson: unknown | null; mjml: string | null }) {
    return (t.conteudoJson as ConteudoEditor | null) ?? prepararMjml(t.mjml ?? '', this.marca());
  }

  /** "Usar": o rascunho vira uma copia do template (no modo do template). */
  private async usarTemplate(id: number): Promise<void> {
    const t = await firstValueFrom(this.service.template(id));
    this.editor()?.load(this.conteudoDe(t), t.modoEdicao === 'CONTEUDO_APENAS');
    this.assunto.set(t.assunto ?? '');
    this.preHeader.set(t.preHeader ?? '');
    this.salvar(false);
    this.router.navigate([], { queryParams: { template: null }, replaceUrl: true });
    this.notificacao.sucesso(`Template “${t.nome}” aberto. Edite e envie um teste.`);
  }

  protected agendarSalvar(): void {
    if (!this.pronto()) return;
    if (this.emTemplate || this.emModelo || this.emEvento) {
      this.alteradoSemSalvar.set(true);
      return;
    }
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.salvar(false), this.emCampanha ? 4000 : ESPERA_SALVAR_MS);
  }

  protected salvar(avisar: boolean): void {
    clearTimeout(this.espera);
    this.espera = undefined;
    if (this.emCampanha) {
      void this.salvarCampanha(avisar);
      return;
    }
    const ed = this.editor();
    const id = this.unidadeId();
    if (!ed || !id || this.emTemplate || this.emModelo || this.emEvento) return;
    const r: Rascunho = {
      modoConteudo: ed.modoConteudo(),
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
    if (this.emEvento) {
      this.abrirEvento('previa');
      return;
    }
    if (this.emModelo) {
      const html = this.compilar();
      if (!html) return;
      this.dialog.open(PreviaModeloDialog, {
        data: { assunto: this.assunto(), corpoHtml: html, unidadeId: this.unidadeId() ?? null },
        width: '960px',
        maxWidth: '96vw',
      });
      return;
    }
    const dados = this.requisicao();
    if (!dados) return;
    this.dialog.open(PreviaEmailDialog, { data: dados, width: '960px', maxWidth: '96vw' });
  }

  protected testar(): void {
    if (this.emEvento) {
      this.abrirEvento('teste');
      return;
    }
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
    // registro central: e-mails dos eventos ou do mailing (com os campos extras dos contatos da unidade)
    const c = await firstValueFrom(
      this.emModelo || this.emEvento || this.emTemplateEvento
        ? this.registro.contexto('EVENTO_INSCRICAO')
        : this.registro.contexto('MAILING_CONTATO', id),
    );
    this.toleradas.set(c.toleradas);
    this.variaveis.set(paraLista(c));
  }

  /** Recusa salvar com variavel desconhecida (o servidor tambem recusa); confere o corpo na hora. */
  private variaveisValidas(): boolean {
    this.editor()?.conferirVariaveis();
    const aviso = this.problemaVariaveis();
    if (aviso) {
      this.notificacao.erro(aviso + ' Corrija antes de salvar.');
      return false;
    }
    return true;
  }

  /** Assinaturas (bloco "Assinatura") e logotipo da unidade (bloco "Logo" e templates de fabrica). */
  private async carregarAssinaturasEMarca(): Promise<void> {
    const id = this.unidadeId();
    if (!id) return;
    this.service.assinaturas(id).subscribe((l) => this.assinaturas.set(l));
    try {
      this.marca.set(await firstValueFrom(this.service.marca(id)));
    } catch {
      this.marca.set(null);
    }
  }

  // ------------------------------ templates ------------------------------

  protected alternarModo(): void {
    const ed = this.editor();
    if (!ed) return;
    if (!ed.modoConteudo()) {
      ed.definirModoConteudo(true);
      return;
    }
    confirmar(this.dialog, {
      titulo: 'Mudar para edição livre?',
      mensagem:
        'Você poderá mover, apagar e incluir blocos e mudar o estilo. Cuidado para não desmontar o layout.',
      confirmar: 'Edição livre',
    })
      .pipe(filter(Boolean))
      .subscribe(() => {
        ed.definirModoConteudo(false);
        this.agendarSalvar();
      });
  }

  private pedirPropriedades(dados: DadosPropriedadesTemplate) {
    return firstValueFrom(
      this.dialog
        .open<TemplatePropriedadesDialog, DadosPropriedadesTemplate, PropriedadesTemplate>(
          TemplatePropriedadesDialog,
          { data: dados, width: '560px', maxWidth: '95vw' },
        )
        .afterClosed(),
    );
  }

  protected async propriedades(): Promise<void> {
    const t = this.templateAtual();
    const p = await this.pedirPropriedades({
      titulo: 'Propriedades do template',
      valores: t ?? undefined,
      confirmar: 'Aplicar',
    });
    if (!p) return;
    if (t) {
      this.templateAtual.set({ ...t, ...p });
      this.alteradoSemSalvar.set(true);
    } else {
      this.propriedadesNovo = p;
      this.alteradoSemSalvar.set(true);
    }
  }

  private propriedadesNovo: PropriedadesTemplate | null = null;

  private montarTemplate(
    p: PropriedadesTemplate,
    unidadeId: number | null,
  ): TemplateRequest | null {
    const ed = this.editor();
    const atual = this.templateAtual();
    const html = this.compilar();
    if (!ed || !html) return null;
    return {
      unidadeId,
      nome: p.nome,
      descricao: p.descricao,
      categoria: p.categoria,
      modoEdicao: p.modoEdicao,
      assunto: this.assunto() || null,
      preHeader: this.preHeader() || null,
      conteudoJson: ed.getJson(),
      mjml: null,
      html,
      // template de evento: continua no mesmo escopo, finalidade e padrao
      escopo: atual?.escopo,
      finalidade: atual?.finalidade ?? null,
      padrao: atual?.padrao ?? false,
    };
  }

  protected async salvarTemplate(): Promise<void> {
    const unidadeId = this.unidadeId();
    if (!unidadeId || !this.variaveisValidas()) return;
    const atual = this.templateAtual();
    let p: PropriedadesTemplate | null | undefined = atual
      ? {
          nome: atual.nome,
          descricao: atual.descricao,
          categoria: atual.categoria,
          modoEdicao: atual.modoEdicao,
          global: atual.unidadeId === null,
        }
      : this.propriedadesNovo;
    if (!p) {
      p = await this.pedirPropriedades({
        titulo: 'Salvar template',
        permitirGlobal: this.superAdmin,
        confirmar: 'Salvar',
      });
      if (!p) return;
      this.propriedadesNovo = p;
    }
    const destino = atual ? atual.unidadeId : p.global ? null : unidadeId;
    const dados = this.montarTemplate(p, destino);
    if (!dados) return;
    this.salvandoTemplate.set(true);
    try {
      const t = await firstValueFrom(
        atual ? this.service.atualizarTemplate(atual.id, dados) : this.service.criarTemplate(dados),
      );
      this.templateAtual.set(t);
      this.alteradoSemSalvar.set(false);
      this.salvoEm.set(new Date());
      if (!atual) this.location.replaceState(`/mailing/templates/${t.id}`);
      this.notificacao.sucesso(`Template salvo (versão ${t.versao}).`);
      this.atualizarMiniatura(t.id, dados.html);
    } catch {
      // erro avisado pelo interceptor
    } finally {
      this.salvandoTemplate.set(false);
    }
  }

  /** Gera a miniatura da galeria em segundo plano (se falhar, a galeria mostra um icone). */
  private atualizarMiniatura(id: number, html: string): void {
    void gerarMiniatura(html, this.marca()).then((img) => {
      if (img) this.service.enviarMiniatura(id, img).subscribe();
    });
  }

  protected async salvarComoTemplate(): Promise<void> {
    const unidadeId = this.unidadeId();
    if (!unidadeId || !this.variaveisValidas()) return;
    const p = await this.pedirPropriedades({
      titulo: 'Salvar como template',
      permitirGlobal: this.superAdmin,
      valores: { modoEdicao: 'CONTEUDO_APENAS' },
      confirmar: 'Salvar na galeria',
    });
    if (!p) return;
    const dados = this.montarTemplate(p, p.global ? null : unidadeId);
    if (!dados) return;
    this.service.criarTemplate(dados).subscribe((t) => {
      this.notificacao.sucesso(`“${t.nome}” salvo na galeria de templates.`);
      this.atualizarMiniatura(t.id, dados.html);
    });
  }

  protected verVersoes(): void {
    const t = this.templateAtual();
    if (!t) return;
    this.dialog
      .open(TemplateVersoesDialog, {
        data: { templateId: t.id, versaoAtual: t.versao, podeRestaurar: t.podeEditar },
        width: '1040px',
        maxWidth: '96vw',
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((r: TemplateMailing) => {
        this.editor()?.load(this.conteudoDe(r));
        this.templateAtual.set(r);
        this.alteradoSemSalvar.set(false);
        this.notificacao.sucesso(`Versão restaurada. Agora o template está na versão ${r.versao}.`);
        this.atualizarMiniatura(r.id, r.htmlCompilado);
      });
  }
}
