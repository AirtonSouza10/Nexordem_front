import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { filter, switchMap } from 'rxjs';
import { Evento, SessaoEvento } from '../../core/models/eventos.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { formatarCargaHoraria } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EventosService } from './eventos.service';
import { SessaoDialog } from './sessao-dialog';

/** Programacao: lista de sessoes em cartoes (sem tabela, sem rolagem lateral). */
@Component({
  selector: 'app-aba-programacao',
  imports: [DatePipe, MatButtonModule, MatIconModule, MatProgressBarModule],
  template: `
    <div class="topo-aba">
      <p class="secundario">
        {{ sessoes().length }} sessão(ões) · carga horária total
        {{ carga(evento().cargaHorariaTotal) }}
        {{ evento().cargaHorariaManual ? '(informada manualmente)' : '(soma das sessões)' }}
      </p>
      @if (podeEditar()) {
        <button mat-flat-button (click)="abrir()"><mat-icon>add</mat-icon> Nova sessão</button>
      }
    </div>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <ol class="sessoes">
      @for (s of sessoes(); track s.id) {
        <li class="sessao">
          <div class="quando">
            <strong>{{ s.inicio | date: 'dd/MM' }}</strong>
            <span>{{ s.inicio | date: 'HH:mm' }}–{{ s.fim | date: 'HH:mm' }}</span>
          </div>
          <div class="o-que">
            <strong>{{ s.titulo }}</strong>
            <span class="secundario">
              {{ carga(s.cargaHoraria) }}{{ s.local ? ' · ' + s.local : '' }}
            </span>
            @if (s.descricao) {
              <p class="descricao">{{ s.descricao }}</p>
            }
          </div>
          @if (podeEditar()) {
            <div class="acoes">
              <button mat-icon-button (click)="abrir(s)" aria-label="Editar sessão">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button (click)="excluir(s)" aria-label="Excluir sessão">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          }
        </li>
      } @empty {
        @if (!carregando()) {
          <p class="vazio">
            Nenhuma sessão cadastrada. Um curso pode ter várias aulas; uma palestra, uma sessão só.
          </p>
        }
      }
    </ol>
  `,
  styleUrl: './abas.scss',
})
export class AbaProgramacao {
  readonly evento = input.required<Evento>();
  readonly podeEditar = input(false);
  readonly alterado = output<void>();

  private readonly service = inject(EventosService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly carga = formatarCargaHoraria;
  protected readonly sessoes = signal<SessaoEvento[]>([]);
  protected readonly carregando = signal(false);

  constructor() {
    let carregado: number | null = null;
    effect(() => {
      const id = this.evento().id;
      if (id !== carregado) {
        carregado = id;
        this.carregar();
      }
    });
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.sessoes(this.evento().id).subscribe({
      next: (l) => {
        this.sessoes.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  abrir(sessao?: SessaoEvento): void {
    this.dialog
      .open(SessaoDialog, { data: { evento: this.evento(), sessao: sessao ?? null } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.carregar();
        this.alterado.emit();
      });
  }

  excluir(s: SessaoEvento): void {
    confirmar(this.dialog, {
      titulo: 'Excluir sessão',
      mensagem: `Excluir "${s.titulo}" da programação?`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirSessao(this.evento().id, s.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Sessão excluída.');
        this.carregar();
        this.alterado.emit();
      });
  }
}
