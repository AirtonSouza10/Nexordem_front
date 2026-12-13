import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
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
import { debounceTime, filter, map, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Perfil } from '../../core/models/auth.models';
import { AcessoUsuario, NOME_PERFIL, Unidade, Usuario } from '../../core/models/cadastros.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadesService } from '../unidades/unidades.service';
import { GestorFormDialog } from './gestor-form-dialog';
import { GestoresService } from './gestores.service';
import { EmptyState, FiltroChips, PageHeader, StatusBadge } from '../../shared/ui';

@Component({
  selector: 'app-gestores-lista',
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
    MatTooltipModule,
    MatProgressBarModule,
    PageHeader,
    FiltroChips,
    StatusBadge,
    EmptyState,
  ],
  templateUrl: './gestores-lista.html',
  styleUrl: '../../shared/lista.scss',
})
export class GestoresLista {
  private readonly service = inject(GestoresService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly idLogado = inject(AuthService).usuario()?.id;

  protected readonly nomePerfil = NOME_PERFIL;
  protected readonly colunas = ['nome', 'email', 'perfil', 'unidades', 'ativo', 'acoes'];

  protected readonly filtros = inject(FormBuilder).group({
    termo: [''],
    perfil: [null as Perfil | null],
    unidadeId: [null as number | null],
    ativo: [true as boolean | null],
  });

  protected readonly unidades = toSignal(
    inject(UnidadesService)
      .ativas()
      .pipe(map((p) => p.content)),
    { initialValue: [] as Unidade[] },
  );

  protected readonly dados = signal<Usuario[]>([]);
  protected readonly total = signal(0);
  protected readonly carregando = signal(false);
  protected readonly pagina = signal({ page: 0, size: 20, sort: 'nome,asc' });

  constructor() {
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.pagina.update((p) => ({ ...p, page: 0 }));
      this.carregar();
    });
    this.carregar();
  }

  /** Acessos ligados do usuario. */
  protected ativos(u: Usuario): AcessoUsuario[] {
    return (u.acessos ?? []).filter((a) => a.ativo);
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
      sort: s.direction ? `${s.active},${s.direction}` : 'nome,asc',
    }));
    this.carregar();
  }

  abrirFormulario(usuario?: Usuario): void {
    this.dialog
      .open(GestorFormDialog, { data: usuario ?? null, autoFocus: 'first-tabbable' })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  alternarStatus(u: Usuario): void {
    const inativar = u.ativo;
    confirmar(this.dialog, {
      titulo: inativar ? 'Inativar usuário' : 'Reativar usuário',
      mensagem: inativar
        ? `Deseja inativar "${u.nome}"? A pessoa não conseguirá mais entrar nos sistemas.`
        : `Deseja reativar "${u.nome}"?`,
      confirmar: inativar ? 'Inativar' : 'Reativar',
      perigo: inativar,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatus(u.id, !u.ativo)),
      )
      .subscribe(() => {
        this.notificacao.sucesso(inativar ? 'Usuário inativado.' : 'Usuário reativado.');
        this.carregar();
      });
  }
}
