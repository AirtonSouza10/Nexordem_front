import { Component, computed, input, output } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { VariavelEmail } from '../../core/models/emails.models';

/**
 * Lista das variaveis agrupada como no registro central (Participante, Evento, Inscricao...). Um clique pede a
 * insercao do nome; quem usa decide onde e como inserir.
 */
@Component({
  selector: 'app-lista-variaveis',
  imports: [MatTooltipModule],
  template: `
    @for (g of grupos(); track g.nome) {
      @if (g.nome) {
        <h3 class="grupo">{{ g.nome }}</h3>
      }
      <ul>
        @for (v of g.variaveis; track v.nome) {
          <li>
            <button
              type="button"
              class="variavel"
              (click)="inserir.emit(v.nome)"
              [disabled]="desabilitado()"
              [matTooltip]="v.exemplo ? 'Exemplo: ' + v.exemplo : ''"
            >
              <code>{{ '{{' + v.nome + '}}' }}</code>
              <span>{{ v.descricao }}</span>
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .grupo {
      margin: 12px 0 4px;
      color: var(--nx-slate);
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .variavel {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      width: 100%;
      padding: 6px 8px;
      border: 0;
      border-radius: 8px;
      background: none;
      font: inherit;
      text-align: left;
      cursor: pointer;
      &:hover:not(:disabled) {
        background: var(--nx-teal-50);
      }
      &:disabled {
        cursor: default;
        opacity: 0.6;
      }
      code {
        color: var(--nx-teal-700);
        font-size: 12px;
      }
      span {
        color: var(--nx-slate);
        font-size: 13px;
      }
    }
  `,
})
export class ListaVariaveisComponent {
  readonly variaveis = input<VariavelEmail[]>([]);
  readonly desabilitado = input(false);
  readonly inserir = output<string>();

  protected readonly grupos = computed(() => {
    const r: { nome: string; variaveis: VariavelEmail[] }[] = [];
    for (const v of this.variaveis()) {
      const nome = v.grupo ?? '';
      let g = r.find((x) => x.nome === nome);
      if (!g) r.push((g = { nome, variaveis: [] }));
      g.variaveis.push(v);
    }
    return r;
  });
}
