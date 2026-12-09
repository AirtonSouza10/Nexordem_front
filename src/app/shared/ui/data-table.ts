import { Component, input, output } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { EmptyState } from './empty-state';
import { Skeleton } from './skeleton';

/**
 * Moldura padrao das listagens. A tabela (mat-table) continua na tela; esta moldura cuida de
 * busca, filtros, acoes em lote, carregamento (skeleton), estado vazio e paginacao.
 *
 * <app-data-table placeholderBusca="Buscar por nome" [total]="total()" [carregando]="carregando()"
 *                 [pagina]="pagina()" [tamanho]="20" [selecionados]="sel().length"
 *                 (busca)="buscar($event)" (paginar)="paginar($event)">
 *   <mat-chip-listbox filtros>...</mat-chip-listbox>
 *   <button mat-button lote>Aprovar selecionadas</button>
 *   <button mat-flat-button acoes>Exportar</button>
 *   <table mat-table ...></table>
 *   <button mat-flat-button vazio-acao>Novo cadastro</button>
 * </app-data-table>
 */
@Component({
  selector: 'app-data-table',
  imports: [
    ReactiveFormsModule,
    MatIconModule,
    MatButtonModule,
    MatPaginatorModule,
    EmptyState,
    Skeleton,
  ],
  templateUrl: './data-table.html',
  styleUrl: './data-table.scss',
})
export class DataTable {
  /** Mostra o campo de busca (null = sem busca). */
  readonly placeholderBusca = input<string | null>('Buscar');
  readonly termoInicial = input('');
  readonly carregando = input(false);
  readonly total = input(0);
  readonly pagina = input(0);
  readonly tamanho = input(20);
  readonly tamanhos = input([10, 20, 50, 100]);
  /** Esconde o paginador (lista curta ou paginacao propria). */
  readonly semPaginacao = input(false);
  readonly selecionados = input(0);
  readonly tituloVazio = input('Nada por aqui ainda');
  readonly descricaoVazio = input<string | null>(null);

  readonly busca = output<string>();
  readonly paginar = output<PageEvent>();
  readonly limparSelecao = output<void>();

  protected readonly termo = new FormControl('', { nonNullable: true });

  constructor() {
    toObservable(this.termoInicial)
      .pipe(takeUntilDestroyed())
      .subscribe((t) => this.termo.setValue(t, { emitEvent: false }));
    this.termo.valueChanges
      .pipe(
        map((t) => t.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((t) => this.busca.emit(t));
  }

  protected limparBusca(): void {
    this.termo.setValue('');
  }
}
