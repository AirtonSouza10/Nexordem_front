import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { RegraDesconto } from '../../core/models/eventos.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { PrecosService } from './precos.service';
import { RegraCartao } from './regra-cartao';
import { RegraDialog } from './regra-dialog';

/** Descontos padrao: modelos que os gestores copiam para os eventos ("Usar padrão" na aba de precos). */
@Component({
  selector: 'app-descontos-padrao',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, RegraCartao],
  template: `
    <div class="cabecalho">
      <h1>Descontos padrão</h1>
      <button mat-flat-button (click)="abrir()">
        <mat-icon>add</mat-icon> Novo desconto padrão
      </button>
    </div>
    <p class="ajuda">
      Modelos de desconto reaproveitados nos eventos. Ao usar um padrão, ele é copiado para o
      evento: mudar o padrão depois não altera eventos já configurados.
      {{ superAdmin ? 'Descontos de "Todas as unidades" aparecem para todos os gestores.' : '' }}
    </p>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <ul class="cartoes" style="margin-top: 12px">
      @for (r of regras(); track r.id) {
        <li>
          <app-regra-cartao
            [regra]="r"
            [mostrarUnidade]="true"
            [podeEditar]="podeEditar(r)"
            (editar)="abrir(r)"
            (excluir)="excluir(r)"
          />
        </li>
      } @empty {
        @if (!carregando()) {
          <li class="vazio">Nenhum desconto padrão cadastrado.</li>
        }
      }
    </ul>
  `,
  styleUrl: './precos.scss',
})
export class DescontosPadrao {
  private readonly service = inject(PrecosService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly regras = signal<RegraDesconto[]>([]);
  protected readonly carregando = signal(false);

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.modelos().subscribe({
      next: (l) => {
        this.regras.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  /** Gestor ve os descontos do sistema todo, mas so o administrador geral os altera. */
  podeEditar(r: RegraDesconto): boolean {
    return this.superAdmin || r.unidadeId != null;
  }

  abrir(regra?: RegraDesconto): void {
    this.dialog
      .open(RegraDialog, {
        data: { regra: regra ?? null, eventoId: null, unidadeId: this.unidadeAtual.id() },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  excluir(r: RegraDesconto): void {
    confirmar(this.dialog, {
      titulo: 'Excluir desconto padrão',
      mensagem: `Excluir "${r.nome}"? Eventos que já usaram este padrão não mudam.`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirModelo(r.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Desconto padrão excluído.');
        this.carregar();
      });
  }
}
