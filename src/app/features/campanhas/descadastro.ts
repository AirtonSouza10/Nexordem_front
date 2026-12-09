import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TopoPublico } from '../agenda/topo-publico';
import { CampanhasService } from './campanhas.service';

/** Pagina publica do link "Não quero mais receber comunicados" dos e-mails de campanha. */
@Component({
  selector: 'app-descadastro',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, TopoPublico],
  template: `
    <app-topo-publico />
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <main class="conteudo estreito">
      <h1>Comunicados por e-mail</h1>
      @if (invalido()) {
        <div class="painel">
          <p>Este link não é válido. Confira se copiou o endereço inteiro do e-mail.</p>
        </div>
      } @else if (dados(); as d) {
        <div class="painel">
          @if (d.descadastrado) {
            <p class="ok">
              <mat-icon>check_circle</mat-icon> O endereço <strong>{{ d.email }}</strong> não recebe
              mais comunicados dos eventos.
            </p>
            <p class="secundario">
              Os e-mails das suas próprias inscrições (confirmação, lembrete, certificado) continuam
              chegando.
            </p>
          } @else {
            <p>
              Deixar de receber comunicados dos eventos em <strong>{{ d.email }}</strong>?
            </p>
            <p class="secundario">
              Os e-mails das suas próprias inscrições (confirmação, lembrete, certificado) continuam
              chegando.
            </p>
            <button mat-flat-button type="button" (click)="confirmar()" [disabled]="carregando()">
              Não quero mais receber
            </button>
          }
        </div>
      }
    </main>
  `,
  styleUrl: '../agenda/publico.scss',
  styles: `
    .ok {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .ok mat-icon {
      color: var(--nx-success-text);
      flex: none;
    }
    p {
      overflow-wrap: anywhere;
    }
  `,
})
export class Descadastro {
  readonly token = input.required<string>();
  private readonly service = inject(CampanhasService);
  protected readonly dados = signal<{ email: string; descadastrado: boolean } | null>(null);
  protected readonly invalido = signal(false);
  protected readonly carregando = signal(false);

  constructor() {
    effect(() => {
      const t = this.token();
      untracked(() => {
        this.carregando.set(true);
        this.service.descadastro(t).subscribe({
          next: (d) => {
            this.dados.set(d);
            this.carregando.set(false);
          },
          error: (e: HttpErrorResponse) => {
            this.carregando.set(false);
            if (e.status === 404) this.invalido.set(true);
          },
        });
      });
    });
  }

  protected confirmar(): void {
    this.carregando.set(true);
    this.service.descadastrar(this.token()).subscribe({
      next: (d) => {
        this.dados.set(d);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }
}
