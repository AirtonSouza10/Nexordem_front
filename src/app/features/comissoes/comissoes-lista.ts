import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, filter } from 'rxjs';
import {
  Comissao,
  NOME_STATUS_DIRETORIA,
  StatusDiretoria,
} from '../../core/models/comissoes.models';
import { ExportacaoService } from '../../shared/exportacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { ComissaoFormDialog } from './comissao-form-dialog';
import { ComissoesService } from './comissoes.service';
import { EmptyState, FiltroChips, PageHeader, Skeleton, StatusBadge } from '../../shared/ui';

@Component({
  selector: 'app-comissoes-lista',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatTableModule,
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
    Skeleton,
    EmptyState,
  ],
  templateUrl: './comissoes-lista.html',
  styleUrls: ['../../shared/lista.scss'],
})
export class ComissoesLista {
  private readonly service = inject(ComissoesService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly exportacao = inject(ExportacaoService);

  protected readonly nomeStatus = NOME_STATUS_DIRETORIA;
  protected readonly colunas = [
    'nome',
    'status',
    'advogados',
    'diretoria',
    'membros',
    'estudantes',
    'pendentes',
    'total',
  ];

  protected readonly filtros = inject(FormBuilder).group({
    nome: [''],
    statusDiretoria: [null as StatusDiretoria | null],
    ativo: [true as boolean | null],
  });

  protected readonly dados = signal<Comissao[]>([]);
  protected readonly carregando = signal(false);

  protected readonly totais = computed(() =>
    this.dados().reduce(
      (t, c) => ({
        comissoes: t.comissoes + 1,
        ok: t.ok + (c.statusDiretoria === 'OK' ? 1 : 0),
        integrantes: t.integrantes + c.contagem.totalGeral,
        pendentes: t.pendentes + c.contagem.pendentes,
      }),
      { comissoes: 0, ok: 0, integrantes: 0, pendentes: 0 },
    ),
  );

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) this.carregar();
    });
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => this.carregar());
  }

  carregar(): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.carregando.set(true);
    this.service.listar(id, this.filtros.getRawValue()).subscribe({
      next: (p) => {
        this.dados.set(p.content);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  nova(): void {
    const u = this.unidadeAtual.unidade();
    if (!u) return;
    this.dialog
      .open(ComissaoFormDialog, { data: { unidadeId: u.id, unidadeNome: u.nome } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((c: Comissao) => this.router.navigate(['/comissoes', c.id]));
  }
}
