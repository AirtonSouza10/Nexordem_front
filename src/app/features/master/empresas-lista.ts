import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { PaginadorPt } from '../../shared/paginador-pt';
import { EmptyState, PageHeader, StatusBadge } from '../../shared/ui';
import { EmpresaFormDialog } from './empresa-form-dialog';
import { EmpresaMaster, EmpresaResumoMaster, SituacaoEmpresa, formatarCnpj } from './master.models';
import { MasterService } from './master.service';

/** Empresas da plataforma, com busca e situacao. */
@Component({
  selector: 'app-empresas-lista',
  imports: [
    FormsModule,
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    PageHeader,
    StatusBadge,
    EmptyState,
  ],
  providers: [{ provide: MatPaginatorIntl, useClass: PaginadorPt }],
  template: `
    <app-page-header
      titulo="Empresas"
      subtitulo="Clientes da plataforma e os sistemas liberados para cada um"
    >
      <button acoes mat-flat-button type="button" (click)="nova()">
        <mat-icon>add</mat-icon> Nova empresa
      </button>
    </app-page-header>

    <div class="filtros">
      <mat-form-field appearance="outline" class="busca" subscriptSizing="dynamic">
        <mat-label>Buscar por nome, identificador ou CNPJ</mat-label>
        <mat-icon matPrefix aria-hidden="true">search</mat-icon>
        <input matInput [ngModel]="busca" (ngModelChange)="buscar($event)" />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Situação</mat-label>
        <mat-select [ngModel]="situacao" (ngModelChange)="filtrarSituacao($event)">
          <mat-option [value]="null">Todas</mat-option>
          <mat-option value="ATIVA">Ativas</mat-option>
          <mat-option value="SUSPENSA">Suspensas</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    <div class="tabela-container">
      <table mat-table [dataSource]="empresas()" aria-label="Empresas">
        <ng-container matColumnDef="empresa">
          <th mat-header-cell *matHeaderCellDef>Empresa</th>
          <td mat-cell *matCellDef="let e">
            <a class="nome" [routerLink]="['/master/empresas', e.id]">{{ e.nomeExibicao }}</a>
            <div class="sub">{{ e.slug }}{{ e.cnpj ? ' · ' + cnpj(e.cnpj) : '' }}</div>
          </td>
        </ng-container>
        <ng-container matColumnDef="sistemas">
          <th mat-header-cell *matHeaderCellDef>Sistemas ativos</th>
          <td mat-cell *matCellDef="let e">{{ e.sistemas.length }}</td>
        </ng-container>
        <ng-container matColumnDef="usuarios">
          <th mat-header-cell *matHeaderCellDef>Usuários</th>
          <td mat-cell *matCellDef="let e">{{ e.usuarios }}</td>
        </ng-container>
        <ng-container matColumnDef="unidades">
          <th mat-header-cell *matHeaderCellDef>Unidades</th>
          <td mat-cell *matCellDef="let e">{{ e.unidades }}</td>
        </ng-container>
        <ng-container matColumnDef="situacao">
          <th mat-header-cell *matHeaderCellDef>Situação</th>
          <td mat-cell *matCellDef="let e">
            <app-status-badge
              [status]="e.situacao === 'ATIVA' ? 'ATIVO' : 'CANCELADO'"
              [rotulo]="e.situacao === 'ATIVA' ? 'Ativa' : 'Suspensa'"
            />
          </td>
        </ng-container>
        <ng-container matColumnDef="acoes">
          <th mat-header-cell *matHeaderCellDef class="acoes">
            <span class="cdk-visually-hidden">Ações</span>
          </th>
          <td mat-cell *matCellDef="let e" class="acoes">
            <a
              mat-icon-button
              [routerLink]="['/master/empresas', e.id]"
              [attr.aria-label]="'Abrir ' + e.nomeExibicao"
            >
              <mat-icon>chevron_right</mat-icon>
            </a>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="colunas"></tr>
        <tr mat-row *matRowDef="let row; columns: colunas"></tr>
        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell" [attr.colspan]="colunas.length">
            <app-empty-state compacto icone="apartment" titulo="Nenhuma empresa encontrada." />
          </td>
        </tr>
      </table>
      <mat-paginator
        [length]="total()"
        [pageIndex]="pagina"
        [pageSize]="tamanho"
        [pageSizeOptions]="[20, 50]"
        (page)="paginar($event)"
      />
    </div>
  `,
  styleUrls: ['../../shared/lista.scss'],
  styles: `
    .nome {
      font-weight: var(--nx-weight-semibold);
      color: var(--nx-text);
      text-decoration: none;
      &:hover {
        text-decoration: underline;
      }
    }
    .sub {
      font-size: var(--nx-text-xs);
      color: var(--nx-text-muted);
    }
  `,
})
export class EmpresasLista {
  private readonly service = inject(MasterService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly colunas = ['empresa', 'sistemas', 'usuarios', 'unidades', 'situacao', 'acoes'];
  protected readonly empresas = signal<EmpresaResumoMaster[]>([]);
  protected readonly total = signal(0);
  protected busca = '';
  protected situacao: SituacaoEmpresa | null = null;
  protected pagina = 0;
  protected tamanho = 20;
  private readonly busca$ = new Subject<string>();

  constructor() {
    this.busca$.pipe(debounceTime(300)).subscribe((b) => {
      this.busca = b;
      this.pagina = 0;
      this.carregar();
    });
    this.carregar();
  }

  protected cnpj(c: string): string {
    return formatarCnpj(c);
  }

  buscar(texto: string): void {
    this.busca$.next(texto);
  }

  filtrarSituacao(s: SituacaoEmpresa | null): void {
    this.situacao = s;
    this.pagina = 0;
    this.carregar();
  }

  paginar(e: PageEvent): void {
    this.pagina = e.pageIndex;
    this.tamanho = e.pageSize;
    this.carregar();
  }

  nova(): void {
    this.dialog
      .open(EmpresaFormDialog, { data: null, autoFocus: 'first-tabbable' })
      .afterClosed()
      .subscribe((e: EmpresaMaster | undefined) => {
        if (e) {
          this.router.navigate(['/master/empresas', e.id]);
        }
      });
  }

  private carregar(): void {
    this.service
      .empresas({
        busca: this.busca,
        situacao: this.situacao,
        page: this.pagina,
        size: this.tamanho,
      })
      .subscribe((p) => {
        this.empresas.set(p.content);
        this.total.set(p.page.totalElements);
      });
  }
}
