import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

/** Barra superior das paginas publicas. */
@Component({
  selector: 'app-topo-publico',
  imports: [RouterLink, MatButtonModule],
  template: `
    <header class="topo-publico">
      <a class="marca" routerLink="/agenda">Nexordem · Eventos</a>
      <nav>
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
export class TopoPublico {}
