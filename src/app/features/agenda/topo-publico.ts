import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { LogoPublico } from './logo-publico';

/** Barra superior das paginas publicas, com o logotipo da unidade organizadora. */
@Component({
  selector: 'app-topo-publico',
  imports: [RouterLink, MatButtonModule, LogoPublico],
  template: `
    <header class="topo-publico">
      <a class="marca" routerLink="/agenda" aria-label="Agenda de eventos">
        <app-logo-publico [unidadeId]="unidadeId()" />
      </a>
      <nav aria-label="Páginas públicas">
        <a mat-button routerLink="/agenda">Agenda</a>
        <a mat-button routerLink="/minha-inscricao">Minha inscrição</a>
        <a mat-button routerLink="/validar">Validar certificado</a>
      </nav>
    </header>
  `,
  styleUrl: './publico.scss',
  styles: `
    :host {
      min-height: 0;
      background: none;
    }
  `,
})
export class TopoPublico {
  /** Unidade organizadora (null = logo geral do cliente; undefined = ainda carregando). */
  readonly unidadeId = input<number | null | undefined>(null);
}
