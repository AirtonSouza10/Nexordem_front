import { Component, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, switchMap } from 'rxjs';
import { Evento } from '../../core/models/eventos.models';
import { NOME_TIPO_PERGUNTA, PerguntaFormulario } from '../../core/models/inscricoes-evento.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { InscricoesEventoService } from './inscricoes-evento.service';
import { PerguntaDialog } from './pergunta-dialog';

/** Aba "Formulário de inscrição": perguntas extras feitas a quem se inscreve. */
@Component({
  selector: 'app-aba-formulario',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, MatProgressBarModule],
  template: `
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <div class="topo-secao">
      <div>
        <h2>Perguntas extras</h2>
        <p class="ajuda">
          Nome, CPF, e-mail, telefone, OAB e categoria já fazem parte do formulário. Aqui entram as
          perguntas específicas deste evento.
        </p>
      </div>
      @if (podeEditar()) {
        <button mat-stroked-button (click)="abrir()"><mat-icon>add</mat-icon> Nova pergunta</button>
      }
    </div>
    <ul class="cartoes">
      @for (p of perguntas(); track p.id) {
        <li class="cartao">
          <div class="corpo">
            <strong>{{ p.rotulo }}</strong>
            <div class="chips">
              <span class="chip">{{ nomeTipo[p.tipo] }}</span>
              @if (p.obrigatoria) {
                <span class="chip destaque">Obrigatória</span>
              }
              <span class="chip apagado">Ordem {{ p.ordem }}</span>
            </div>
            @if (p.opcoes.length) {
              <span class="ajuda">{{ p.opcoes.join(' · ') }}</span>
            }
          </div>
          @if (podeEditar()) {
            <div class="acoes">
              <button
                mat-icon-button
                matTooltip="Editar"
                aria-label="Editar pergunta"
                (click)="abrir(p)"
              >
                <mat-icon>edit</mat-icon>
              </button>
              <button
                mat-icon-button
                matTooltip="Excluir"
                aria-label="Excluir pergunta"
                (click)="excluir(p)"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          }
        </li>
      } @empty {
        <li class="vazio">Nenhuma pergunta extra.</li>
      }
    </ul>
  `,
  styleUrl: '../precos/precos.scss',
  styles: `
    :host {
      padding: 16px 0;
      max-width: 1040px;
    }
  `,
})
export class AbaFormulario {
  readonly evento = input.required<Evento>();
  readonly podeEditar = input(false);

  private readonly service = inject(InscricoesEventoService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly nomeTipo = NOME_TIPO_PERGUNTA;
  protected readonly perguntas = signal<PerguntaFormulario[]>([]);
  protected readonly carregando = signal(false);

  constructor() {
    effect(() => this.carregar(this.evento().id));
  }

  private carregar(id: number): void {
    this.carregando.set(true);
    this.service.perguntas(id).subscribe({
      next: (l) => {
        this.perguntas.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  abrir(p?: PerguntaFormulario): void {
    this.dialog
      .open(PerguntaDialog, { data: { eventoId: this.evento().id, pergunta: p ?? null } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar(this.evento().id));
  }

  excluir(p: PerguntaFormulario): void {
    confirmar(this.dialog, {
      titulo: 'Excluir pergunta',
      mensagem: `Excluir "${p.rotulo}"? Respostas já dadas deixam de aparecer.`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirPergunta(this.evento().id, p.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Pergunta excluída.');
        this.carregar(this.evento().id);
      });
  }
}
