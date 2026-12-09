import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  forkJoin,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { EventosService } from '../../../features/eventos/eventos.service';
import { PessoasService } from '../../../features/pessoas/pessoas.service';

export interface ResultadoBusca {
  tipo: 'pessoa' | 'evento';
  id: number;
  titulo: string;
  detalhe: string;
  rota: string;
}

/** Busca global (Ctrl+K): pessoas e eventos. */
@Component({
  selector: 'app-busca-global',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatIconModule,
    MatListModule,
    MatProgressBarModule,
  ],
  template: `
    <div class="campo">
      <mat-icon aria-hidden="true">search</mat-icon>
      <input
        [formControl]="termo"
        placeholder="Buscar pessoas e eventos…"
        aria-label="Buscar pessoas e eventos"
        autocomplete="off"
        cdkFocusInitial
        (keydown.enter)="abrirPrimeiro()"
      />
      <kbd>Esc</kbd>
    </div>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <div class="resultados">
      @if (resultados().length) {
        <mat-nav-list aria-label="Resultados da busca">
          @for (r of resultados(); track r.tipo + r.id) {
            <a mat-list-item (click)="abrir(r)" (keydown.enter)="abrir(r)" tabindex="0">
              <mat-icon matListItemIcon>{{ r.tipo === 'pessoa' ? 'person' : 'event' }}</mat-icon>
              <span matListItemTitle>{{ r.titulo }}</span>
              <span matListItemLine>{{ r.detalhe }}</span>
            </a>
          }
        </mat-nav-list>
      } @else if ((termo.value ?? '').trim().length >= 2 && !carregando()) {
        <p class="vazio">Nada encontrado para “{{ termo.value }}”.</p>
      } @else if (!carregando()) {
        <p class="vazio">
          Digite ao menos 2 letras. Busca por nome, CPF ou OAB de pessoas e título de eventos.
        </p>
      }
    </div>
  `,
  styles: `
    .campo {
      display: flex;
      align-items: center;
      gap: var(--nx-space-3);
      padding: var(--nx-space-4) var(--nx-space-5);
      border-bottom: 1px solid var(--nx-border);
      color: var(--nx-text-muted);
    }
    input {
      flex: 1;
      border: 0;
      outline: none;
      background: none;
      font: inherit;
      font-size: var(--nx-text-lg);
      color: var(--nx-text);
    }
    kbd {
      padding: 2px 6px;
      border: 1px solid var(--nx-border-strong);
      border-radius: var(--nx-radius-sm);
      font-family: var(--nx-font-sans);
      font-size: var(--nx-text-xs);
    }
    .resultados {
      max-height: 60vh;
      overflow: auto;
    }
    .vazio {
      margin: 0;
      padding: var(--nx-space-6) var(--nx-space-5);
      color: var(--nx-text-muted);
      font-size: var(--nx-text-sm);
    }
  `,
})
export class BuscaGlobal {
  private readonly ref = inject(MatDialogRef<BuscaGlobal>);
  private readonly router = inject(Router);
  private readonly pessoas = inject(PessoasService);
  private readonly eventos = inject(EventosService);
  private readonly auth = inject(AuthService);

  protected readonly termo = new FormControl('');
  protected readonly resultados = signal<ResultadoBusca[]>([]);
  protected readonly carregando = signal(false);

  constructor() {
    const buscaPessoas = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR');
    this.termo.valueChanges
      .pipe(
        map((t) => (t ?? '').trim()),
        debounceTime(250),
        distinctUntilChanged(),
        tap((t) => this.carregando.set(t.length >= 2)),
        switchMap((t) => {
          if (t.length < 2) return of([] as ResultadoBusca[]);
          const pessoas$ = buscaPessoas
            ? this.pessoas.listar({ termo: t, size: 5, ativo: true }).pipe(
                map((p) =>
                  p.content.map<ResultadoBusca>((x) => ({
                    tipo: 'pessoa',
                    id: x.id,
                    titulo: x.nomeCompleto,
                    detalhe: [
                      x.tipoNome,
                      x.oabNumero ? `OAB ${x.oabNumero}/${x.oabUf}` : x.cpfMascarado,
                    ]
                      .filter(Boolean)
                      .join(' · '),
                    rota: `/pessoas/${x.id}`,
                  })),
                ),
                catchError(() => of([] as ResultadoBusca[])),
              )
            : of([] as ResultadoBusca[]);
          const eventos$ = this.eventos.listar({ termo: t, size: 5 }).pipe(
            map((p) =>
              p.content.map<ResultadoBusca>((x) => ({
                tipo: 'evento',
                id: x.id,
                titulo: x.titulo,
                detalhe:
                  new Date(x.dataInicio).toLocaleDateString('pt-BR') +
                  (x.local ? ` · ${x.local}` : ''),
                rota: `/eventos/${x.id}`,
              })),
            ),
            catchError(() => of([] as ResultadoBusca[])),
          );
          return forkJoin([pessoas$, eventos$]).pipe(map(([a, b]) => [...a, ...b]));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        this.resultados.set(r);
        this.carregando.set(false);
      });
  }

  protected abrir(r: ResultadoBusca): void {
    this.ref.close();
    this.router.navigateByUrl(r.rota);
  }

  protected abrirPrimeiro(): void {
    const primeiro = this.resultados()[0];
    if (primeiro) this.abrir(primeiro);
  }
}
