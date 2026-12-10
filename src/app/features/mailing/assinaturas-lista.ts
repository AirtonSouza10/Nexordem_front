import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { Assinatura, AssinaturaRequest } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, EmptyState, PageHeader, StatusBadge } from '../../shared/ui';
import { PreviaEmail } from '../emails/previa-email';
import { MailingService } from './mailing.service';

/** Documento minimo para mostrar a assinatura no iframe isolado. */
export function documentoAssinatura(html: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:16px;background:#ffffff;">${html}</body></html>`;
}

/** Assinaturas da unidade e as pessoais do usuario: criar, editar, marcar a padrao, duplicar e excluir. */
@Component({
  selector: 'app-assinaturas-lista',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTooltipModule,
    PageHeader,
    EmptyState,
    StatusBadge,
    PreviaEmail,
  ],
  template: `
    <app-page-header
      titulo="Assinaturas"
      subtitulo="Assinaturas para o bloco “Assinatura” do editor. A padrão já vem selecionada. Alterar uma assinatura não muda e-mails já montados ou enviados."
    >
      <a mat-flat-button acoes routerLink="/mailing/assinaturas/nova"
        ><mat-icon>add</mat-icon> Nova assinatura</a
      >
    </app-page-header>

    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    @if (!carregando() && !assinaturas().length) {
      <app-empty-state
        icone="signature"
        titulo="Nenhuma assinatura"
        descricao="Crie a sua assinatura com nome, cargo, contatos, foto e redes sociais."
      >
        <a mat-flat-button routerLink="/mailing/assinaturas/nova">Criar assinatura</a>
      </app-empty-state>
    }
    @for (grupo of grupos(); track grupo.titulo) {
      @if (grupo.itens.length) {
        <h2 class="grupo">{{ grupo.titulo }}</h2>
        <ul class="grade">
          @for (a of grupo.itens; track a.id) {
            <li class="cartao">
              <app-previa-email class="previa" [html]="documento(a)" />
              <div class="rodape">
                <div class="info">
                  <span class="nome">{{ a.nome }}</span>
                  <span class="selos">
                    <app-status-badge
                      [status]="a.daUnidade ? 'UNIDADE' : 'PESSOAL'"
                      [rotulo]="a.daUnidade ? 'Da unidade' : 'Pessoal'"
                      [tom]="a.daUnidade ? 'info' : 'neutro'"
                    />
                    @if (a.padrao) {
                      <app-status-badge status="PADRAO" rotulo="Padrão" tom="destaque" />
                    }
                  </span>
                </div>
                <div class="acoes">
                  @if (a.podeEditar) {
                    <a
                      mat-icon-button
                      [routerLink]="['/mailing/assinaturas', a.id]"
                      matTooltip="Editar"
                      aria-label="Editar"
                      ><mat-icon>edit</mat-icon></a
                    >
                  }
                  <button
                    mat-icon-button
                    type="button"
                    [matMenuTriggerFor]="menu"
                    aria-label="Mais ações"
                  >
                    <mat-icon>more_vert</mat-icon>
                  </button>
                  <mat-menu #menu="matMenu">
                    @if (a.podeEditar && !a.padrao) {
                      <button mat-menu-item type="button" (click)="tornarPadrao(a)">
                        <mat-icon>star</mat-icon> Tornar padrão
                      </button>
                    }
                    <button mat-menu-item type="button" (click)="duplicar(a)">
                      <mat-icon>content_copy</mat-icon> Duplicar como pessoal
                    </button>
                    @if (a.podeEditar) {
                      <button mat-menu-item type="button" (click)="excluir(a)">
                        <mat-icon>delete</mat-icon> Excluir
                      </button>
                    }
                  </mat-menu>
                </div>
              </div>
            </li>
          }
        </ul>
      }
    }
  `,
  styles: `
    .grupo {
      font-size: var(--nx-text-md, 16px);
      font-weight: 600;
      margin: var(--nx-space-5, 20px) 0 var(--nx-space-3, 12px);
    }
    .grade {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 16px;
    }
    .cartao {
      display: flex;
      flex-direction: column;
      background: var(--nx-surface, var(--nx-neutral-0));
      border: 1px solid var(--nx-border, var(--nx-neutral-200));
      border-radius: 12px;
      overflow: hidden;
    }
    .previa {
      --altura: 210px;
      padding: 8px;
    }
    .rodape {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 8px 8px 16px;
    }
    .info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .nome {
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .selos {
      display: flex;
      gap: 6px;
    }
    .acoes {
      display: flex;
    }
  `,
})
export class AssinaturasLista {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);

  protected readonly assinaturas = signal<Assinatura[]>([]);
  protected readonly carregando = signal(false);
  protected readonly grupos = computed(() => [
    { titulo: 'Minhas assinaturas', itens: this.assinaturas().filter((a) => !a.daUnidade) },
    { titulo: 'Assinaturas da unidade', itens: this.assinaturas().filter((a) => a.daUnidade) },
  ]);

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) untracked(() => this.carregar());
    });
  }

  private carregar(): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.carregando.set(true);
    this.service.assinaturas(id).subscribe({
      next: (l) => {
        this.assinaturas.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected documento(a: Assinatura): string {
    return documentoAssinatura(a.html);
  }

  private requisicao(a: Assinatura, mudar: Partial<AssinaturaRequest>): AssinaturaRequest {
    return {
      unidadeId: a.unidadeId,
      nome: a.nome,
      daUnidade: a.daUnidade,
      padrao: a.padrao,
      conteudo: a.conteudo,
      ...mudar,
    };
  }

  protected tornarPadrao(a: Assinatura): void {
    this.service.atualizarAssinatura(a.id, this.requisicao(a, { padrao: true })).subscribe(() => {
      this.notificacao.sucesso(`“${a.nome}” agora é a padrão.`);
      this.carregar();
    });
  }

  protected duplicar(a: Assinatura): void {
    const nome = `${a.nome} (cópia)`.slice(0, 80);
    this.service
      .criarAssinatura(this.requisicao(a, { nome, daUnidade: false, padrao: false }))
      .subscribe((nova) => {
        this.notificacao.sucesso('Assinatura duplicada.');
        this.router.navigate(['/mailing/assinaturas', nova.id]);
      });
  }

  protected excluir(a: Assinatura): void {
    confirmar(this.dialog, {
      titulo: `Excluir “${a.nome}”?`,
      mensagem: 'E-mails que já usam esta assinatura continuam iguais.',
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirAssinatura(a.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Assinatura excluída.');
        this.carregar();
      });
  }
}
