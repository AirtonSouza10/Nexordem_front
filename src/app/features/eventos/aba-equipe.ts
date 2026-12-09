import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { forkJoin, filter, switchMap } from 'rxjs';
import {
  Evento,
  FuncaoEquipe,
  MembroEquipe,
  NOME_FUNCAO,
  SessaoEvento,
} from '../../core/models/eventos.models';
import { urlArquivo } from '../../shared/arquivos';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { AcessoDialog } from './acesso-dialog';
import { EquipeDialog } from './equipe-dialog';
import { EventosService } from './eventos.service';

/** Ordem de exibicao dos grupos da equipe. */
const ORDEM: FuncaoEquipe[] = [
  'ORGANIZADOR',
  'COORDENADOR',
  'PALESTRANTE',
  'MEDIADOR',
  'DEBATEDOR',
  'MESTRE_CERIMONIAS',
  'APOIO',
  'CHECKIN',
  'OUTRO',
];

@Component({
  selector: 'app-aba-equipe',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatProgressBarModule],
  template: `
    <div class="topo-aba">
      <p class="secundario">
        Palestrantes, organizadores e apoio não precisam se inscrever. Organizador e check-in podem
        receber acesso ao sistema só para este evento.
      </p>
      @if (podeEditar()) {
        <button mat-flat-button (click)="abrir()"><mat-icon>person_add</mat-icon> Adicionar</button>
      }
    </div>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    @for (g of grupos(); track g.funcao) {
      <h3 class="grupo">{{ nomeFuncao[g.funcao] }} ({{ g.membros.length }})</h3>
      <div class="membros">
        @for (m of g.membros; track m.id) {
          <div class="membro">
            @if (m.fotoUrl) {
              <img class="foto" [src]="url(m.fotoUrl)" alt="" />
            } @else {
              <span class="foto"><mat-icon>person</mat-icon></span>
            }
            <div class="o-que">
              <strong>{{ m.pessoaNome }}</strong>
              <span class="secundario">
                {{ m.funcao === 'OUTRO' ? m.funcaoDescricao : m.pessoaTipoNome }}
                {{ m.oabNumero ? '· OAB ' + m.oabNumero + '/' + m.oabUf : '' }}
              </span>
              <div class="chips">
                @if (m.sessaoTitulo) {
                  <span class="chip">{{ m.sessaoTitulo }}</span>
                }
                @if (!m.exibirNaPaginaPublica) {
                  <span class="chip">Oculto na página pública</span>
                }
                @if (m.usuarioEmail) {
                  <span class="chip acesso">Acesso: {{ m.usuarioEmail }}</span>
                }
              </div>
            </div>
            @if (podeEditar()) {
              <div class="acoes">
                <button mat-icon-button [matMenuTriggerFor]="menu" aria-label="Ações do integrante">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="abrir(m)">
                    <mat-icon>edit</mat-icon><span>Editar</span>
                  </button>
                  <button mat-menu-item (click)="foto.click()">
                    <mat-icon>photo_camera</mat-icon
                    ><span>{{ m.fotoUrl ? 'Trocar foto' : 'Enviar foto' }}</span>
                  </button>
                  @if (m.fotoUrl) {
                    <button mat-menu-item (click)="removerFoto(m)">
                      <mat-icon>hide_image</mat-icon><span>Remover foto</span>
                    </button>
                  }
                  @if (m.funcao === 'ORGANIZADOR' || m.funcao === 'CHECKIN') {
                    <button mat-menu-item (click)="acesso(m)">
                      <mat-icon>key</mat-icon><span>Acesso ao sistema</span>
                    </button>
                  }
                  <button mat-menu-item (click)="remover(m)">
                    <mat-icon>person_remove</mat-icon><span>Remover da equipe</span>
                  </button>
                </mat-menu>
                <input
                  #foto
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  (change)="enviarFoto(m, $event)"
                />
              </div>
            }
          </div>
        }
      </div>
    } @empty {
      @if (!carregando()) {
        <p class="vazio">Ninguém na equipe ainda.</p>
      }
    }
  `,
  styleUrl: './abas.scss',
})
export class AbaEquipe {
  readonly evento = input.required<Evento>();
  readonly podeEditar = input(false);
  readonly alterado = output<void>();

  private readonly service = inject(EventosService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeFuncao = NOME_FUNCAO;
  protected readonly url = urlArquivo;
  protected readonly membros = signal<MembroEquipe[]>([]);
  protected readonly sessoes = signal<SessaoEvento[]>([]);
  protected readonly carregando = signal(false);

  protected readonly grupos = computed(() =>
    ORDEM.map((funcao) => ({
      funcao,
      membros: this.membros().filter((m) => m.funcao === funcao),
    })).filter((g) => g.membros.length),
  );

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
    const id = this.evento().id;
    forkJoin([this.service.equipe(id), this.service.sessoes(id)]).subscribe({
      next: ([m, s]) => {
        this.membros.set(m);
        this.sessoes.set(s);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  abrir(membro?: MembroEquipe): void {
    this.dialog
      .open(EquipeDialog, {
        data: { evento: this.evento(), sessoes: this.sessoes(), membro: membro ?? null },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.recarregar());
  }

  acesso(m: MembroEquipe): void {
    this.dialog
      .open(AcessoDialog, { data: { eventoId: this.evento().id, membro: m } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  enviarFoto(m: MembroEquipe, ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    this.service.enviarFoto(this.evento().id, m.id, arquivo).subscribe(() => {
      this.notificacao.sucesso('Foto enviada.');
      this.carregar();
    });
  }

  removerFoto(m: MembroEquipe): void {
    this.service.removerFoto(this.evento().id, m.id).subscribe(() => this.carregar());
  }

  remover(m: MembroEquipe): void {
    confirmar(this.dialog, {
      titulo: 'Remover da equipe',
      mensagem: `Remover ${m.pessoaNome} (${this.nomeFuncao[m.funcao]}) da equipe? O cadastro da pessoa continua.`,
      confirmar: 'Remover',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.removerEquipe(this.evento().id, m.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Removido(a) da equipe.');
        this.recarregar();
      });
  }

  private recarregar(): void {
    this.carregar();
    this.alterado.emit();
  }
}
