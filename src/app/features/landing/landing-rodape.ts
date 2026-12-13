import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Rodape da pagina publica, com os atalhos publicos que ja existiam. */
@Component({
  selector: 'app-landing-rodape',
  imports: [RouterLink],
  template: `
    <footer>
      <div class="interno">
        <img src="assets/brand/nexordem-horizontal-branco.svg" alt="Nexordem" class="logo" />
        <nav aria-label="Links do rodapé">
          <a routerLink="/agenda">Agenda de eventos</a>
          <a routerLink="/validar">Validar certificado</a>
          <a routerLink="/minha-inscricao">Minha inscrição</a>
          <a routerLink="/login">Entrar</a>
        </nav>
        <p class="direitos">© {{ ano }} Nexordem. Tecnologia e gestão institucional.</p>
      </div>
    </footer>
  `,
  styles: `
    footer {
      background: var(--nx-navy);
      color: var(--nx-mist);
    }
    .interno {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--nx-space-4) var(--nx-space-8);
      max-width: 1160px;
      margin: 0 auto;
      padding: var(--nx-space-8) var(--nx-space-6);
    }
    .logo {
      height: 28px;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: var(--nx-space-2) var(--nx-space-5);
      a {
        color: var(--nx-mist);
        text-decoration: none;
        font-size: var(--nx-text-sm);
        &:hover {
          color: var(--nx-text-on-dark);
          text-decoration: underline;
        }
      }
    }
    .direitos {
      flex-basis: 100%;
      margin: 0;
      font-size: var(--nx-text-xs);
    }
  `,
})
export class LandingRodape {
  protected readonly ano = new Date().getFullYear();
}
