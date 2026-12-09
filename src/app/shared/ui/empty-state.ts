import { booleanAttribute, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Estado vazio: simbolo da marca (ou um icone), titulo, descricao e acao opcional.
 * <app-empty-state titulo="Nenhum evento" descricao="Crie o primeiro evento da unidade.">
 *   <button mat-flat-button>Novo evento</button>
 * </app-empty-state>
 */
@Component({
  selector: 'app-empty-state',
  imports: [MatIconModule],
  host: { '[class.compacto]': 'compacto()' },
  template: `
    @if (icone(); as i) {
      <span class="icone" aria-hidden="true"
        ><mat-icon>{{ i }}</mat-icon></span
      >
    } @else {
      <img
        class="simbolo"
        src="assets/brand/nexordem-simbolo-colorido.svg"
        alt=""
        aria-hidden="true"
      />
    }
    <h2 class="titulo">{{ titulo() }}</h2>
    @if (descricao()) {
      <p class="descricao">{{ descricao() }}</p>
    }
    <div class="acao"><ng-content /></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: var(--nx-space-12) var(--nx-space-6);
    }
    :host(.compacto) {
      padding: var(--nx-space-8) var(--nx-space-4);
      .simbolo {
        width: 40px;
        height: 40px;
      }
    }
    .simbolo {
      width: 64px;
      height: 64px;
      opacity: 0.9;
      margin-bottom: var(--nx-space-4);
    }
    .icone {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      margin-bottom: var(--nx-space-4);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-teal-50);
      color: var(--nx-teal-700);
      mat-icon {
        font-size: 28px;
        width: 28px;
        height: 28px;
      }
    }
    .titulo {
      margin: 0;
      font-size: var(--nx-text-lg);
      font-weight: var(--nx-weight-semibold);
      color: var(--nx-text);
    }
    .descricao {
      max-width: 420px;
      margin: var(--nx-space-2) 0 0;
      color: var(--nx-text-muted);
      font-size: var(--nx-text-sm);
      line-height: var(--nx-leading-normal);
    }
    .acao {
      margin-top: var(--nx-space-5);
    }
    .acao:empty {
      display: none;
    }
  `,
})
export class EmptyState {
  readonly titulo = input.required<string>();
  readonly descricao = input<string | null>(null);
  /** Icone no lugar do simbolo da marca (ex.: 'search_off' para busca sem resultado). */
  readonly icone = input<string | null>(null);
  readonly compacto = input(false, { transform: booleanAttribute });
}
