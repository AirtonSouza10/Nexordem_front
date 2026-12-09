import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FinalidadeEmail, ModeloEmail, NOME_FINALIDADE } from '../../core/models/emails.models';
import { EmailsService } from './emails.service';

/** Lista dos modelos de e-mail, agrupados pela finalidade. */
@Component({
  selector: 'app-modelos-email',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="cabecalho">
      <h1>Modelos de e-mail</h1>
      <a mat-flat-button routerLink="/modelos-email/novo"><mat-icon>add</mat-icon> Novo modelo</a>
    </div>
    <p class="ajuda">
      Textos usados nos e-mails automáticos dos eventos. Quando uma unidade tem um modelo ativo para
      a mesma finalidade, ele é usado no lugar do modelo do sistema.
    </p>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    @for (g of grupos(); track g.finalidade) {
      <div class="topo-secao">
        <h2>{{ nomeFinalidade[g.finalidade] }}</h2>
      </div>
      <ul class="cartoes">
        @for (m of g.modelos; track m.id) {
          <li>
            <a
              class="cartao link-cartao"
              [class.inativo]="!m.ativo"
              [routerLink]="['/modelos-email', m.id]"
            >
              <div class="corpo">
                <strong>{{ m.nome }}</strong>
                <span class="secundario">{{ m.assunto }}</span>
                <div class="chips">
                  <span class="chip" [class.destaque]="!!m.unidadeNome">{{
                    m.unidadeNome ?? 'Todas as unidades'
                  }}</span>
                  @if (m.padrao) {
                    <span class="chip apagado">Do sistema</span>
                  }
                  @if (!m.ativo) {
                    <span class="chip apagado">Desativado</span>
                  }
                  <span class="chip apagado"
                    >Alterado em {{ m.atualizadoEm | date: 'dd/MM/yyyy' }}</span
                  >
                </div>
              </div>
              <mat-icon class="acoes">chevron_right</mat-icon>
            </a>
          </li>
        }
      </ul>
    } @empty {
      @if (!carregando()) {
        <p class="vazio">Nenhum modelo cadastrado.</p>
      }
    }
  `,
  styleUrl: '../precos/precos.scss',
  styles: `
    .link-cartao {
      color: inherit;
      text-decoration: none;
    }
    .link-cartao:hover {
      box-shadow: var(--mat-sys-level1);
    }
  `,
})
export class ModelosEmail {
  private readonly service = inject(EmailsService);
  protected readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');
  protected readonly nomeFinalidade = NOME_FINALIDADE;
  protected readonly modelos = signal<ModeloEmail[]>([]);
  protected readonly carregando = signal(true);

  protected readonly grupos = computed(() => {
    const ordem = Object.keys(NOME_FINALIDADE) as FinalidadeEmail[];
    return ordem
      .map((f) => ({ finalidade: f, modelos: this.modelos().filter((m) => m.finalidade === f) }))
      .filter((g) => g.modelos.length);
  });

  constructor() {
    this.service.modelos().subscribe({
      next: (l) => {
        this.modelos.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }
}
