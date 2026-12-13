import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/** Cabecalho da pagina publica: marca, atalhos das secoes e "Entrar" (ou "Ir para meus sistemas"). */
@Component({
  selector: 'app-landing-topo',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <header class="topo">
      <a class="marca" routerLink="/" aria-label="Nexordem, página inicial">
        <img src="assets/brand/nexordem-horizontal-colorido.svg" alt="Nexordem" />
      </a>
      <nav aria-label="Seções da página">
        <a routerLink="/" fragment="sistemas">Sistemas</a>
        <a routerLink="/" fragment="como-funciona">Como funciona</a>
        <a routerLink="/" fragment="perguntas">Perguntas</a>
        <a routerLink="/" fragment="contato">Contato</a>
      </nav>
      @if (auth.autenticado()) {
        <a mat-flat-button routerLink="/sistemas">
          <mat-icon>grid_view</mat-icon> Ir para meus sistemas
        </a>
      } @else {
        <a mat-flat-button routerLink="/login"> <mat-icon>login</mat-icon> Entrar </a>
      }
    </header>
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: var(--nx-z-sticky);
      display: block;
      background: color-mix(in srgb, var(--nx-surface) 92%, transparent);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--nx-border);
    }
    .topo {
      display: flex;
      align-items: center;
      gap: var(--nx-space-6);
      max-width: 1160px;
      height: 68px;
      margin: 0 auto;
      padding: 0 var(--nx-space-6);
    }
    .marca img {
      display: block;
      height: 30px;
    }
    nav {
      display: flex;
      gap: var(--nx-space-5);
      margin-left: auto;
      a {
        color: var(--nx-text-muted);
        font-size: var(--nx-text-sm);
        font-weight: var(--nx-weight-medium);
        text-decoration: none;
        &:hover {
          color: var(--nx-text);
        }
      }
    }
    @media (max-width: 799.98px) {
      nav {
        display: none;
      }
      .topo {
        justify-content: space-between;
        padding: 0 var(--nx-space-4);
      }
      .marca img {
        height: 26px;
      }
    }
  `,
})
export class LandingTopo {
  protected readonly auth = inject(AuthService);
}
