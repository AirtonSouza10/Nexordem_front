import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, filter } from 'rxjs';
import { PessoaResumo, TipoPessoa } from '../../core/models/comissoes.models';
import { formatarTelefone } from '../../shared/formatos';
import { PessoaFormDialog } from './pessoa-form-dialog';
import { PessoasService } from './pessoas.service';
import { ExportacaoService } from '../../shared/exportacao.service';
import { TiposPessoaService } from '../tipos-pessoa/tipos-pessoa.service';
import { EmptyState, FiltroChips, PageHeader, StatusBadge } from '../../shared/ui';

@Component({
  selector: 'app-pessoas-lista',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressBarModule,
    PageHeader,
    FiltroChips,
    StatusBadge,
    EmptyState,
  ],
  templateUrl: './pessoas-lista.html',
  styleUrl: '../../shared/lista.scss',
})
export class PessoasLista {
  private readonly service = inject(PessoasService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  protected readonly exportacao = inject(ExportacaoService);

  protected readonly tipos = inject(TiposPessoaService);
  protected readonly telefone = formatarTelefone;
  protected readonly colunas = ['nomeCompleto', 'tipo', 'cpf', 'oab', 'contato', 'acoes'];

  protected readonly filtros = inject(FormBuilder).group({
    termo: [''],
    tipo: [null as TipoPessoa | null],
    ativo: [true as boolean | null],
  });

  protected readonly dados = signal<PessoaResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly carregando = signal(false);
  protected readonly pagina = signal({ page: 0, size: 20, sort: 'nomeCompleto,asc' });

  constructor() {
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.pagina.update((p) => ({ ...p, page: 0 }));
      this.carregar();
    });
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.listar({ ...this.filtros.getRawValue(), ...this.pagina() }).subscribe({
      next: (p) => {
        this.dados.set(p.content);
        this.total.set(p.page.totalElements);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  mudarPagina(e: PageEvent): void {
    this.pagina.update((p) => ({ ...p, page: e.pageIndex, size: e.pageSize }));
    this.carregar();
  }

  ordenar(s: Sort): void {
    this.pagina.update((p) => ({
      ...p,
      page: 0,
      sort: s.direction ? `${s.active},${s.direction}` : 'nomeCompleto,asc',
    }));
    this.carregar();
  }

  nova(): void {
    this.dialog
      .open(PessoaFormDialog, { data: {}, autoFocus: 'first-tabbable' })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((p) => this.router.navigate(['/pessoas', p.id]));
  }
}
