import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import {
  CampanhaResumo,
  ROTULO_STATUS_CAMPANHA,
  StatusCampanha,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, DataTable, FiltroChips, PageHeader, StatusBadge } from '../../shared/ui';
import { MailingService } from './mailing.service';
import { taxaCampanha } from './visao-geral-mailing';

/** Lista das campanhas da unidade, da mais recente para a mais antiga. */
@Component({
  selector: 'app-campanhas-lista',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTooltipModule,
    PageHeader,
    DataTable,
    FiltroChips,
    StatusBadge,
  ],
  template: `
    <app-page-header
      titulo="Campanhas"
      subtitulo="E-mails para categorias, contatos escolhidos ou uma pessoa, na hora ou agendados."
    >
      <a acoes mat-stroked-button routerLink="/mailing/calendario">
        <mat-icon>calendar_month</mat-icon> Calendário
      </a>
      <a acoes mat-stroked-button routerLink="/mailing/templates">
        <mat-icon>dashboard_customize</mat-icon> Templates
      </a>
      <a acoes mat-flat-button routerLink="/mailing/campanhas/nova">
        <mat-icon>add</mat-icon> Nova campanha
      </a>
    </app-page-header>

    <app-data-table
      placeholderBusca="Buscar por nome ou assunto"
      [carregando]="carregando()"
      [total]="total()"
      [pagina]="pagina()"
      [tamanho]="tamanho()"
      tituloVazio="Nenhuma campanha ainda"
      descricaoVazio="Crie a primeira campanha a partir de um template ou de um e-mail em branco."
      (busca)="buscar($event)"
      (paginar)="paginar($event)"
    >
      <ng-container filtros>
        <app-filtro-chips
          [formControl]="status"
          rotulo="Situação"
          rotuloTodos="Todas"
          [opcoes]="opcoesStatus"
        />
      </ng-container>
      <a vazio-acao mat-flat-button routerLink="/mailing/campanhas/nova">
        <mat-icon>add</mat-icon> Nova campanha
      </a>
      <table mat-table [dataSource]="dados()">
        <ng-container matColumnDef="nome">
          <th mat-header-cell *matHeaderCellDef>Campanha</th>
          <td mat-cell *matCellDef="let c">
            <a class="link-nome" [routerLink]="['/mailing/campanhas', c.id]">{{ c.nome }}</a>
            <div class="secundario">{{ c.assunto || 'Sem assunto' }}</div>
          </td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Situação</th>
          <td mat-cell *matCellDef="let c">
            <app-status-badge [status]="c.status" [rotulo]="rotulo[c.status]" />
          </td>
        </ng-container>
        <ng-container matColumnDef="envio">
          <th mat-header-cell *matHeaderCellDef>Envio</th>
          <td mat-cell *matCellDef="let c" class="envio">
            @if (c.iniciadaEm) {
              <span>
                {{ c.totalEnviados | number }} de {{ c.totalDestinatarios | number }} enviados
                @if (c.totalFalhas) {
                  · <span class="falhas">{{ c.totalFalhas | number }} com falha</span>
                }
              </span>
              @if (c.totalEnviados && (c.rastrearAberturas || c.rastrearCliques)) {
                <span class="secundario">
                  Abertura {{ taxa(c.totalAberturas, c.totalEnviados, true) }}
                  @if (c.rastrearCliques) {
                    · cliques {{ taxa(c.totalCliques, c.totalEnviados, true) }}
                  }
                </span>
              }
              <mat-progress-bar
                mode="determinate"
                [value]="progresso(c)"
                [attr.aria-label]="'Progresso: ' + progresso(c) + '%'"
              />
            } @else {
              <span class="secundario">—</span>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="data">
          <th mat-header-cell *matHeaderCellDef>Data</th>
          <td mat-cell *matCellDef="let c">
            @if (c.status === 'AGENDADA') {
              <span matTooltip="Horário de Brasília"
                >Agendada para {{ c.agendadaPara | date: 'dd/MM/yyyy HH:mm' }}</span
              >
            } @else if (c.concluidaEm) {
              {{ c.concluidaEm | date: 'dd/MM/yyyy HH:mm' }}
            } @else if (c.iniciadaEm) {
              Início {{ c.iniciadaEm | date: 'dd/MM/yyyy HH:mm' }}
            } @else {
              Editada {{ c.atualizadoEm | date: 'dd/MM/yyyy HH:mm' }}
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="acoes">
          <th mat-header-cell *matHeaderCellDef class="acoes"></th>
          <td mat-cell *matCellDef="let c" class="acoes">
            <button
              mat-icon-button
              type="button"
              [matMenuTriggerFor]="menu"
              [matMenuTriggerData]="{ c: c }"
              aria-label="Mais ações"
            >
              <mat-icon>more_vert</mat-icon>
            </button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="colunas"></tr>
        <tr mat-row *matRowDef="let row; columns: colunas"></tr>
      </table>
    </app-data-table>

    <mat-menu #menu="matMenu">
      <ng-template matMenuContent let-c="c">
        <a mat-menu-item [routerLink]="['/mailing/campanhas', c.id]">
          <mat-icon>open_in_new</mat-icon> Abrir
        </a>
        <button mat-menu-item type="button" (click)="duplicar(c)">
          <mat-icon>content_copy</mat-icon> Duplicar
        </button>
        @if (c.status === 'RASCUNHO' || (c.status === 'CANCELADA' && !c.iniciadaEm)) {
          <button mat-menu-item type="button" (click)="excluir(c)">
            <mat-icon>delete</mat-icon> Excluir
          </button>
        }
      </ng-template>
    </mat-menu>
  `,
  styleUrl: '../../shared/lista.scss',
  styles: `
    .link-nome {
      font-weight: 600;
      color: var(--nx-navy);
      text-decoration: none;
      &:hover {
        text-decoration: underline;
      }
    }
    .envio {
      min-width: 200px;
      span {
        display: block;
        font-size: 13px;
        margin-bottom: 4px;
      }
      .falhas {
        display: inline;
        color: var(--nx-error-text);
      }
    }
  `,
})
export class CampanhasLista {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);

  protected readonly colunas = ['nome', 'status', 'envio', 'data', 'acoes'];
  protected readonly taxa = taxaCampanha;
  protected readonly rotulo: Record<string, string> = ROTULO_STATUS_CAMPANHA;
  protected readonly opcoesStatus = (Object.keys(ROTULO_STATUS_CAMPANHA) as StatusCampanha[]).map(
    (s) => ({ valor: s, rotulo: ROTULO_STATUS_CAMPANHA[s] }),
  );
  protected readonly status = new FormControl<StatusCampanha | null>(null);

  protected readonly dados = signal<CampanhaResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly tamanho = signal(20);
  protected readonly carregando = signal(false);
  private termo = '';

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) untracked(() => this.carregar());
    });
    this.status.valueChanges.subscribe(() => {
      this.pagina.set(0);
      this.carregar();
    });
  }

  carregar(): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    this.carregando.set(true);
    this.service
      .campanhas({
        unidadeId,
        status: this.status.value,
        termo: this.termo,
        page: this.pagina(),
        size: this.tamanho(),
      })
      .subscribe({
        next: (p) => {
          this.dados.set(p.content);
          this.total.set(p.page.totalElements);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }

  protected progresso(c: CampanhaResumo): number {
    if (!c.totalDestinatarios) return 100;
    return Math.round((100 * (c.totalEnviados + c.totalFalhas)) / c.totalDestinatarios);
  }

  buscar(t: string): void {
    this.termo = t;
    this.pagina.set(0);
    this.carregar();
  }

  paginar(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.tamanho.set(e.pageSize);
    this.carregar();
  }

  protected duplicar(c: CampanhaResumo): void {
    this.service.acaoCampanha(c.id, 'duplicar').subscribe((n) => {
      this.notificacao.sucesso('Campanha duplicada como rascunho.');
      this.router.navigate(['/mailing/campanhas', n.id]);
    });
  }

  protected excluir(c: CampanhaResumo): void {
    confirmar(this.dialog, {
      titulo: 'Excluir campanha',
      mensagem: `Excluir “${c.nome}”? Esta ação não pode ser desfeita.`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirCampanha(c.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Campanha excluída.');
        this.carregar();
      });
  }
}
