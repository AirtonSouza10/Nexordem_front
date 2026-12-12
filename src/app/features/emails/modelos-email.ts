import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  FinalidadeEmail,
  FinalidadeEmailEvento,
  ModeloEmail,
  NOME_FINALIDADE,
  ROTULO_FINALIDADE_EVENTO,
} from '../../core/models/emails.models';
import { EscopoTemplate, TemplateResumo } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { EmptyState, FiltroChips, PageHeader, StatusBadge } from '../../shared/ui';
import { MailingService } from '../mailing/mailing.service';
import { EmailsService } from './emails.service';
import { MigracaoDialog } from './migracao-dialog';
import { PreviaModeloDialog } from './previa-modelo-dialog';

const ORDEM = Object.keys(ROTULO_FINALIDADE_EVENTO) as FinalidadeEmailEvento[];

/**
 * Modelos dos e-mails dos eventos: a galeria dos templates (de fábrica, do sistema e da unidade), com o que vale
 * em cada e-mail, e os modelos antigos, que o administrador migra para os templates.
 */
@Component({
  selector: 'app-modelos-email',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    PageHeader,
    EmptyState,
    FiltroChips,
    StatusBadge,
  ],
  template: `
    <app-page-header
      titulo="Modelos de e-mail"
      subtitulo="Templates dos e-mails dos eventos. O padrão da unidade vale para todos os eventos dela; cada evento ainda pode personalizar o seu na aba E-mails."
    />

    @if (superAdmin && antigosPendentes()) {
      <div class="faixa" role="status">
        <mat-icon aria-hidden="true">move_up</mat-icon>
        <div>
          <strong>{{ antigosPendentes() }} modelo(s) antigo(s) ainda não migrado(s).</strong>
          <span
            >Veja o relatório antes: ele mostra o que vira template, o que vira padrão e se o e-mail
            sai igual.</span
          >
        </div>
        <button mat-flat-button type="button" (click)="abrirMigracao()">
          Ver relatório e migrar
        </button>
      </div>
    }

    <div class="filtros">
      <app-filtro-chips
        rotulo="Tipo"
        rotuloTodos="Todos"
        [opcoes]="opcoesEscopo"
        [ngModel]="escopo()"
        (ngModelChange)="escopo.set($event)"
      />
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="finalidade">
        <mat-label>E-mail</mat-label>
        <mat-select [ngModel]="finalidade()" (ngModelChange)="finalidade.set($event)">
          <mat-option [value]="null">Todos os e-mails</mat-option>
          @for (f of ordem; track f) {
            <mat-option [value]="f">{{ rotuloFinalidade[f] }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <span class="espaco"></span>
      <mat-slide-toggle [ngModel]="arquivados()" (ngModelChange)="mudarArquivados($event)"
        >Ver arquivados</mat-slide-toggle
      >
    </div>

    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    @if (!carregando() && !filtrados().length) {
      <app-empty-state
        icone="mail"
        [titulo]="arquivados() ? 'Nenhum template arquivado' : 'Nenhum template com este filtro'"
        descricao="Troque o filtro ou use um template de fábrica como base."
      />
    }
    <ul class="grade">
      @for (t of filtrados(); track t.id) {
        <li class="cartao" [class.em-uso]="t.padrao">
          <button
            type="button"
            class="miniatura"
            (click)="visualizar(t)"
            [attr.aria-label]="'Visualizar ' + t.nome"
          >
            @if (t.thumbnailUrl) {
              <img [src]="t.thumbnailUrl" [alt]="'Miniatura de ' + t.nome" loading="lazy" />
            } @else {
              <span class="sem-miniatura"><mat-icon>mail</mat-icon></span>
            }
          </button>
          <div class="info">
            <span class="finalidade-rotulo">{{
              t.escopo === 'EVENTO_DIVULGACAO'
                ? 'Divulgação'
                : t.finalidade
                  ? rotuloFinalidade[t.finalidade]
                  : ''
            }}</span>
            <span class="nome" [title]="t.nome">{{ t.nome }}</span>
            @if (t.descricao) {
              <span class="descricao">{{ t.descricao }}</span>
            }
            <span class="selos">
              @if (t.padrao) {
                <app-status-badge
                  status="PADRAO"
                  [rotulo]="t.unidadeId === null ? 'Padrão do sistema' : 'Padrão da unidade'"
                  tom="sucesso"
                />
              }
              @if (t.sistema) {
                <app-status-badge status="FABRICA" rotulo="De fábrica" tom="destaque" />
              } @else if (t.unidadeId === null) {
                <app-status-badge status="GLOBAL" rotulo="Do sistema" tom="info" />
              } @else {
                <app-status-badge status="UNIDADE" rotulo="Da unidade" tom="neutro" />
              }
              @if (!t.ativo) {
                <app-status-badge status="ARQUIVADO" rotulo="Arquivado" tom="neutro" />
              }
            </span>
          </div>
          <div class="acoes">
            @if (t.podeEditar) {
              <a
                mat-flat-button
                [routerLink]="['/mailing/templates', t.id]"
                [queryParams]="{ evento: 1 }"
                >Editar</a
              >
            } @else if (gestao) {
              <button mat-stroked-button type="button" (click)="usarComoBase(t)">
                Usar como base
              </button>
            }
            <span class="espaco"></span>
            <button
              mat-icon-button
              type="button"
              [matMenuTriggerFor]="menu"
              [attr.aria-label]="'Mais ações de ' + t.nome"
            >
              <mat-icon>more_vert</mat-icon>
            </button>
            <mat-menu #menu="matMenu">
              <button mat-menu-item type="button" (click)="visualizar(t)">
                <mat-icon>visibility</mat-icon> Visualizar
              </button>
              @if (gestao && t.podeEditar) {
                <button mat-menu-item type="button" (click)="usarComoBase(t)">
                  <mat-icon>content_copy</mat-icon> Duplicar
                </button>
              }
              @if (podePadrao(t)) {
                <button mat-menu-item type="button" (click)="padrao(t, !t.padrao)">
                  <mat-icon>{{ t.padrao ? 'star_outline' : 'star' }}</mat-icon>
                  {{
                    t.padrao
                      ? 'Deixar de ser o padrão'
                      : t.unidadeId === null
                        ? 'Usar como padrão do sistema'
                        : 'Usar como padrão da unidade'
                  }}
                </button>
              }
              @if (t.podeEditar) {
                <button mat-menu-item type="button" (click)="arquivar(t)">
                  <mat-icon>{{ t.ativo ? 'archive' : 'unarchive' }}</mat-icon>
                  {{ t.ativo ? 'Arquivar' : 'Desarquivar' }}
                </button>
              }
            </mat-menu>
          </div>
        </li>
      }
    </ul>

    <details class="antigos" [open]="!filtrados().length && !!antigos().length">
      <summary>
        <h2>Modelos antigos</h2>
        <span class="secundario">{{ antigos().length }} · texto simples, antes dos templates</span>
      </summary>
      <p class="secundario">
        Continuam valendo até serem migrados. Depois da migração ficam só para consulta, e a edição
        passa a ser no template.
      </p>
      @if (!superAdmin || !antigosPendentes()) {
        <a mat-stroked-button routerLink="/modelos-email/novo"
          ><mat-icon>add</mat-icon> Novo modelo antigo</a
        >
      }
      <ul class="lista-antigos">
        @for (m of antigos(); track m.id) {
          <li>
            <a class="linha" [routerLink]="['/modelos-email', m.id]" [class.inativo]="!m.ativo">
              <span class="corpo">
                <strong>{{ m.nome }}</strong>
                <span class="secundario"
                  >{{ nomeAntigo[m.finalidade] }} · {{ m.unidadeNome ?? 'Todas as unidades' }} ·
                  alterado em {{ m.atualizadoEm | date: 'dd/MM/yyyy' }}</span
                >
              </span>
              @if (m.migradoEm) {
                <app-status-badge status="MIGRADO" rotulo="Migrado" tom="sucesso" />
              } @else if (!m.ativo) {
                <app-status-badge status="INATIVO" rotulo="Desativado" tom="neutro" />
              }
              <mat-icon aria-hidden="true">chevron_right</mat-icon>
            </a>
          </li>
        }
      </ul>
    </details>
  `,
  styles: `
    .faixa {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      margin-bottom: 16px;
      border-radius: 12px;
      background: #fef3c7;
      color: #78350f;
      div {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
    }
    .filtros {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: var(--nx-space-4, 16px);
    }
    .finalidade {
      min-width: 240px;
    }
    .espaco {
      flex: 1;
    }
    .grade {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 20px;
    }
    .cartao {
      display: flex;
      flex-direction: column;
      background: var(--nx-surface);
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      overflow: hidden;
      &.em-uso {
        border-color: var(--nx-teal-600, #0e7c70);
        box-shadow: 0 0 0 1px var(--nx-teal-600, #0e7c70);
      }
    }
    .miniatura {
      display: block;
      padding: 0;
      border: 0;
      border-bottom: 1px solid var(--nx-border);
      background: var(--nx-neutral-50, #f4f6fa);
      cursor: zoom-in;
      img {
        display: block;
        width: 100%;
        aspect-ratio: 3 / 4;
        object-fit: cover;
        object-position: top;
      }
      &:focus-visible {
        outline: 3px solid var(--nx-teal-600, #0e7c70);
        outline-offset: -3px;
      }
    }
    .sem-miniatura {
      display: grid;
      place-items: center;
      aspect-ratio: 3 / 4;
      color: var(--nx-text-muted);
      mat-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
      }
    }
    .info {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 12px 14px 4px;
      min-width: 0;
    }
    .finalidade-rotulo {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: var(--nx-teal-700, #0b6b61);
    }
    .nome {
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .descricao {
      font-size: 13px;
      color: var(--nx-text-muted);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .selos {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .acoes {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 8px 12px 14px;
      margin-top: auto;
    }
    .antigos {
      margin-top: 32px;
      border-top: 1px solid var(--nx-border);
      padding-top: 16px;
      summary {
        display: flex;
        align-items: baseline;
        gap: 12px;
        cursor: pointer;
        h2 {
          margin: 0;
          font-size: 18px;
        }
      }
    }
    .secundario {
      color: var(--nx-text-muted);
      font-size: 13px;
    }
    .lista-antigos {
      list-style: none;
      padding: 0;
      margin: 12px 0 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .linha {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border: 1px solid var(--nx-border);
      border-radius: 10px;
      color: inherit;
      text-decoration: none;
      background: var(--nx-surface);
      &.inativo {
        opacity: 0.7;
      }
      &:hover {
        box-shadow: var(--nx-shadow-md, 0 4px 16px rgb(0 0 0 / 0.08));
      }
    }
    .corpo {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    @media (max-width: 600px) {
      .faixa {
        flex-direction: column;
        align-items: stretch;
      }
      .finalidade {
        min-width: 0;
        width: 100%;
      }
    }
  `,
})
export class ModelosEmail {
  private readonly emails = inject(EmailsService);
  private readonly mailing = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  private readonly auth = inject(AuthService);
  protected readonly superAdmin = this.auth.temPerfil('SUPER_ADMIN');
  protected readonly gestao = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR');

  protected readonly ordem = ORDEM;
  protected readonly rotuloFinalidade = ROTULO_FINALIDADE_EVENTO;
  protected readonly nomeAntigo: Record<FinalidadeEmail, string> = NOME_FINALIDADE;
  protected readonly opcoesEscopo = [
    { valor: 'EVENTO_TRANSACIONAL', rotulo: 'E-mails automáticos' },
    { valor: 'EVENTO_DIVULGACAO', rotulo: 'Divulgação' },
  ];

  protected readonly templates = signal<TemplateResumo[]>([]);
  protected readonly antigos = signal<ModeloEmail[]>([]);
  protected readonly escopo = signal<EscopoTemplate | null>(null);
  protected readonly finalidade = signal<FinalidadeEmailEvento | null>(null);
  protected readonly arquivados = signal(false);
  protected readonly carregando = signal(false);

  protected readonly antigosPendentes = computed(
    () => this.antigos().filter((m) => !m.migradoEm).length,
  );

  protected readonly filtrados = computed(() => {
    const e = this.escopo();
    const f = this.finalidade();
    return this.templates()
      .filter((t) => !e || t.escopo === e)
      .filter((t) => !f || t.finalidade === f)
      .sort(
        (a, b) =>
          Number(a.escopo === 'EVENTO_DIVULGACAO') - Number(b.escopo === 'EVENTO_DIVULGACAO') ||
          ORDEM.indexOf(a.finalidade!) - ORDEM.indexOf(b.finalidade!) ||
          Number(!!b.padrao) - Number(!!a.padrao) ||
          Number(a.unidadeId === null) - Number(b.unidadeId === null) ||
          a.nome.localeCompare(b.nome),
      );
  });

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) untracked(() => this.carregar());
    });
    this.carregarAntigos();
  }

  private carregar(): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.carregando.set(true);
    forkJoin([
      this.mailing.templates(id, null, this.arquivados(), 'EVENTO_TRANSACIONAL'),
      this.mailing.templates(id, null, this.arquivados(), 'EVENTO_DIVULGACAO'),
    ]).subscribe({
      next: ([a, b]) => {
        this.templates.set([...a, ...b]);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  private carregarAntigos(): void {
    this.emails.modelos().subscribe((l) => this.antigos.set(l));
  }

  protected mudarArquivados(v: boolean): void {
    this.arquivados.set(v);
    this.carregar();
  }

  /** Padrão no nível do template: o da unidade pelos gestores, o do sistema só pelo SUPER_ADMIN. */
  protected podePadrao(t: TemplateResumo): boolean {
    if (t.escopo !== 'EVENTO_TRANSACIONAL' || !t.ativo) return false;
    return t.unidadeId === null ? this.superAdmin : this.gestao;
  }

  protected visualizar(t: TemplateResumo): void {
    this.mailing.template(t.id).subscribe((c) =>
      this.dialog.open(PreviaModeloDialog, {
        data: {
          assunto: c.assunto ?? c.nome,
          corpoHtml: c.htmlCompilado,
          unidadeId: this.unidadeAtual.id() ?? null,
        },
        width: '960px',
        maxWidth: '96vw',
      }),
    );
  }

  /** Copia para a unidade e abre no editor (o de fábrica não muda). */
  protected usarComoBase(t: TemplateResumo): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    this.mailing.duplicarTemplate(t.id, unidadeId).subscribe((novo) => {
      this.notificacao.sucesso('Cópia criada na unidade. Ajuste e salve.');
      this.router.navigate(['/mailing/templates', novo.id], { queryParams: { evento: 1 } });
    });
  }

  protected padrao(t: TemplateResumo, padrao: boolean): void {
    this.mailing.padraoTemplate(t.id, padrao).subscribe(() => {
      this.notificacao.sucesso(
        padrao
          ? `“${t.nome}” passa a valer para ${t.unidadeId === null ? 'o sistema todo' : 'os eventos da unidade'}.`
          : `“${t.nome}” deixou de ser o padrão.`,
      );
      this.carregar();
    });
  }

  protected arquivar(t: TemplateResumo): void {
    this.mailing.arquivarTemplate(t.id, t.ativo).subscribe(() => {
      this.notificacao.sucesso(t.ativo ? 'Template arquivado.' : 'Template de volta à galeria.');
      this.carregar();
    });
  }

  protected abrirMigracao(): void {
    this.dialog
      .open(MigracaoDialog, {
        width: '1080px',
        maxWidth: '96vw',
        maxHeight: '92vh',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .subscribe(() => {
        this.carregarAntigos();
        this.carregar();
      });
  }
}
