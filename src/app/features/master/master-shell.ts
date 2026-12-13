import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/** Area do administrador master: fora do shell dos sistemas, com a marca do Nexordem. */
@Component({
  selector: 'app-master-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  template: `
    <a class="pular" href="#conteudo-master">Pular para o conteúdo</a>
    <header class="barra">
      <a class="marca" routerLink="/master" aria-label="Painel master, início">
        <img src="assets/brand/nexordem-horizontal-branco.svg" alt="Nexordem" class="logo" />
        <img src="assets/brand/nexordem-simbolo-branco.svg" alt="Nexordem" class="simbolo" />
        <span class="rotulo">Painel master</span>
      </a>
      <nav aria-label="Painel master">
        <a routerLink="/master/empresas" routerLinkActive="ativo">
          <mat-icon aria-hidden="true">apartment</mat-icon><span>Empresas</span>
        </a>
        <a routerLink="/master/sistemas" routerLinkActive="ativo">
          <mat-icon aria-hidden="true">apps</mat-icon><span>Sistemas</span>
        </a>
        <a routerLink="/master/auditoria" routerLinkActive="ativo">
          <mat-icon aria-hidden="true">history</mat-icon><span>Auditoria</span>
        </a>
      </nav>
      <div class="usuario">
        <span class="nome">{{ auth.usuario()?.nome }}</span>
        <button
          mat-icon-button
          type="button"
          matTooltip="Sair"
          aria-label="Sair"
          (click)="auth.logout()"
        >
          <mat-icon>logout</mat-icon>
        </button>
      </div>
    </header>
    <main id="conteudo-master" tabindex="-1" class="conteudo">
      <router-outlet />
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100dvh;
      background: var(--nx-bg);
    }
    .pular {
      position: absolute;
      left: -9999px;
      &:focus {
        left: var(--nx-space-4);
        top: var(--nx-space-2);
        z-index: 10;
        background: var(--nx-surface);
        padding: var(--nx-space-2) var(--nx-space-3);
      }
    }
    .barra {
      position: sticky;
      top: 0;
      z-index: 5;
      display: flex;
      align-items: center;
      gap: var(--nx-space-6);
      height: var(--nx-topbar-height);
      padding: 0 var(--nx-space-6);
      background: var(--nx-navy);
      color: var(--nx-text-on-dark);
    }
    .marca {
      display: flex;
      align-items: center;
      gap: var(--nx-space-3);
      color: inherit;
      text-decoration: none;
      .logo {
        height: 26px;
      }
      .simbolo {
        display: none;
        height: 28px;
      }
      .rotulo {
        padding-left: var(--nx-space-3);
        border-left: 1px solid rgb(255 255 255 / 25%);
        font-size: var(--nx-text-sm);
        color: var(--nx-text-on-dark-muted);
        white-space: nowrap;
      }
    }
    nav {
      display: flex;
      gap: var(--nx-space-1);
      flex: 1;
      a {
        display: flex;
        align-items: center;
        gap: var(--nx-space-2);
        padding: var(--nx-space-2) var(--nx-space-3);
        border-radius: 8px;
        color: var(--nx-text-on-dark-muted);
        text-decoration: none;
        font-size: var(--nx-text-sm);
        font-weight: var(--nx-weight-medium);
        &:hover {
          background: var(--nx-sidebar-hover);
          color: #fff;
        }
        &.ativo {
          background: var(--nx-sidebar-active);
          color: #fff;
          mat-icon {
            color: var(--nx-teal-bright);
          }
        }
        &:focus-visible {
          outline: 2px solid var(--nx-teal-bright);
        }
      }
    }
    .usuario {
      display: flex;
      align-items: center;
      gap: var(--nx-space-2);
      .nome {
        font-size: var(--nx-text-sm);
        color: var(--nx-text-on-dark-muted);
      }
      button {
        color: #fff;
      }
    }
    .conteudo {
      max-width: 1200px;
      margin: 0 auto;
      padding: var(--nx-space-8) var(--nx-space-6);
      outline: none;
    }
    @media (max-width: 760px) {
      .barra {
        gap: var(--nx-space-2);
        padding: 0 var(--nx-space-3);
      }
      .marca {
        .logo,
        .rotulo {
          display: none;
        }
        .simbolo {
          display: block;
        }
      }
      .usuario .nome {
        display: none;
      }
      // so o icone na barra; o texto continua para o leitor de tela
      nav a span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .conteudo {
        padding: var(--nx-space-5) var(--nx-space-4);
      }
    }
  `,
})
export class MasterShell {
  protected readonly auth = inject(AuthService);
}
