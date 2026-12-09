import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/**
 * Cabecalho padrao de pagina: titulo (fonte display), subtitulo, link de voltar e acoes.
 * O breadcrumb geral fica na topbar; use `voltar` para subtelas.
 *
 * <app-page-header titulo="Pessoas" subtitulo="Cadastro unico">
 *   <button mat-flat-button acoes>Nova pessoa</button>
 * </app-page-header>
 */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    @if (voltar(); as destino) {
      <a class="voltar" [routerLink]="destino">
        <mat-icon aria-hidden="true">arrow_back</mat-icon>{{ rotuloVoltar() }}
      </a>
    }
    <div class="linha">
      <div class="textos">
        <h1 class="nx-display">{{ titulo() }}</h1>
        @if (subtitulo()) {
          <p class="subtitulo">{{ subtitulo() }}</p>
        }
        <ng-content select="[detalhes]" />
      </div>
      <div class="acoes">
        <ng-content select="[acoes]" />
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: var(--nx-space-6);
    }
    .voltar {
      display: inline-flex;
      align-items: center;
      gap: var(--nx-space-1);
      margin-bottom: var(--nx-space-2);
      color: var(--nx-text-muted);
      font-size: var(--nx-text-sm);
      text-decoration: none;
      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
      &:hover {
        color: var(--nx-accent-text);
      }
    }
    .linha {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--nx-space-4);
      flex-wrap: wrap;
    }
    .textos {
      min-width: 0;
    }
    h1 {
      margin: 0;
      font-size: var(--nx-text-3xl);
      font-weight: var(--nx-weight-semibold);
      line-height: var(--nx-leading-tight);
      color: var(--nx-primary);
    }
    .subtitulo {
      margin: var(--nx-space-1) 0 0;
      color: var(--nx-text-muted);
      font-size: var(--nx-text-md);
    }
    .acoes {
      display: flex;
      align-items: center;
      gap: var(--nx-space-3);
      flex-wrap: wrap;
    }
    .acoes:empty {
      display: none;
    }
    @media (max-width: 599.98px) {
      h1 {
        font-size: var(--nx-text-2xl);
      }
    }
  `,
})
export class PageHeader {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string | null>(null);
  readonly voltar = input<string | null>(null);
  readonly rotuloVoltar = input('Voltar');
}
