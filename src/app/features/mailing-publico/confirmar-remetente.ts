import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RemetenteMailing } from '../../core/models/mailing.models';
import { TopoPublico } from '../agenda/topo-publico';
import { MailingPublicoService } from '../mailing/mailing.service';

/**
 * Link enviado ao endereco de um novo remetente (/m/remetente/:token). A confirmacao pede um clique,
 * para que antivirus e pre-visualizadores de e-mail que abrem links nao confirmem sozinhos.
 */
@Component({
  selector: 'app-confirmar-remetente',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, TopoPublico],
  template: `
    <app-topo-publico [unidadeId]="remetente()?.unidadeId ?? null" />
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Confirmando" />
    }
    <main class="conteudo estreito">
      <h1>Confirmar remetente</h1>
      <div class="painel">
        @if (remetente(); as r) {
          <p class="ok">
            <mat-icon>verified</mat-icon>
            <span>
              Pronto. <strong>{{ r.nome }} &lt;{{ r.email }}&gt;</strong> já pode ser usado como
              remetente das campanhas.
            </span>
          </p>
        } @else if (invalido()) {
          <p>
            Este link não é válido ou já foi usado. Peça a um administrador para reenviar a
            confirmação.
          </p>
        } @else {
          <p>
            Este endereço foi cadastrado como remetente das campanhas de e-mail. Confirme que você
            tem acesso a ele.
          </p>
          <button mat-flat-button type="button" (click)="confirmar()" [disabled]="carregando()">
            Confirmar este endereço
          </button>
        }
      </div>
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
  `,
})
export class ConfirmarRemetente {
  readonly token = input.required<string>();
  private readonly service = inject(MailingPublicoService);
  protected readonly remetente = signal<RemetenteMailing | null>(null);
  protected readonly invalido = signal(false);
  protected readonly carregando = signal(false);

  protected confirmar(): void {
    this.carregando.set(true);
    this.service.confirmarRemetente(this.token()).subscribe({
      next: (r) => {
        this.remetente.set(r);
        this.carregando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.carregando.set(false);
        if (e.status === 404 || e.status === 422) this.invalido.set(true);
      },
    });
  }
}
