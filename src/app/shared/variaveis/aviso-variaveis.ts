import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { VariavelEmail } from '../../core/models/emails.models';
import {
  mensagemProblemas,
  nomesAceitos,
  problemasVariaveis,
} from '../../core/variaveis/variaveis';

/**
 * Aviso das variaveis que nao existem no contexto ou com formatacao errada. O servidor recusa o salvamento nesses
 * casos; o aviso mostra o problema antes.
 */
@Component({
  selector: 'app-aviso-variaveis',
  imports: [MatIconModule],
  template: `
    @if (mensagem(); as m) {
      <p class="aviso" role="alert">
        <mat-icon>error</mat-icon>
        <span>{{ m }} Corrija ou remova antes de salvar.</span>
      </p>
    }
  `,
  styles: `
    .aviso {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin: 8px 0;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--nx-danger-50, #fef3f2);
      color: var(--nx-danger-700, #b42318);
      font-size: 14px;
    }
  `,
})
export class AvisoVariaveisComponent {
  readonly textos = input<(string | null | undefined)[]>([]);
  readonly variaveis = input<VariavelEmail[]>([]);
  readonly toleradas = input<string[]>([]);

  protected readonly mensagem = computed(() => {
    const lista = this.variaveis();
    if (!lista.length) return null;
    return mensagemProblemas(
      problemasVariaveis(this.textos(), nomesAceitos(lista, this.toleradas())),
    );
  });
}

/** Mesma conferencia do aviso, para bloquear o salvamento: devolve a mensagem ou null. */
export function conferirVariaveis(
  textos: (string | null | undefined)[],
  variaveis: VariavelEmail[],
  toleradas: string[] = [],
): string | null {
  if (!variaveis.length) return null;
  return mensagemProblemas(problemasVariaveis(textos, nomesAceitos(variaveis, toleradas)));
}
