import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CategoriaParticipante,
  CategoriaRequest,
  RegraDesconto,
  RegraRequest,
} from '../../core/models/eventos.models';

/** Categorias de participante (lista em memoria) e descontos padrao. */
@Injectable({ providedIn: 'root' })
export class PrecosService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private carregado = false;

  private readonly lista = signal<CategoriaParticipante[]>([]);
  readonly categorias = this.lista.asReadonly();
  readonly categoriasAtivas = computed(() => this.lista().filter((c) => c.ativo));

  carregarCategorias(forcar = false): void {
    if (this.carregado && !forcar) return;
    this.carregado = true;
    this.http.get<CategoriaParticipante[]>(`${this.api}/categorias-participante`).subscribe({
      next: (l) => this.lista.set(l),
      error: () => (this.carregado = false),
    });
  }

  salvarCategoria(id: number | null, dados: CategoriaRequest): Observable<CategoriaParticipante> {
    const req = id
      ? this.http.put<CategoriaParticipante>(`${this.api}/categorias-participante/${id}`, dados)
      : this.http.post<CategoriaParticipante>(`${this.api}/categorias-participante`, dados);
    return req.pipe(tap(() => this.carregarCategorias(true)));
  }

  alterarStatusCategoria(id: number, ativo: boolean): Observable<CategoriaParticipante> {
    return this.http
      .patch<CategoriaParticipante>(`${this.api}/categorias-participante/${id}/status`, { ativo })
      .pipe(tap(() => this.carregarCategorias(true)));
  }

  // descontos padrao
  modelos(): Observable<RegraDesconto[]> {
    return this.http.get<RegraDesconto[]>(`${this.api}/regras-desconto`);
  }

  salvarModelo(id: number | null, dados: RegraRequest): Observable<RegraDesconto> {
    return id
      ? this.http.put<RegraDesconto>(`${this.api}/regras-desconto/${id}`, dados)
      : this.http.post<RegraDesconto>(`${this.api}/regras-desconto`, dados);
  }

  excluirModelo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/regras-desconto/${id}`);
  }
}
