import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ROTULO_STATUS_CAMPANHA, VisaoGeralMailing } from '../../core/models/mailing.models';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import {
  EmptyState,
  FiltroChips,
  GraficoBarras,
  GraficoColunas,
  ItemGraficoBarras,
  ItemGraficoColunas,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../shared/ui';
import { MailingService } from './mailing.service';

/** Percentual de uma campanha, ou "—" quando o rastreamento estava desligado. */
export function taxaCampanha(n: number, enviados: number, rastreado: boolean): string {
  if (!rastreado) return '—';
  if (!enviados) return '0%';
  return (Math.round((1000 * n) / enviados) / 10).toLocaleString('pt-BR') + '%';
}

/** Painel do mailing: numeros do periodo, campanhas recentes e agendadas, contatos por categoria. */
@Component({
  selector: 'app-visao-geral-mailing',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    EmptyState,
    FiltroChips,
    GraficoBarras,
    GraficoColunas,
    PageHeader,
    StatCard,
    StatusBadge,
  ],
  template: `
    <app-page-header
      titulo="Visão geral do mailing"
      [subtitulo]="
        'Campanhas e contatos de ' + (unidadeAtual.unidade()?.nome ?? 'sua unidade') + '.'
      "
    >
      <a acoes mat-stroked-button routerLink="/mailing/calendario">
        <mat-icon>calendar_month</mat-icon> Calendário
      </a>
      <a acoes mat-flat-button routerLink="/mailing/campanhas/nova">
        <mat-icon>add</mat-icon> Nova campanha
      </a>
    </app-page-header>

    <app-filtro-chips [formControl]="periodo" rotulo="Período" rotuloTodos="" [opcoes]="periodos" />

    @if (v(); as d) {
      <div class="numeros">
        <app-stat-card
          rotulo="Contatos ativos"
          [valor]="d.contatosAtivos"
          icone="contact_mail"
          tom="navy"
          [legenda]="'+' + (d.novosContatos | number) + ' no período'"
          link="/mailing/contatos"
        />
        <app-stat-card
          rotulo="Campanhas enviadas"
          [valor]="d.campanhasEnviadas"
          icone="campaign"
          tom="teal"
          [legenda]="(d.emailsEnviados | number) + ' e-mails'"
        />
        <app-stat-card
          rotulo="Taxa de abertura"
          [valor]="(d.taxaAbertura | number: '1.0-1') + '%'"
          icone="drafts"
          tom="sucesso"
          legenda="Nas campanhas com rastreamento"
        />
        <app-stat-card
          rotulo="Taxa de cliques"
          [valor]="(d.taxaCliques | number: '1.0-1') + '%'"
          icone="ads_click"
          tom="info"
          legenda="Nas campanhas com rastreamento"
        />
        <app-stat-card
          rotulo="Descadastros"
          [valor]="d.descadastros"
          icone="unsubscribe"
          tom="alerta"
          legenda="No período"
        />
      </div>

      <div class="grade">
        <section class="cartao largo">
          <h2>Contatos no período</h2>
          <app-grafico-colunas
            [itens]="serie()"
            titulo="Novos contatos e descadastros por dia"
            serie="Novos contatos"
            serie2="Descadastros"
          />
        </section>

        <section class="cartao">
          <header>
            <h2>Campanhas recentes</h2>
            <a mat-button routerLink="/mailing/campanhas">Ver todas</a>
          </header>
          @if (d.recentes.length) {
            <ul class="lista">
              @for (c of d.recentes; track c.id) {
                <li>
                  <a [routerLink]="['/mailing/campanhas', c.id]">{{ c.nome }}</a>
                  <app-status-badge [status]="c.status" [rotulo]="rotulo[c.status]" />
                  <span class="meta">
                    {{ c.iniciadaEm | date: 'dd/MM/yyyy' }} · {{ c.enviados | number }} enviados ·
                    abertura
                    {{ taxa(c.aberturas, c.enviados, c.rastrearAberturas || c.rastrearCliques) }} ·
                    cliques {{ taxa(c.cliques, c.enviados, c.rastrearCliques) }}
                  </span>
                </li>
              }
            </ul>
          } @else {
            <app-empty-state compacto icone="campaign" titulo="Nenhuma campanha enviada ainda" />
          }
        </section>

        <section class="cartao">
          <header>
            <h2>Próximas agendadas</h2>
            <a mat-button routerLink="/mailing/calendario">Calendário</a>
          </header>
          @if (d.proximas.length) {
            <ul class="lista">
              @for (c of d.proximas; track c.id) {
                <li class="agendada">
                  <span class="data">
                    <b>{{ c.agendadaPara | date: 'dd' }}</b>
                    {{ c.agendadaPara | date: 'MMM' }}
                  </span>
                  <span>
                    <a [routerLink]="['/mailing/campanhas', c.id]">{{ c.nome }}</a>
                    <span class="meta">
                      {{ c.agendadaPara | date: "EEEE, dd/MM 'às' HH:mm" }}
                    </span>
                  </span>
                </li>
              }
            </ul>
          } @else {
            <app-empty-state compacto icone="event" titulo="Nada agendado" />
          }
        </section>

        <section class="cartao largo">
          <h2>Contatos ativos por categoria</h2>
          <app-grafico-barras
            [itens]="categorias()"
            serie="Ativos"
            serie2="Novos no período"
            vazio="Nenhuma categoria criada."
          />
        </section>
      </div>
    }
  `,
  styles: `
    .numeros {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
      margin: var(--nx-space-4) 0;
    }
    .grade {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .largo {
      grid-column: 1 / -1;
    }
    .cartao {
      padding: var(--nx-space-4);
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      background: var(--nx-surface);
      min-width: 0;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    h2 {
      margin: 0 0 var(--nx-space-3);
      font-size: 17px;
      color: var(--nx-navy);
    }
    header h2 {
      margin: 0;
    }
    .lista {
      list-style: none;
      margin: 8px 0 0;
      padding: 0;
    }
    .lista li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 10px;
      padding: 10px 0;
      border-bottom: 1px solid var(--nx-border);
    }
    .lista li:last-child {
      border-bottom: 0;
    }
    .lista a {
      font-weight: 600;
    }
    .meta {
      display: block;
      width: 100%;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .agendada {
      flex-wrap: nowrap !important;
    }
    .data {
      flex: none;
      width: 48px;
      padding: 4px 0;
      border-radius: 8px;
      background: var(--nx-navy);
      color: #fff;
      text-align: center;
      font-size: 12px;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .data b {
      display: block;
      font-size: 18px;
    }
    @media (max-width: 899.98px) {
      .grade {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class VisaoGeralMailingPagina {
  private readonly service = inject(MailingService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly rotulo: Record<string, string> = ROTULO_STATUS_CAMPANHA;
  protected readonly taxa = taxaCampanha;
  protected readonly periodos = [
    { valor: 7, rotulo: '7 dias' },
    { valor: 30, rotulo: '30 dias' },
    { valor: 90, rotulo: '90 dias' },
  ];
  protected readonly periodo = new FormControl<number>(30, { nonNullable: true });
  private readonly dias = signal(30);
  protected readonly v = signal<VisaoGeralMailing | null>(null);

  protected readonly serie = computed<ItemGraficoColunas[]>(() =>
    (this.v()?.serie ?? []).map((d) => {
      const [, m, dia] = d.dia.split('-');
      return {
        rotulo: `${dia}/${m}`,
        valor: d.novos,
        valor2: d.descadastros,
        dica: `${dia}/${m}: ${d.novos} novos, ${d.descadastros} descadastros`,
      };
    }),
  );
  protected readonly categorias = computed<ItemGraficoBarras[]>(() =>
    (this.v()?.categorias ?? []).map((c) => ({ rotulo: c.nome, valor: c.ativos, valor2: c.novos })),
  );

  constructor() {
    this.periodo.valueChanges.subscribe((d) => this.dias.set(d ?? 30));
    effect(() => {
      const unidade = this.unidadeAtual.id();
      const dias = this.dias();
      if (unidade)
        untracked(() => this.service.visaoGeral(unidade, dias).subscribe((v) => this.v.set(v)));
    });
  }
}
