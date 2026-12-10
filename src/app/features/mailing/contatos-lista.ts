import { SelectionModel } from '@angular/cdk/collections';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule, Sort, SortDirection } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import {
  CategoriaContato,
  Contato,
  FiltroContatos,
  NOME_STATUS_CONTATO,
  StatusContato,
} from '../../core/models/mailing.models';
import { ExportacaoService } from '../../shared/exportacao.service';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, DataTable, EmptyState, PageHeader, StatusBadge } from '../../shared/ui';
import { ChipCategoria } from './chip-categoria';
import { ContatoFormDialog } from './contato-form-dialog';
import { MailingService } from './mailing.service';

@Component({
  selector: 'app-contatos-lista',
  imports: [
    RouterLink,
    MatTableModule,
    MatSortModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    PageHeader,
    DataTable,
    EmptyState,
    StatusBadge,
    ChipCategoria,
  ],
  templateUrl: './contatos-lista.html',
  styleUrl: '../../shared/lista.scss',
  styles: `
    .filtro {
      width: 200px;
    }
    .selecao {
      width: 1%;
      padding-right: 0;
    }
    td.mat-mdc-cell.selecao {
      min-width: 0;
    }
    @media (max-width: 720px) {
      .mat-column-organizacao,
      .mat-column-categoria {
        display: none;
      }
    }
    .aviso {
      font-size: 18px;
      width: 18px;
      height: 18px;
      vertical-align: middle;
      margin-left: 4px;
      color: var(--nx-error-text);
    }
    tr.marcada {
      background: var(--nx-navy-50);
    }
    button.perigo {
      color: var(--nx-error-text);
    }
  `,
})
export class ContatosLista {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly exportacao = inject(ExportacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);

  protected readonly colunas = ['selecao', 'nome', 'categoria', 'organizacao', 'status', 'acoes'];
  protected readonly statusLista: StatusContato[] = [
    'ATIVO',
    'DESCADASTRADO',
    'BOUNCE',
    'INVALIDO',
  ];
  protected readonly nomeStatus: Record<string, string> = NOME_STATUS_CONTATO;

  protected readonly categorias = signal<CategoriaContato[]>([]);
  protected readonly carregandoCategorias = signal(true);
  protected readonly dados = signal<Contato[]>([]);
  protected readonly total = signal(0);
  protected readonly carregando = signal(false);

  private readonly qp = this.rota.snapshot.queryParamMap;
  protected readonly termo = signal(this.qp.get('termo') ?? '');
  protected readonly categoriaId = signal<number | null>(
    Number(this.qp.get('categoriaId')) || null,
  );
  protected readonly status = signal<StatusContato | null>(
    (this.qp.get('status') as StatusContato) || null,
  );
  protected readonly pagina = signal({ page: 0, size: 20 });
  protected readonly ordem = signal<{ campo: string; direcao: SortDirection }>({
    campo: 'nome',
    direcao: 'asc',
  });

  protected readonly selecao = new SelectionModel<number>(true, []);
  protected readonly qtdSelecionados = signal(0);
  protected readonly todosMarcados = computed(
    () =>
      this.dados().length > 0 &&
      this.qtdSelecionados() > 0 &&
      this.dados().every((c) => this.selecao.isSelected(c.id)),
  );

  private unidadeAnterior: number | null = null;

  constructor() {
    this.selecao.changed.subscribe(() => this.qtdSelecionados.set(this.selecao.selected.length));
    effect(() => {
      const id = this.unidadeAtual.id();
      if (!id) return;
      untracked(() => {
        if (this.unidadeAnterior !== null && this.unidadeAnterior !== id) {
          this.categoriaId.set(null);
          this.selecao.clear();
        }
        this.unidadeAnterior = id;
        this.carregarCategorias(id);
        this.carregar();
      });
    });
  }

  private filtro(): FiltroContatos {
    const o = this.ordem();
    return {
      unidadeId: this.unidadeAtual.id()!,
      termo: this.termo(),
      categoriaId: this.categoriaId(),
      status: this.status(),
      page: this.pagina().page,
      size: this.pagina().size,
      sort: `${o.campo},${o.direcao || 'asc'}`,
    };
  }

  private carregarCategorias(unidadeId: number): void {
    this.carregandoCategorias.set(true);
    this.service.categorias(unidadeId).subscribe({
      next: (l) => {
        this.categorias.set(l);
        this.carregandoCategorias.set(false);
      },
      error: () => this.carregandoCategorias.set(false),
    });
  }

  carregar(): void {
    if (!this.unidadeAtual.id()) return;
    this.carregando.set(true);
    this.service.contatos(this.filtro()).subscribe({
      next: (p) => {
        this.dados.set(p.content);
        this.total.set(p.page.totalElements);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
    this.router.navigate([], {
      relativeTo: this.rota,
      replaceUrl: true,
      queryParams: {
        termo: this.termo() || null,
        categoriaId: this.categoriaId(),
        status: this.status(),
      },
    });
  }

  buscar(t: string): void {
    this.termo.set(t);
    this.pagina.update((p) => ({ ...p, page: 0 }));
    this.carregar();
  }

  filtrar(campo: 'categoriaId' | 'status', valor: number | StatusContato | null): void {
    if (campo === 'categoriaId') this.categoriaId.set(valor as number | null);
    else this.status.set(valor as StatusContato | null);
    this.pagina.update((p) => ({ ...p, page: 0 }));
    this.carregar();
  }

  paginar(e: PageEvent): void {
    this.pagina.set({ page: e.pageIndex, size: e.pageSize });
    this.carregar();
  }

  ordenar(s: Sort): void {
    this.ordem.set({ campo: s.direction ? s.active : 'nome', direcao: s.direction || 'asc' });
    this.pagina.update((p) => ({ ...p, page: 0 }));
    this.carregar();
  }

  alternarTodos(): void {
    if (this.todosMarcados()) this.dados().forEach((c) => this.selecao.deselect(c.id));
    else this.selecao.select(...this.dados().map((c) => c.id));
  }

  novo(): void {
    this.dialog
      .open(ContatoFormDialog, {
        data: {
          unidadeId: this.unidadeAtual.id()!,
          categorias: this.categorias().filter((c) => c.ativo),
          categoriaId: this.categoriaId(),
        },
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  editar(c: Contato): void {
    this.dialog
      .open(ContatoFormDialog, {
        data: { unidadeId: c.unidadeId, categorias: this.categorias(), contato: c },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  moverSelecionados(categoriaId: number): void {
    const ids = [...this.selecao.selected];
    this.service.lote(this.unidadeAtual.id()!, ids, 'MOVER', categoriaId).subscribe((r) => {
      this.notificacao.sucesso(`${r.afetados} contato(s) movido(s).`);
      this.selecao.clear();
      this.carregar();
      this.carregarCategorias(this.unidadeAtual.id()!);
    });
  }

  excluirSelecionados(): void {
    const ids = [...this.selecao.selected];
    confirmar(this.dialog, {
      titulo: `Excluir ${ids.length} contato(s)?`,
      mensagem:
        'Os contatos saem da base do mailing. Quem pediu descadastro continua na lista de supressão. Esta ação não pode ser desfeita.',
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.lote(this.unidadeAtual.id()!, ids, 'EXCLUIR')),
      )
      .subscribe((r) => {
        this.notificacao.sucesso(`${r.afetados} contato(s) excluído(s).`);
        this.selecao.clear();
        this.carregar();
      });
  }

  exportar(): void {
    this.service.exportar(this.filtro());
  }

  exportarSelecionados(): void {
    this.service.exportar(this.filtro(), [...this.selecao.selected]);
  }
}
