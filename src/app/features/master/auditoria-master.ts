import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { debounceTime, map } from 'rxjs';
import { AcaoAuditoria, NOME_ACAO, NOME_ENTIDADE } from '../../core/models/auditoria.models';
import { EmptyState, PageHeader } from '../../shared/ui';
import { autorDoRegistro, descricaoDoRegistro, Mudanca, mudancas } from '../auditoria/auditoria';
import { AutorAuditoria, NOME_AUTOR, RegistroAuditoriaMaster } from './master.models';
import { MasterService } from './master.service';

/**
 * Auditoria do painel master: o que o administrador master e os administradores das empresas fizeram,
 * em todas as empresas ou em uma. As acoes dos demais usuarios ficam na auditoria de cada empresa.
 */
@Component({
  selector: 'app-auditoria-master',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressBarModule,
    PageHeader,
    EmptyState,
  ],
  templateUrl: './auditoria-master.html',
  styleUrls: ['../../shared/lista.scss', '../auditoria/auditoria-lista.scss'],
})
export class AuditoriaMaster {
  private readonly service = inject(MasterService);

  protected readonly nomeAcao: Record<string, string> = NOME_ACAO;
  protected readonly acoes = Object.keys(NOME_ACAO) as AcaoAuditoria[];
  protected readonly nomeAutor: Record<string, string> = NOME_AUTOR;
  protected readonly autores = Object.keys(NOME_AUTOR) as AutorAuditoria[];
  protected readonly colunas = ['dataHora', 'usuario', 'empresa', 'acao', 'registro', 'expandir'];
  protected readonly entidades = toSignal(this.service.entidadesAuditadas(), {
    initialValue: [] as string[],
  });
  protected readonly empresas = toSignal(
    this.service.empresas({ page: 0, size: 200 }).pipe(map((p) => p.content)),
    { initialValue: [] },
  );

  protected readonly filtros = inject(FormBuilder).group({
    autor: [null as AutorAuditoria | null],
    empresaId: [null as number | null],
    entidade: [null as string | null],
    acao: [null as AcaoAuditoria | null],
    de: [''],
    ate: [''],
  });

  protected readonly dados = signal<RegistroAuditoriaMaster[]>([]);
  protected readonly total = signal(0);
  protected readonly carregando = signal(false);
  protected readonly pagina = signal({ page: 0, size: 20 });
  protected readonly aberto = signal<number | null>(null);
  private readonly cacheMudancas = new Map<number, Mudanca[]>();

  constructor() {
    this.carregar();
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.pagina.update((p) => ({ ...p, page: 0 }));
      this.carregar();
    });
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.auditoria({ ...this.filtros.getRawValue(), ...this.pagina() }).subscribe({
      next: (p) => {
        this.dados.set(p.content);
        this.total.set(p.page.totalElements);
        this.aberto.set(null);
        this.cacheMudancas.clear();
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  mudarPagina(e: PageEvent): void {
    this.pagina.set({ page: e.pageIndex, size: e.pageSize });
    this.carregar();
  }

  limpar(): void {
    this.filtros.reset({
      autor: null,
      empresaId: null,
      entidade: null,
      acao: null,
      de: '',
      ate: '',
    });
  }

  alternar(r: RegistroAuditoriaMaster): void {
    this.aberto.update((id) => (id === r.id ? null : r.id));
  }

  mudancasDe(r: RegistroAuditoriaMaster): Mudanca[] {
    let m = this.cacheMudancas.get(r.id);
    if (!m) {
      m = mudancas(r.dadosAntes, r.dadosDepois);
      this.cacheMudancas.set(r.id, m);
    }
    return m;
  }

  nomeEntidade(e: string): string {
    return NOME_ENTIDADE[e] ?? e;
  }

  protected readonly autor = autorDoRegistro;
  protected readonly descricao = descricaoDoRegistro;
}
