import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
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
import { debounceTime, filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { TipoUnidade } from '../../core/models/auth.models';
import { NOME_TIPO_UNIDADE, Unidade } from '../../core/models/cadastros.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeFormDialog } from './unidade-form-dialog';
import { UnidadesService } from './unidades.service';
import { EmptyState, FiltroChips, PageHeader, StatusBadge } from '../../shared/ui';

@Component({
  selector: 'app-unidades-lista',
  imports: [
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressBarModule,
    PageHeader,
    FiltroChips,
    StatusBadge,
    EmptyState,
  ],
  templateUrl: './unidades-lista.html',
  styleUrl: '../../shared/lista.scss',
})
export class UnidadesLista {
  private readonly service = inject(UnidadesService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly auth = inject(AuthService);

  protected readonly nomeTipo = NOME_TIPO_UNIDADE;
  protected readonly colunas = ['nome', 'tipo', 'cidade', 'unidadePaiNome', 'ativo', 'acoes'];

  protected readonly filtros = inject(FormBuilder).group({
    nome: [''],
    tipo: [null as TipoUnidade | null],
    ativo: [true as boolean | null],
  });

  protected readonly dados = signal<Unidade[]>([]);
  protected readonly total = signal(0);
  protected readonly carregando = signal(false);
  protected readonly pagina = signal({ page: 0, size: 20, sort: 'nome,asc' });

  private readonly isAdmin = this.auth.temPerfil('SUPER_ADMIN');
  private readonly sedesDoGestor = computed(
    () =>
      new Set(
        (this.auth.usuario()?.unidades ?? []).filter((u) => u.tipo === 'SEDE').map((u) => u.id),
      ),
  );

  /** Admin ou gestor de alguma sede pode cadastrar. */
  protected readonly podeCriar = computed(() => this.isAdmin || this.sedesDoGestor().size > 0);

  constructor() {
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.pagina.update((p) => ({ ...p, page: 0 }));
      this.carregar();
    });
    this.carregar();
  }

  podeEditar(u: Unidade): boolean {
    return (
      this.isAdmin ||
      (u.tipo === 'SUBSECAO' && u.unidadePaiId !== null && this.sedesDoGestor().has(u.unidadePaiId))
    );
  }

  carregar(): void {
    const f = this.filtros.getRawValue();
    this.carregando.set(true);
    this.service.listar({ ...f, ...this.pagina() }).subscribe({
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
      sort: s.direction ? `${s.active},${s.direction}` : 'nome,asc',
    }));
    this.carregar();
  }

  abrirFormulario(unidade?: Unidade): void {
    this.dialog
      .open(UnidadeFormDialog, { data: unidade ?? null, autoFocus: 'first-tabbable' })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  alternarStatus(u: Unidade): void {
    const inativar = u.ativo;
    confirmar(this.dialog, {
      titulo: inativar ? 'Inativar unidade' : 'Reativar unidade',
      mensagem: inativar
        ? `Deseja inativar "${u.nome}"? Ela deixará de aparecer nas listagens ativas.`
        : `Deseja reativar "${u.nome}"?`,
      confirmar: inativar ? 'Inativar' : 'Reativar',
      perigo: inativar,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatus(u.id, !u.ativo)),
      )
      .subscribe(() => {
        this.notificacao.sucesso(inativar ? 'Unidade inativada.' : 'Unidade reativada.');
        this.carregar();
      });
  }
}
