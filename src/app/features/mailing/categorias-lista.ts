import { Component, computed, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { CategoriaContato } from '../../core/models/mailing.models';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { DataTable, PageHeader, StatusBadge } from '../../shared/ui';
import { CategoriaFormDialog } from './categoria-form-dialog';
import { ChipCategoria } from './chip-categoria';
import { ExcluirCategoriaDialog } from './excluir-categoria-dialog';
import { MailingService } from './mailing.service';

@Component({
  selector: 'app-categorias-contato',
  imports: [
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    PageHeader,
    DataTable,
    StatusBadge,
    ChipCategoria,
  ],
  template: `
    <app-page-header
      titulo="Categorias de contato"
      subtitulo="Áreas de interesse usadas para segmentar as campanhas. Cada contato pertence a uma categoria."
    >
      <button mat-flat-button acoes (click)="nova()" [disabled]="!unidadeAtual.id()">
        <mat-icon>add</mat-icon> Nova categoria
      </button>
    </app-page-header>

    <app-data-table
      placeholderBusca="Buscar categoria"
      [carregando]="carregando()"
      [total]="filtradas().length"
      [semPaginacao]="true"
      tituloVazio="Nenhuma categoria ainda"
      descricaoVazio="Crie categorias como Previdenciário, Trabalhista, Família ou Imprensa para organizar os contatos."
      (busca)="termo.set($event)"
    >
      <div filtros class="totais">
        <strong>{{ totalAtivos() }}</strong> contatos ativos em
        <strong>{{ categorias().length }}</strong> categorias
      </div>
      <button mat-flat-button vazio-acao (click)="nova()">
        <mat-icon>add</mat-icon> Criar a primeira categoria
      </button>
      <table mat-table [dataSource]="filtradas()">
        <ng-container matColumnDef="nome">
          <th mat-header-cell *matHeaderCellDef>Categoria</th>
          <td mat-cell *matCellDef="let c">
            <app-chip-categoria [nome]="c.nome" [cor]="c.cor" />
            @if (!c.ativo) {
              <app-status-badge status="INATIVO" rotulo="Inativa" />
            }
            @if (c.descricao) {
              <div class="secundario">{{ c.descricao }}</div>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="ativos">
          <th mat-header-cell *matHeaderCellDef class="num">Ativos</th>
          <td mat-cell *matCellDef="let c" class="num">
            <a
              class="link"
              [routerLink]="['/mailing/contatos']"
              [queryParams]="{ categoriaId: c.id, status: 'ATIVO' }"
              >{{ c.totalAtivos }}</a
            >
          </td>
        </ng-container>
        <ng-container matColumnDef="total">
          <th mat-header-cell *matHeaderCellDef class="num">Total</th>
          <td mat-cell *matCellDef="let c" class="num">
            <a
              class="link"
              [routerLink]="['/mailing/contatos']"
              [queryParams]="{ categoriaId: c.id }"
              >{{ c.totalContatos }}</a
            >
            @if (c.totalContatos > c.totalAtivos) {
              <div class="secundario">{{ c.totalContatos - c.totalAtivos }} sem receber</div>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="acoes">
          <th mat-header-cell *matHeaderCellDef class="acoes"></th>
          <td mat-cell *matCellDef="let c" class="acoes">
            <button mat-icon-button (click)="editar(c)" matTooltip="Editar" aria-label="Editar">
              <mat-icon>edit</mat-icon>
            </button>
            <button
              mat-icon-button
              [matMenuTriggerFor]="menu"
              aria-label="Mais ações"
              matTooltip="Mais ações"
            >
              <mat-icon>more_vert</mat-icon>
            </button>
            <mat-menu #menu="matMenu">
              <button mat-menu-item (click)="excluir(c)">
                <mat-icon>delete</mat-icon> Excluir
              </button>
            </mat-menu>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="colunas"></tr>
        <tr mat-row *matRowDef="let row; columns: colunas"></tr>
      </table>
    </app-data-table>
  `,
  styleUrl: '../../shared/lista.scss',
  styles: `
    .totais {
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    app-status-badge {
      margin-left: 8px;
    }
  `,
})
export class CategoriasLista {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  protected readonly unidadeAtual = inject(UnidadeAtualService);

  protected readonly colunas = ['nome', 'ativos', 'total', 'acoes'];
  protected readonly categorias = signal<CategoriaContato[]>([]);
  protected readonly carregando = signal(false);
  protected readonly termo = signal('');
  protected readonly filtradas = computed(() => {
    const t = this.termo().toLowerCase();
    return this.categorias().filter((c) => !t || c.nome.toLowerCase().includes(t));
  });
  protected readonly totalAtivos = computed(() =>
    this.categorias().reduce((s, c) => s + c.totalAtivos, 0),
  );

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) this.carregar();
    });
  }

  carregar(): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.carregando.set(true);
    this.service.categorias(id).subscribe({
      next: (l) => {
        this.categorias.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  nova(): void {
    this.abrir();
  }

  editar(c: CategoriaContato): void {
    this.abrir(c);
  }

  private abrir(categoria?: CategoriaContato): void {
    this.dialog
      .open(CategoriaFormDialog, { data: { unidadeId: this.unidadeAtual.id()!, categoria } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  excluir(c: CategoriaContato): void {
    this.dialog
      .open(ExcluirCategoriaDialog, {
        data: { categoria: c, outras: this.categorias().filter((o) => o.id !== c.id) },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }
}
