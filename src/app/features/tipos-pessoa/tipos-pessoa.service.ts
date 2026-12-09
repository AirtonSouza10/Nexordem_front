import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Cargo, TipoPessoaInfo } from '../../core/models/comissoes.models';

export interface TipoPessoaRequest {
  nome: string;
  cargoPadrao: Cargo;
  permiteDiretoria: boolean;
  publico: boolean;
}

/** Tipos de pessoa cadastrados (carregados uma vez e mantidos em memoria). */
@Injectable({ providedIn: 'root' })
export class TiposPessoaService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/tipos-pessoa`;
  private carregado = false;

  private readonly lista = signal<TipoPessoaInfo[]>([]);
  readonly todos = this.lista.asReadonly();
  readonly ativos = computed(() => this.lista().filter((t) => t.ativo));

  constructor() {
    this.carregar();
  }

  /** Garante a lista carregada (chamar no construtor das telas que usam tipos). */
  carregar(forcar = false): void {
    if (this.carregado && !forcar) return;
    this.carregado = true;
    this.http.get<TipoPessoaInfo[]>(this.api).subscribe({
      next: (l) => this.lista.set(l),
      error: () => (this.carregado = false),
    });
  }

  info(codigo: string | null | undefined): TipoPessoaInfo | undefined {
    return this.lista().find((t) => t.codigo === codigo);
  }

  nome(codigo: string | null | undefined): string {
    return this.info(codigo)?.nome ?? codigo ?? '';
  }

  cargos(codigo: string | null | undefined): Cargo[] {
    return this.info(codigo)?.cargosPermitidos ?? [];
  }

  exigeOab(codigo: string | null | undefined): boolean {
    return !!this.info(codigo)?.exigeOab;
  }

  estudante(codigo: string | null | undefined): boolean {
    return this.info(codigo)?.cargoPadrao === 'ESTUDANTE';
  }

  /** Primeiro tipo ativo cujo cargo padrao e o informado (ex.: sugerir tipo a partir do cargo). */
  porCargo(cargo: Cargo | null | undefined): string | undefined {
    const padrao: Cargo = cargo === 'ESTUDANTE' || cargo === 'OUVINTE' ? cargo : 'MEMBRO';
    const candidatos = this.ativos().filter((t) => t.cargoPadrao === padrao);
    return (candidatos.find((t) => t.permiteDiretoria) ?? candidatos[0])?.codigo;
  }

  criar(dados: TipoPessoaRequest): Observable<TipoPessoaInfo> {
    return this.http.post<TipoPessoaInfo>(this.api, dados).pipe(tap(() => this.carregar(true)));
  }

  atualizar(id: number, dados: TipoPessoaRequest): Observable<TipoPessoaInfo> {
    return this.http
      .put<TipoPessoaInfo>(`${this.api}/${id}`, dados)
      .pipe(tap(() => this.carregar(true)));
  }

  alterarStatus(id: number, ativo: boolean): Observable<TipoPessoaInfo> {
    return this.http
      .patch<TipoPessoaInfo>(`${this.api}/${id}/status`, { ativo })
      .pipe(tap(() => this.carregar(true)));
  }
}
