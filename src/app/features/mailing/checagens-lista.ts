import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ChecagemEmail } from '../../core/models/mailing.models';

/** Lista das checagens antes do envio (erros bloqueiam, alertas so avisam). */
@Component({
  selector: 'app-checagens-lista',
  imports: [MatIconModule],
  template: `
    @if (!itens().length) {
      <p class="ok"><mat-icon>check_circle</mat-icon> Nenhum problema encontrado.</p>
    }
    <ul>
      @for (i of itens(); track i.codigo) {
        <li [class]="i.nivel === 'ERRO' ? 'erro' : 'alerta'">
          <mat-icon>{{ i.nivel === 'ERRO' ? 'error' : 'warning' }}</mat-icon>
          <div>
            <strong>{{ i.nivel === 'ERRO' ? 'Bloqueia o envio: ' : '' }}</strong>{{ i.mensagem }}
            @if (i.exemplos.length) {
              <div class="exemplos">{{ i.exemplos.join(' · ') }}</div>
            }
          </div>
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    li {
      display: flex;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      line-height: 1.45;
      mat-icon {
        flex: none;
      }
    }
    .erro {
      background: var(--nx-error-bg);
      color: var(--nx-error-text);
    }
    .alerta {
      background: var(--nx-warning-bg);
      color: var(--nx-warning-text);
    }
    .exemplos {
      font-size: 12px;
      opacity: 0.9;
      word-break: break-all;
    }
    .ok {
      display: flex;
      gap: 8px;
      align-items: center;
      color: var(--nx-teal-700);
      margin: 0;
    }
  `,
})
export class ChecagensLista {
  readonly itens = input.required<ChecagemEmail[]>();
}
