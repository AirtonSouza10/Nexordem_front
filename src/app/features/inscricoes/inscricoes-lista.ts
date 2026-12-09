import { SelectionModel } from '@angular/cdk/collections';
import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { debounceTime, filter, Observable, switchMap } from 'rxjs';
import { Comissao, NOME_CARGO, TipoPessoa, Vinculo } from '../../core/models/comissoes.models';
import { NOME_ORIGEM, ResultadoLote } from '../../core/models/inscricoes.models';
import { formatarTelefone } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { ComissoesService } from '../comissoes/comissoes.service';
import { DadosDecisao, DecisaoDialog, ResultadoDecisao } from './decisao-dialog';
import { InscricoesService } from './inscricoes.service';
import { ExportacaoService } from '../../shared/exportacao.service';
import { TiposPessoaService } from '../tipos-pessoa/tipos-pessoa.service';
import { EmptyState, PageHeader } from '../../shared/ui';

@Component({
  selector: 'app-inscricoes-lista',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    MatTableModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
  ],
  templateUrl: './inscricoes-lista.html',
  styleUrls: ['../../shared/lista.scss'],
  styles: `
    .barra-lote {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      padding: 8px 16px;
      margin-bottom: 12px;
      border-radius: 12px;
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }
    .barra-lote span {
      flex: 1;
    }
    .filtros mat-form-field.data {
      width: 160px;
    }
  `,
})
export class InscricoesLista {
  /** Filtro inicial vindo da URL (ex.: link a partir do detalhe da comissao). */
  readonly comissaoId = input<string>();

  private readonly service = inject(InscricoesService);
  private readonly comissoesService = inject(ComissoesService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly exportacao = inject(ExportacaoService);

  protected readonly nomeCargo = NOME_CARGO;
  protected readonly tipos = inject(TiposPessoaService);
  protected readonly nomeOrigem = NOME_ORIGEM;
  protected readonly telefone = formatarTelefone;
  protected readonly colunas = [
    'selecao',
    'nome',
    'comissao',
    'cargo',
    'documento',
    'contato',
    'data',
    'acoes',
  ];

  protected readonly filtros = inject(FormBuilder).group({
    comissaoId: [null as number | null],
    tipo: [null as TipoPessoa | null],
    de: [''],
    ate: [''],
    termo: [''],
  });

  protected readonly comissoes = signal<Comissao[]>([]);
  protected readonly dados = signal<Vinculo[]>([]);
  protected readonly total = signal(0);
  protected readonly carregando = signal(false);
  protected readonly pagina = signal({ page: 0, size: 20 });
  protected readonly selecao = new SelectionModel<number>(true, []);
  protected readonly qtdSelecionadas = signal(0);
  protected readonly todosMarcados = computed(
    () => this.dados().length > 0 && this.qtdSelecionadas() === this.dados().length,
  );

  constructor() {
    this.selecao.changed.subscribe(() => this.qtdSelecionadas.set(this.selecao.selected.length));
    effect(() => {
      const id = this.unidadeAtual.id();
      if (!id) return;
      this.comissoesService.listar(id, { ativo: null }).subscribe((p) => {
        this.comissoes.set(p.content);
        const inicial = Number(this.comissaoId());
        const valida = p.content.some((c) => c.id === inicial);
        this.filtros.controls.comissaoId.setValue(valida ? inicial : null, { emitEvent: false });
        this.recarregar();
      });
    });
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => this.recarregar());
  }

  recarregar(): void {
    this.pagina.update((p) => ({ ...p, page: 0 }));
    this.carregar();
  }

  carregar(): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    const f = this.filtros.getRawValue();
    this.carregando.set(true);
    this.service
      .listar({ ...f, unidadeId, status: 'PENDENTE' }, this.pagina().page, this.pagina().size)
      .subscribe({
        next: (p) => {
          this.dados.set(p.content);
          this.total.set(p.page.totalElements);
          this.selecao.clear();
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }

  exportar(): void {
    const unidadeId = this.unidadeAtual.id();
    if (unidadeId)
      this.exportacao.inscricoes({ ...this.filtros.getRawValue(), unidadeId, status: 'PENDENTE' });
  }

  mudarPagina(e: PageEvent): void {
    this.pagina.set({ page: e.pageIndex, size: e.pageSize });
    this.carregar();
  }

  alternarTodos(): void {
    if (this.todosMarcados()) this.selecao.clear();
    else this.selecao.select(...this.dados().map((v) => v.id));
  }

  documento(v: Vinculo): string {
    return (
      [v.oabNumero ? `OAB ${v.oabNumero}/${v.oabUf}` : null, v.cpfMascarado]
        .filter(Boolean)
        .join(' · ') || '—'
    );
  }

  aprovar(v: Vinculo): void {
    this.service.aprovar(v.id).subscribe(() => {
      this.notificacao.sucesso(`${v.pessoaNome} aprovado(a) em ${v.comissaoNome}.`);
      this.carregar();
    });
  }

  aprovarComCargo(v: Vinculo): void {
    this.decidir({
      acao: 'aprovar',
      titulo: 'Aprovar inscrição',
      descricao: `${v.pessoaNome} em ${v.comissaoNome}. Escolha o cargo e o status de contato.`,
      tipoPessoa: v.pessoaTipo,
      cargo: v.cargo,
    })
      .pipe(
        switchMap((r) =>
          this.service.aprovar(v.id, { cargo: r.cargo, statusContato: r.statusContato }),
        ),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Inscrição aprovada.');
        this.carregar();
      });
  }

  rejeitar(v: Vinculo): void {
    this.decidir({
      acao: 'rejeitar',
      titulo: 'Rejeitar inscrição',
      descricao: `Rejeitar a inscrição de ${v.pessoaNome} em ${v.comissaoNome}?`,
    })
      .pipe(switchMap((r) => this.service.rejeitar(v.id, r.motivo ?? null)))
      .subscribe(() => {
        this.notificacao.sucesso('Inscrição rejeitada.');
        this.carregar();
      });
  }

  aprovarSelecionadas(): void {
    const ids = [...this.selecao.selected];
    this.decidir({
      acao: 'aprovar',
      titulo: 'Aprovar inscrições',
      descricao: `Aprovar ${ids.length} inscrição(ões) no cargo pedido?`,
    })
      .pipe(switchMap(() => this.service.aprovarLote(ids)))
      .subscribe((r) => this.concluirLote(r, 'aprovada(s)'));
  }

  rejeitarSelecionadas(): void {
    const ids = [...this.selecao.selected];
    this.decidir({
      acao: 'rejeitar',
      titulo: 'Rejeitar inscrições',
      descricao: `Rejeitar ${ids.length} inscrição(ões)?`,
    })
      .pipe(switchMap((r) => this.service.rejeitarLote(ids, r.motivo ?? null)))
      .subscribe((r) => this.concluirLote(r, 'rejeitada(s)'));
  }

  private concluirLote(r: ResultadoLote, verbo: string): void {
    if (r.falhas.length === 0) {
      this.notificacao.sucesso(`${r.processados.length} inscrição(ões) ${verbo}.`);
    } else {
      const nomes = new Map(this.dados().map((v) => [v.id, v.pessoaNome]));
      const detalhe = r.falhas
        .slice(0, 3)
        .map((f) => `${nomes.get(f.id) ?? '#' + f.id}: ${f.mensagem}`)
        .join(' ');
      this.snack.open(
        `${r.processados.length} ${verbo}, ${r.falhas.length} não processada(s). ${detalhe}`,
        'OK',
        { duration: 12000, panelClass: 'snack-erro' },
      );
    }
    this.carregar();
  }

  private decidir(dados: DadosDecisao): Observable<ResultadoDecisao> {
    return this.dialog
      .open<DecisaoDialog, DadosDecisao, ResultadoDecisao>(DecisaoDialog, { data: dados })
      .afterClosed()
      .pipe(filter((r): r is ResultadoDecisao => !!r));
  }
}
