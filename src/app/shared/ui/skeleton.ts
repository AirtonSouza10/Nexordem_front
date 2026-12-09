import { Component, computed, input } from '@angular/core';

/**
 * Placeholder de carregamento.
 * <app-skeleton tipo="tabela" [linhas]="5" />  <app-skeleton tipo="cards" [linhas]="4" />  <app-skeleton />
 */
@Component({
  selector: 'app-skeleton',
  host: { '[class]': '"tipo-" + tipo()', 'aria-busy': 'true', 'aria-label': 'Carregando' },
  template: `
    @switch (tipo()) {
      @case ('tabela') {
        @for (l of indices(); track l) {
          <div class="linha-tabela">
            <span class="osso curto"></span><span class="osso"></span
            ><span class="osso medio"></span>
          </div>
        }
      }
      @case ('cards') {
        @for (l of indices(); track l) {
          <div class="card">
            <span class="osso pequeno"></span><span class="osso grande"></span>
          </div>
        }
      }
      @default {
        @for (l of indices(); track l) {
          <span class="osso" [style.width.%]="$last && linhas() > 1 ? 60 : 100"></span>
        }
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--nx-space-3);
    }
    :host(.tipo-cards) {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: var(--nx-space-4);
    }
    .osso {
      display: block;
      height: 14px;
      border-radius: var(--nx-radius-sm);
      background: linear-gradient(
        90deg,
        var(--nx-neutral-100) 0%,
        var(--nx-neutral-50) 50%,
        var(--nx-neutral-100) 100%
      );
      background-size: 200% 100%;
      animation: brilho 1.4s ease-in-out infinite;
    }
    .linha-tabela {
      display: grid;
      grid-template-columns: 1fr 2fr 1fr;
      gap: var(--nx-space-6);
      padding: var(--nx-space-3) var(--nx-space-4);
      border-bottom: 1px solid var(--nx-border);
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: var(--nx-space-3);
      padding: var(--nx-space-5);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-surface);
    }
    .pequeno {
      width: 50%;
    }
    .grande {
      height: 28px;
      width: 40%;
    }
    .curto {
      width: 70%;
    }
    .medio {
      width: 50%;
    }
    @keyframes brilho {
      from {
        background-position: 200% 0;
      }
      to {
        background-position: -200% 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .osso {
        animation: none;
      }
    }
  `,
})
export class Skeleton {
  readonly tipo = input<'texto' | 'tabela' | 'cards'>('texto');
  readonly linhas = input(3);
  protected readonly indices = computed(() => Array.from({ length: this.linhas() }, (_, i) => i));
}
