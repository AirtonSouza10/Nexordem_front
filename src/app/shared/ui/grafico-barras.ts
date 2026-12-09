import { Component, computed, input } from '@angular/core';

export interface ItemGraficoBarras {
  rotulo: string;
  valor: number;
  /** Segunda serie opcional (navy), comparada com a principal (teal). */
  valor2?: number;
}

/**
 * Barras horizontais nas cores da marca: teal na serie principal, navy na secundaria.
 * Cada linha mostra o rotulo e o numero em texto, entao a cor nunca e a unica informacao.
 *
 * <app-grafico-barras [itens]="porCategoria" serie="Inscritos" serie2="Confirmados" />
 */
@Component({
  selector: 'app-grafico-barras',
  template: `
    @if (serie2()) {
      <div class="legenda" aria-hidden="true">
        <span><i class="s1"></i>{{ serie() }}</span>
        <span><i class="s2"></i>{{ serie2() }}</span>
      </div>
    }
    <ul class="linhas">
      @for (i of itens(); track i.rotulo) {
        <li [attr.aria-label]="descricao(i)">
          <span class="rotulo" aria-hidden="true" [title]="i.rotulo">{{ i.rotulo }}</span>
          <span class="barras" aria-hidden="true">
            <span class="trilho"
              ><span class="barra s1" [style.width.%]="largura(i.valor)"></span
            ></span>
            @if (serie2() && i.valor2 !== undefined) {
              <span class="trilho"
                ><span class="barra s2" [style.width.%]="largura(i.valor2)"></span
              ></span>
            }
          </span>
          <span class="numero" aria-hidden="true">
            {{ i.valor.toLocaleString('pt-BR') }}
            @if (serie2() && i.valor2 !== undefined) {
              <small>/ {{ i.valor2.toLocaleString('pt-BR') }}</small>
            }
          </span>
        </li>
      } @empty {
        <li class="vazio">{{ vazio() }}</li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }
    .legenda {
      display: flex;
      gap: var(--nx-space-4);
      margin-bottom: var(--nx-space-3);
      font-size: var(--nx-text-xs);
      color: var(--nx-text-muted);
      span {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      i {
        width: 10px;
        height: 10px;
        border-radius: 2px;
      }
    }
    .linhas {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--nx-space-3);
    }
    li {
      display: grid;
      grid-template-columns: minmax(96px, 34%) 1fr auto;
      align-items: center;
      gap: var(--nx-space-3);
      font-size: var(--nx-text-sm);
    }
    .rotulo {
      color: var(--nx-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .barras {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .trilho {
      display: block;
      height: 10px;
      border-radius: 0 4px 4px 0;
      background: var(--nx-chart-trilho);
    }
    .barra {
      display: block;
      height: 100%;
      min-width: 2px;
      border-radius: 0 4px 4px 0;
      transition: width var(--nx-duration-slow) var(--nx-ease);
    }
    .s1 {
      background: var(--nx-chart-1);
    }
    .s2 {
      background: var(--nx-chart-2);
    }
    .numero {
      min-width: 2.5ch;
      text-align: right;
      font-variant-numeric: tabular-nums;
      font-weight: var(--nx-weight-semibold);
      color: var(--nx-text);
      small {
        font-weight: var(--nx-weight-regular);
        color: var(--nx-text-muted);
      }
    }
    .vazio {
      display: block;
      color: var(--nx-text-muted);
    }
    li:hover .rotulo {
      color: var(--nx-accent-text);
    }
  `,
})
export class GraficoBarras {
  readonly itens = input.required<ItemGraficoBarras[]>();
  readonly serie = input('Total');
  readonly serie2 = input<string | null>(null);
  readonly vazio = input('Nada para mostrar ainda.');

  private readonly maximo = computed(() =>
    Math.max(1, ...this.itens().flatMap((i) => [i.valor, i.valor2 ?? 0])),
  );

  protected largura(v: number): number {
    return Math.round((v / this.maximo()) * 1000) / 10;
  }

  protected descricao(i: ItemGraficoBarras): string {
    const base = `${i.rotulo}: ${this.serie()} ${i.valor}`;
    return this.serie2() && i.valor2 !== undefined ? `${base}, ${this.serie2()} ${i.valor2}` : base;
  }
}
