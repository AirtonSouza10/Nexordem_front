import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Campanha, RelatorioCampanha } from '../../core/models/mailing.models';
import { GraficoColunas, ItemGraficoColunas } from '../../shared/ui';
import { MailingService } from './mailing.service';

/** "12/12 14h" ou "12/12" para o eixo e a dica do grafico. */
export function rotuloPonto(inicio: string, granularidade: 'HORA' | 'DIA'): string {
  const [data, hora] = inicio.split('T');
  const [, mes, dia] = data.split('-');
  return granularidade === 'HORA' ? `${dia}/${mes} ${hora.slice(0, 2)}h` : `${dia}/${mes}`;
}

/** Relatorio de uma campanha disparada: linha do tempo de aberturas e cliques e links mais clicados. */
@Component({
  selector: 'app-campanha-relatorio',
  imports: [DecimalPipe, MatButtonModule, MatIconModule, MatTooltipModule, GraficoColunas],
  template: `
    <section class="cartao">
      <header>
        <h2>Aberturas e cliques</h2>
        <button
          mat-icon-button
          type="button"
          (click)="carregar()"
          matTooltip="Atualizar relatório"
          aria-label="Atualizar relatório"
        >
          <mat-icon>refresh</mat-icon>
        </button>
      </header>
      <p class="secundario explica">
        {{ r()?.granularidade === 'DIA' ? 'Por dia' : 'Por hora, nas primeiras horas' }} · primeira
        abertura e primeiro clique de cada pessoa
      </p>
      @if (!campanha().rastrearAberturas && !campanha().rastrearCliques) {
        <p class="secundario">
          O rastreamento estava desligado nesta campanha: não há dados de aberturas e cliques.
        </p>
      } @else if (r(); as rel) {
        <app-grafico-colunas
          [itens]="pontos()"
          titulo="Aberturas e cliques ao longo do tempo"
          serie="Aberturas"
          [serie2]="rel.rastrearCliques ? 'Cliques' : null"
        />
        @if (!rel.rastrearAberturas) {
          <p class="secundario">
            Aberturas não rastreadas: aparecem só as de quem clicou em algum link.
          </p>
        }
      }
    </section>

    @if (campanha().rastrearCliques && r(); as rel) {
      <section class="cartao">
        <header>
          <h2>Links mais clicados</h2>
          @if (rel.cliquesTotais) {
            <span class="secundario">{{ rel.cliquesTotais | number }} cliques no total</span>
          }
        </header>
        @if (rel.links.length) {
          <ol class="links">
            @for (l of rel.links; track l.id) {
              <li>
                <a [href]="l.url" target="_blank" rel="noopener noreferrer">{{ l.url }}</a>
                <span class="trilho" aria-hidden="true">
                  <span [style.width.%]="(100 * l.cliques) / maiorLink()"></span>
                </span>
                <span class="numero">
                  {{ l.cliques | number }} {{ l.cliques === 1 ? 'clique' : 'cliques' }} ·
                  {{ l.pessoas | number }} {{ l.pessoas === 1 ? 'pessoa' : 'pessoas' }}
                </span>
              </li>
            }
          </ol>
        } @else {
          <p class="secundario">Este e-mail não tem links rastreáveis.</p>
        }
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
      gap: 12px;
      margin-bottom: var(--nx-space-6);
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
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 12px;
      margin-bottom: var(--nx-space-3);
    }
    header button {
      margin-left: auto;
    }
    h2 {
      margin: 0;
      font-size: 17px;
      color: var(--nx-navy);
    }
    .secundario {
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .explica {
      margin: -8px 0 12px;
    }
    .links {
      margin: 0;
      padding-left: 20px;
    }
    .links li {
      margin-bottom: 10px;
    }
    .links a {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .trilho {
      display: block;
      height: 6px;
      margin: 4px 0;
      border-radius: 3px;
      background: var(--nx-chart-trilho);
    }
    .trilho span {
      display: block;
      height: 100%;
      border-radius: 3px;
      background: var(--nx-chart-1);
    }
    .numero {
      font-size: var(--nx-text-xs);
      color: var(--nx-text-muted);
    }
  `,
})
export class CampanhaRelatorio {
  private readonly service = inject(MailingService);
  readonly campanha = input.required<Campanha>();

  protected readonly r = signal<RelatorioCampanha | null>(null);
  protected readonly pontos = computed<ItemGraficoColunas[]>(() => {
    const rel = this.r();
    if (!rel) return [];
    return rel.linhaDoTempo.map((p) => {
      const rotulo = rotuloPonto(p.inicio, rel.granularidade);
      return {
        rotulo,
        valor: p.aberturas,
        valor2: p.cliques,
        dica:
          `${rotulo}: ${p.aberturas} ${p.aberturas === 1 ? 'abertura' : 'aberturas'}` +
          (rel.rastrearCliques ? `, ${p.cliques} ${p.cliques === 1 ? 'clique' : 'cliques'}` : ''),
      };
    });
  });
  protected readonly maiorLink = computed(() =>
    Math.max(1, ...(this.r()?.links.map((l) => l.cliques) ?? [])),
  );

  constructor() {
    // recarrega quando os numeros da campanha mudam (o acompanhamento atualiza durante o envio)
    let chave = '';
    effect(() => {
      const c = this.campanha();
      const nova = `${c.id}:${c.totalEnviados}:${c.totalAberturas}:${c.totalCliques}`;
      if (nova !== chave) {
        chave = nova;
        untracked(() => this.carregar());
      }
    });
  }

  carregar(): void {
    this.service.relatorioCampanha(this.campanha().id).subscribe((r) => this.r.set(r));
  }
}
