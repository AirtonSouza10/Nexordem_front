import { Component, computed, input } from '@angular/core';

export interface ItemGraficoColunas {
  /** Texto curto no eixo (ex.: "12/03"). */
  rotulo: string;
  valor: number;
  /** Texto da dica ao passar o mouse e para leitores de tela (ex.: "12/03/2026: 8 inscrições"). */
  dica: string;
}

/**
 * Colunas ao longo do tempo, em teal, com linha de base, maior valor marcado e dica ao passar o mouse.
 * Inclui uma tabela oculta para leitores de tela.
 */
@Component({
  selector: 'app-grafico-colunas',
  template: `
    <div class="area" aria-hidden="true">
      <span class="maximo">{{ maximo().toLocaleString('pt-BR') }}</span>
      <div class="colunas">
        @for (i of itens(); track $index) {
          <div class="coluna" tabindex="-1">
            <span class="barra" [style.height.%]="altura(i.valor)"></span>
            <span class="dica">{{ i.dica }}</span>
          </div>
        }
      </div>
      <div class="eixo">
        @for (i of itens(); track $index) {
          <span [class.oculto]="!mostrarRotulo($index)">{{ i.rotulo }}</span>
        }
      </div>
    </div>
    <table class="cdk-visually-hidden">
      <caption>
        {{
          titulo()
        }}
      </caption>
      <tbody>
        @for (i of itens(); track $index) {
          <tr>
            <td>{{ i.dica }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    :host {
      display: block;
    }
    .area {
      position: relative;
      padding-top: var(--nx-space-5);
    }
    .maximo {
      position: absolute;
      top: 0;
      left: 0;
      font-size: var(--nx-text-xs);
      color: var(--nx-text-muted);
      font-variant-numeric: tabular-nums;
    }
    .colunas {
      height: 140px;
      display: flex;
      align-items: flex-end;
      gap: 2px;
      border-top: 1px dashed var(--nx-border);
      border-bottom: 1px solid var(--nx-border-strong);
    }
    .coluna {
      position: relative;
      flex: 1;
      max-width: 40px;
      height: 100%;
      display: flex;
      align-items: flex-end;
      min-width: 4px;
    }
    .barra {
      display: block;
      width: 100%;
      min-height: 2px;
      border-radius: 4px 4px 0 0;
      background: var(--nx-chart-1);
      transition: height var(--nx-duration-slow) var(--nx-ease);
    }
    .dica {
      position: absolute;
      bottom: calc(100% + 6px);
      left: 50%;
      transform: translateX(-50%);
      padding: 4px 8px;
      border-radius: var(--nx-radius-sm);
      background: var(--nx-navy);
      color: var(--nx-text-on-dark);
      font-size: var(--nx-text-xs);
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity var(--nx-duration-fast);
      z-index: 1;
    }
    .coluna:hover {
      .dica {
        opacity: 1;
      }
      .barra {
        background: var(--nx-teal-700);
      }
    }
    .eixo {
      display: flex;
      gap: 2px;
      margin-top: var(--nx-space-1);
      font-size: var(--nx-text-xs);
      color: var(--nx-text-muted);
      span {
        flex: 1;
        max-width: 40px;
        min-width: 4px;
        text-align: center;
        white-space: nowrap;
        overflow: visible;
      }
      .oculto {
        visibility: hidden;
      }
    }
  `,
})
export class GraficoColunas {
  readonly itens = input.required<ItemGraficoColunas[]>();
  readonly titulo = input('Valores');

  protected readonly maximo = computed(() => Math.max(1, ...this.itens().map((i) => i.valor)));

  protected altura(v: number): number {
    return Math.round((v / this.maximo()) * 1000) / 10;
  }

  /** Mostra no maximo ~6 rotulos no eixo para nao embolar. */
  protected mostrarRotulo(i: number): boolean {
    const n = this.itens().length;
    const passo = Math.max(1, Math.ceil(n / 6));
    return i % passo === 0;
  }
}
