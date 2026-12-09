import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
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
import {
  AcaoAuditoria,
  NOME_ACAO,
  NOME_ENTIDADE,
  RegistroAuditoria,
} from '../../core/models/auditoria.models';
import { GestoresService } from '../gestores/gestores.service';
import {
  autorDoRegistro,
  descricaoDoRegistro,
  linkDoRegistro,
  Mudanca,
  mudancas,
} from './auditoria';
import { AuditoriaService } from './auditoria.service';
import { EmptyState, PageHeader } from '../../shared/ui';

/** Historico de alteracoes (somente SUPER_ADMIN). Aceita ?entidade=Pessoa&entidadeId=10 na URL. */
@Component({
  selector: 'app-auditoria-lista',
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
  templateUrl: './auditoria-lista.html',
  styleUrls: ['../../shared/lista.scss', './auditoria-lista.scss'],
})
export class AuditoriaLista {
  /** Filtros iniciais vindos da URL (links "Histórico" das fichas). */
  readonly entidade = input<string>();
  readonly entidadeId = input<string>();

  private readonly service = inject(AuditoriaService);

  protected readonly nomeAcao: Record<string, string> = NOME_ACAO;
  protected readonly acoes = Object.keys(NOME_ACAO) as AcaoAuditoria[];
  protected readonly colunas = ['dataHora', 'usuario', 'acao', 'registro', 'expandir'];
  protected readonly entidades = toSignal(this.service.entidades(), {
    initialValue: [] as string[],
  });
  protected readonly usuarios = toSignal(
    inject(GestoresService)
      .listar({ size: 200 })
      .pipe(map((p) => p.content)),
    { initialValue: [] },
  );

  protected readonly filtros = inject(FormBuilder).group({
    entidade: [null as string | null],
    entidadeId: [null as number | null],
    usuarioId: [null as number | null],
    acao: [null as AcaoAuditoria | null],
    de: [''],
    ate: [''],
  });

  protected readonly dados = signal<RegistroAuditoria[]>([]);
  protected readonly total = signal(0);
  protected readonly carregando = signal(false);
  protected readonly pagina = signal({ page: 0, size: 20 });
  protected readonly aberto = signal<number | null>(null);
  private readonly cacheMudancas = new Map<number, Mudanca[]>();

  constructor() {
    // Aplica os filtros da URL uma vez, antes da primeira busca
    effect(() => {
      const entidade = this.entidade() ?? null;
      const id = Number(this.entidadeId()) || null;
      this.filtros.patchValue({ entidade, entidadeId: id }, { emitEvent: false });
      this.recarregar();
    });
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => this.recarregar());
  }

  recarregar(): void {
    this.pagina.update((p) => ({ ...p, page: 0 }));
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.listar({ ...this.filtros.getRawValue(), ...this.pagina() }).subscribe({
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
      entidade: null,
      entidadeId: null,
      usuarioId: null,
      acao: null,
      de: '',
      ate: '',
    });
  }

  alternar(r: RegistroAuditoria): void {
    this.aberto.update((id) => (id === r.id ? null : r.id));
  }

  mudancasDe(r: RegistroAuditoria): Mudanca[] {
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
  protected readonly link = linkDoRegistro;
}
