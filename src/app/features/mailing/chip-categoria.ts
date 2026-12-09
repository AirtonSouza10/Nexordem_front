import { Component, computed, input } from '@angular/core';
import { corTextoSobre } from '../../core/models/mailing.models';

/** Chip com a cor da categoria: <app-chip-categoria nome="Família" cor="#DB2777" />. */
@Component({
  selector: 'app-chip-categoria',
  template: `<span class="ponto" aria-hidden="true"></span>{{ nome() }}`,
  host: {
    '[style.--cor]': 'cor()',
    '[style.--texto]': 'texto()',
    '[class.cheio]': 'cheio()',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
      padding: 2px 10px;
      border-radius: var(--nx-radius-full);
      font-size: var(--nx-text-xs);
      font-weight: var(--nx-weight-semibold);
      line-height: 20px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: var(--nx-text);
      background: color-mix(in srgb, var(--cor) 14%, transparent);
      border: 1px solid color-mix(in srgb, var(--cor) 35%, transparent);
    }
    .ponto {
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--cor);
    }
    :host(.cheio) {
      background: var(--cor);
      color: var(--texto);
      border-color: transparent;
    }
    :host(.cheio) .ponto {
      display: none;
    }
  `,
})
export class ChipCategoria {
  readonly nome = input.required<string>();
  readonly cor = input('#12A594');
  readonly cheio = input(false);
  protected readonly texto = computed(() => corTextoSobre(this.cor()));
}
