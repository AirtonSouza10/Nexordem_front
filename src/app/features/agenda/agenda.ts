import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { EventoPublicoResumo } from '../../core/models/inscricoes-evento.models';
import { NOME_MODALIDADE, NOME_TIPO_EVENTO } from '../../core/models/eventos.models';
import { urlArquivo } from '../../shared/arquivos';
import { PublicoEventosService } from './publico-eventos.service';
import { TopoPublico } from './topo-publico';

/** Agenda publica: eventos com inscricoes abertas ou em breve. */
@Component({
  selector: 'app-agenda',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressBarModule,
    TopoPublico,
  ],
  template: `
    <app-topo-publico />
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <main class="conteudo">
      <h1>Agenda de eventos</h1>
      <p class="secundario">Palestras, cursos e encontros com inscrições abertas.</p>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="busca">
        <mat-label>Buscar evento</mat-label>
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [formControl]="busca" />
      </mat-form-field>
      <div class="grade-eventos">
        @for (e of filtrados(); track e.slug) {
          <a class="cartao-evento" [routerLink]="['/agenda', e.slug]">
            <div class="capa" [class.sem-banner]="!e.bannerUrl">
              @if (e.bannerUrl) {
                <img [src]="url(e.bannerUrl)" alt="" loading="lazy" />
              } @else {
                <mat-icon>event</mat-icon>
              }
              <span class="selo" [class.aberto]="e.inscricoesAbertas">
                {{ e.inscricoesAbertas ? 'Inscrições abertas' : 'Em breve' }}
              </span>
            </div>
            <div class="corpo">
              <span class="secundario"
                >{{ nomeTipo[e.tipo] }} · {{ nomeModalidade[e.modalidade] }}</span
              >
              <strong class="titulo">{{ e.titulo }}</strong>
              <span class="linha-info"
                ><mat-icon>schedule</mat-icon
                >{{ e.dataInicio | date: "EEE, dd/MM/yyyy 'às' HH:mm" }}</span
              >
              @if (e.local) {
                <span class="linha-info"><mat-icon>place</mat-icon>{{ e.local }}</span>
              }
              <span class="linha-info"
                ><mat-icon>apartment</mat-icon>{{ e.unidadeNome
                }}{{ e.comissaoNome ? ' · ' + e.comissaoNome : '' }}</span
              >
              <span class="preco">{{
                e.gratuito ? 'Gratuito' : 'A partir de ' + (e.valorAtual | currency: 'BRL')
              }}</span>
            </div>
          </a>
        } @empty {
          @if (!carregando()) {
            <p class="vazio">Nenhum evento com inscrições no momento.</p>
          }
        }
      </div>
    </main>
  `,
  styleUrls: ['./publico.scss', '../eventos/eventos.scss'],
  styles: `
    .busca {
      width: min(420px, 100%);
      margin: 8px 0 16px;
    }
    .selo {
      position: absolute;
      top: 8px;
      left: 8px;
      padding: 2px 10px;
      border-radius: 999px;
      font: var(--mat-sys-label-medium);
      background: var(--nx-neutral-bg);
    }
    .selo.aberto {
      background: var(--nx-success-bg);
      color: var(--nx-success-text);
    }
    .preco {
      margin-top: 8px;
      font: var(--mat-sys-label-large);
      color: var(--nx-primary);
    }
  `,
})
export class Agenda {
  private readonly service = inject(PublicoEventosService);
  protected readonly nomeTipo = NOME_TIPO_EVENTO;
  protected readonly nomeModalidade = NOME_MODALIDADE;
  protected readonly url = urlArquivo;
  protected readonly eventos = signal<EventoPublicoResumo[]>([]);
  protected readonly carregando = signal(true);
  protected readonly busca = new FormControl('', { nonNullable: true });
  private readonly termo = toSignal(this.busca.valueChanges, { initialValue: '' });

  protected readonly filtrados = computed(() => {
    const t = this.termo().trim().toLowerCase();
    return t
      ? this.eventos().filter((e) => (e.titulo + ' ' + (e.local ?? '')).toLowerCase().includes(t))
      : this.eventos();
  });

  constructor() {
    this.service.agenda().subscribe({
      next: (l) => {
        this.eventos.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }
}
