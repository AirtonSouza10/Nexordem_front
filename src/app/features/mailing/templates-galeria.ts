import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  CATEGORIAS_TEMPLATE,
  CategoriaTemplate,
  rotuloCategoriaTemplate,
  TemplateResumo,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, EmptyState, FiltroChips, PageHeader, StatusBadge } from '../../shared/ui';
import { MailingService } from './mailing.service';
import { PreviaEmailDialog } from './previa-email-dialog';

/** Galeria de templates: de fabrica, globais e da unidade, com filtro por tipo e arquivados. */
@Component({
  selector: 'app-templates-galeria',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatTooltipModule,
    PageHeader,
    EmptyState,
    FiltroChips,
    StatusBadge,
  ],
  template: `
    <app-page-header
      titulo="Templates"
      subtitulo="Modelos prontos com a identidade visual. Use como estão, trocando textos e imagens, ou duplique e altere à vontade."
    >
      @if (gestao) {
        <a mat-flat-button acoes routerLink="/mailing/templates/novo"
          ><mat-icon>add</mat-icon> Novo template</a
        >
      }
    </app-page-header>

    <div class="filtros">
      <app-filtro-chips
        rotulo="Tipo"
        rotuloTodos="Todos"
        [opcoes]="opcoesCategoria"
        [ngModel]="categoria()"
        (ngModelChange)="categoria.set($event)"
      />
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
        icone="dashboard_customize"
        [titulo]="arquivados() ? 'Nenhum template arquivado' : 'Nenhum template deste tipo'"
        descricao="Escolha outro tipo ou crie um template a partir de um de fábrica."
      />
    }
    <ul class="grade">
      @for (t of filtrados(); track t.id) {
        <li class="cartao">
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
            <span class="nome" [title]="t.nome">{{ t.nome }}</span>
            @if (t.descricao) {
              <span class="descricao">{{ t.descricao }}</span>
            }
            <span class="selos">
              <app-status-badge status="CATEGORIA" [rotulo]="rotulo(t.categoria)" tom="neutro" />
              @if (t.sistema) {
                <app-status-badge status="FABRICA" rotulo="De fábrica" tom="destaque" />
              } @else if (t.unidadeId === null) {
                <app-status-badge status="GLOBAL" rotulo="Global" tom="info" />
              }
              @if (t.modoEdicao === 'CONTEUDO_APENAS') {
                <app-status-badge status="CONTEUDO" rotulo="Só conteúdo" tom="neutro" />
              }
            </span>
          </div>
          <div class="acoes">
            <button mat-flat-button type="button" (click)="usar(t)">Usar</button>
            @if (t.podeEditar) {
              <a mat-stroked-button [routerLink]="['/mailing/templates', t.id]">Editar</a>
            }
            <span class="espaco"></span>
            <button
              mat-icon-button
              type="button"
              [matMenuTriggerFor]="menu"
              aria-label="Mais ações"
            >
              <mat-icon>more_vert</mat-icon>
            </button>
            <mat-menu #menu="matMenu">
              <button mat-menu-item type="button" (click)="visualizar(t)">
                <mat-icon>visibility</mat-icon> Visualizar
              </button>
              @if (gestao) {
                <button mat-menu-item type="button" (click)="duplicar(t)">
                  <mat-icon>content_copy</mat-icon> Duplicar para editar
                </button>
              }
              @if (t.podeEditar) {
                <button mat-menu-item type="button" (click)="arquivar(t)">
                  <mat-icon>{{ t.ativo ? 'archive' : 'unarchive' }}</mat-icon>
                  {{ t.ativo ? 'Arquivar' : 'Desarquivar' }}
                </button>
                <button mat-menu-item type="button" (click)="excluir(t)">
                  <mat-icon>delete</mat-icon> Excluir
                </button>
              }
            </mat-menu>
          </div>
        </li>
      }
    </ul>
  `,
  styles: `
    .filtros {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: var(--nx-space-4, 16px);
    }
    .espaco {
      flex: 1;
    }
    .grade {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 20px;
    }
    .cartao {
      display: flex;
      flex-direction: column;
      background: var(--nx-surface);
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      overflow: hidden;
      transition: box-shadow 0.15s;
      &:hover {
        box-shadow: var(--nx-shadow-md, 0 4px 16px rgb(0 0 0 / 0.08));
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
  `,
})
export class TemplatesGaleria {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly gestao = inject(AuthService).temPerfil('SUPER_ADMIN', 'GESTOR');

  protected readonly opcoesCategoria = CATEGORIAS_TEMPLATE.map((c) => ({
    valor: c.id,
    rotulo: c.rotulo,
  }));
  protected readonly templates = signal<TemplateResumo[]>([]);
  protected readonly categoria = signal<CategoriaTemplate | null>(null);
  protected readonly arquivados = signal(false);
  protected readonly carregando = signal(false);
  protected readonly filtrados = computed(() => {
    const c = this.categoria();
    return this.templates().filter((t) => !c || t.categoria === c);
  });

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) untracked(() => this.carregar());
    });
  }

  private carregar(): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.carregando.set(true);
    this.service.templates(id, null, this.arquivados()).subscribe({
      next: (l) => {
        this.templates.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected rotulo(c: CategoriaTemplate): string {
    return rotuloCategoriaTemplate(c);
  }

  protected mudarArquivados(v: boolean): void {
    this.arquivados.set(v);
    this.carregar();
  }

  /** Abre o editor com uma copia do template (o template em si nao muda). */
  /** "Usar": cria um rascunho de campanha com o conteudo do template e abre o assistente. */
  protected usar(t: TemplateResumo): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    this.service.campanhaDeTemplate(t.id, unidadeId).subscribe((c) => {
      this.notificacao.sucesso(`Campanha criada com o template “${t.nome}”.`);
      this.router.navigate(['/mailing/campanhas', c.id]);
    });
  }

  protected visualizar(t: TemplateResumo): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    this.service.template(t.id).subscribe((c) =>
      this.dialog.open(PreviaEmailDialog, {
        data: {
          unidadeId,
          assunto: c.assunto ?? c.nome,
          preHeader: c.preHeader,
          html: c.htmlCompilado,
        },
        width: '960px',
        maxWidth: '96vw',
      }),
    );
  }

  protected duplicar(t: TemplateResumo): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    this.service.duplicarTemplate(t.id, unidadeId).subscribe((novo) => {
      this.notificacao.sucesso('Template duplicado. Agora é só editar.');
      this.router.navigate(['/mailing/templates', novo.id]);
    });
  }

  protected arquivar(t: TemplateResumo): void {
    this.service.arquivarTemplate(t.id, t.ativo).subscribe(() => {
      this.notificacao.sucesso(t.ativo ? 'Template arquivado.' : 'Template de volta à galeria.');
      this.carregar();
    });
  }

  protected excluir(t: TemplateResumo): void {
    confirmar(this.dialog, {
      titulo: `Excluir “${t.nome}”?`,
      mensagem: 'O template e as versões anteriores serão apagados. E-mails já enviados não mudam.',
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirTemplate(t.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Template excluído.');
        this.carregar();
      });
  }
}
