import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { CalendarioCampanha, ROTULO_STATUS_CAMPANHA } from '../../core/models/mailing.models';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { PageHeader } from '../../shared/ui';
import { MailingService } from './mailing.service';

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export interface DiaCalendario {
  /** "2026-12-15" */
  data: string;
  dia: number;
  doMes: boolean;
  hoje: boolean;
}

function iso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

/** Semanas completas (domingo a sabado) que cobrem o mes; mes de 0 a 11. */
export function semanasDoMes(ano: number, mes: number, hoje = new Date()): DiaCalendario[][] {
  const primeiro = new Date(ano, mes, 1);
  const inicio = new Date(ano, mes, 1 - primeiro.getDay());
  const ultimo = new Date(ano, mes + 1, 0);
  const fim = new Date(ano, mes, ultimo.getDate() + (6 - ultimo.getDay()));
  const semanas: DiaCalendario[][] = [];
  const hojeIso = iso(hoje);
  for (let d = new Date(inicio); d <= fim; d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 0) semanas.push([]);
    semanas[semanas.length - 1].push({
      data: iso(d),
      dia: d.getDate(),
      doMes: d.getMonth() === mes,
      hoje: iso(d) === hojeIso,
    });
  }
  return semanas;
}

/** Calendario mensal das campanhas: agendadas na data marcada, disparadas no dia do envio. */
@Component({
  selector: 'app-calendario-campanhas',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, MatTooltipModule, PageHeader],
  template: `
    <app-page-header
      titulo="Calendário de campanhas"
      subtitulo="Agendadas e já enviadas, mês a mês."
      voltar="/mailing/visao-geral"
      rotuloVoltar="Visão geral"
    >
      <a acoes mat-flat-button routerLink="/mailing/campanhas/nova">
        <mat-icon>add</mat-icon> Nova campanha
      </a>
    </app-page-header>

    <div class="barra">
      <button mat-icon-button type="button" (click)="mudar(-1)" aria-label="Mês anterior">
        <mat-icon>chevron_left</mat-icon>
      </button>
      <h2 aria-live="polite">{{ titulo() }}</h2>
      <button mat-icon-button type="button" (click)="mudar(1)" aria-label="Próximo mês">
        <mat-icon>chevron_right</mat-icon>
      </button>
      <button mat-stroked-button type="button" (click)="irHoje()">Hoje</button>
      <span class="legenda">
        <i class="AGENDADA"></i> Agendada <i class="ENVIADA"></i> Enviada
      </span>
    </div>

    <div class="grade" role="grid" [attr.aria-label]="'Campanhas de ' + titulo()">
      <div class="cabeca" role="row">
        @for (d of semana; track d) {
          <span role="columnheader">{{ d }}</span>
        }
      </div>
      @for (s of semanas(); track $index) {
        <div class="semana" role="row">
          @for (d of s; track d.data) {
            <div class="dia" role="gridcell" [class.fora]="!d.doMes" [class.hoje]="d.hoje">
              <span class="numero">{{ d.dia }}</span>
              @for (c of porDia().get(d.data) ?? []; track c.id) {
                <a
                  class="evento"
                  [class.AGENDADA]="c.status === 'AGENDADA'"
                  [routerLink]="['/mailing/campanhas', c.id]"
                  [matTooltip]="rotulo[c.status] + (c.assunto ? ' · ' + c.assunto : '')"
                >
                  <b>{{ c.data | date: 'HH:mm' }}</b> {{ c.nome }}
                </a>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .barra {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: var(--nx-space-3);
    }
    h2 {
      min-width: 180px;
      margin: 0;
      text-align: center;
      font-size: 18px;
      color: var(--nx-navy);
    }
    .legenda {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .legenda i {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      background: var(--nx-teal-500);
    }
    .legenda i.AGENDADA,
    .evento.AGENDADA {
      background: var(--nx-navy);
    }
    .grade {
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      overflow: hidden;
      background: var(--nx-surface);
    }
    .cabeca,
    .semana {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
    }
    .cabeca span {
      padding: 8px;
      font-size: var(--nx-text-xs);
      font-weight: 600;
      text-transform: uppercase;
      color: var(--nx-text-muted);
      border-bottom: 1px solid var(--nx-border);
    }
    .dia {
      min-height: 104px;
      padding: 6px;
      border-right: 1px solid var(--nx-border);
      border-bottom: 1px solid var(--nx-border);
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .dia:nth-child(7) {
      border-right: 0;
    }
    .fora {
      background: var(--nx-surface-muted);
    }
    .fora .numero {
      color: var(--nx-text-muted);
    }
    .numero {
      font-size: var(--nx-text-sm);
      font-weight: 600;
    }
    .hoje .numero {
      display: inline-grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: var(--nx-teal-500);
      color: #fff;
    }
    .evento {
      display: block;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--nx-teal-500);
      color: #fff;
      font-size: 12px;
      text-decoration: none;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    @media (max-width: 767.98px) {
      .dia {
        min-height: 64px;
        padding: 3px;
      }
      .evento b {
        display: none;
      }
    }
  `,
})
export class CalendarioCampanhas {
  private readonly service = inject(MailingService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly semana = SEMANA;
  protected readonly rotulo: Record<string, string> = ROTULO_STATUS_CAMPANHA;

  protected readonly mes = signal(new Date().getMonth());
  protected readonly ano = signal(new Date().getFullYear());
  protected readonly campanhas = signal<CalendarioCampanha[]>([]);

  protected readonly titulo = computed(() => `${MESES[this.mes()]} de ${this.ano()}`);
  protected readonly semanas = computed(() => semanasDoMes(this.ano(), this.mes()));
  protected readonly porDia = computed(() => {
    const m = new Map<string, CalendarioCampanha[]>();
    for (const c of this.campanhas()) {
      const dia = c.data.slice(0, 10);
      m.set(dia, [...(m.get(dia) ?? []), c]);
    }
    return m;
  });

  constructor() {
    effect(() => {
      const unidade = this.unidadeAtual.id();
      const semanas = this.semanas();
      if (!unidade) return;
      const de = semanas[0][0].data;
      const ultima = semanas[semanas.length - 1];
      const ate = ultima[ultima.length - 1].data;
      untracked(() =>
        this.service.calendario(unidade, de, ate).subscribe((l) => this.campanhas.set(l)),
      );
    });
  }

  protected mudar(delta: number): void {
    const d = new Date(this.ano(), this.mes() + delta, 1);
    this.ano.set(d.getFullYear());
    this.mes.set(d.getMonth());
  }

  protected irHoje(): void {
    const d = new Date();
    this.ano.set(d.getFullYear());
    this.mes.set(d.getMonth());
  }
}
