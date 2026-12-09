import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import {
  Cargo,
  Comissao,
  GrupoVinculo,
  StatusContato,
  StatusDiretoria,
  StatusVinculo,
  Vinculo,
} from '../../core/models/comissoes.models';

@Injectable({ providedIn: 'root' })
export class ComissoesService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  listar(
    unidadeId: number,
    filtro: {
      nome?: string | null;
      statusDiretoria?: StatusDiretoria | null;
      ativo?: boolean | null;
    },
  ): Observable<Pagina<Comissao>> {
    return this.http.get<Pagina<Comissao>>(`${this.api}/unidades/${unidadeId}/comissoes`, {
      params: montarParams({ ...filtro, size: 200, sort: 'nome' }),
    });
  }

  buscar(id: number): Observable<Comissao> {
    return this.http.get<Comissao>(`${this.api}/comissoes/${id}`);
  }

  criar(
    unidadeId: number,
    dados: { nome: string; descricao: string | null },
  ): Observable<Comissao> {
    return this.http.post<Comissao>(`${this.api}/unidades/${unidadeId}/comissoes`, dados);
  }

  atualizar(id: number, dados: { nome: string; descricao: string | null }): Observable<Comissao> {
    return this.http.put<Comissao>(`${this.api}/comissoes/${id}`, dados);
  }

  alterarStatus(id: number, ativo: boolean): Observable<Comissao> {
    return this.http.patch<Comissao>(`${this.api}/comissoes/${id}/status`, { ativo });
  }

  alterarStatusDiretoria(
    id: number,
    automatico: boolean,
    statusDiretoria?: StatusDiretoria,
  ): Observable<Comissao> {
    return this.http.patch<Comissao>(`${this.api}/comissoes/${id}/status-diretoria`, {
      automatico,
      statusDiretoria: statusDiretoria ?? null,
    });
  }

  vinculos(
    comissaoId: number,
    filtro: { grupo?: GrupoVinculo | null; status?: StatusVinculo | null },
  ): Observable<Pagina<Vinculo>> {
    return this.http.get<Pagina<Vinculo>>(`${this.api}/comissoes/${comissaoId}/vinculos`, {
      params: montarParams({ ...filtro, size: 500 }),
    });
  }

  adicionarIntegrante(
    comissaoId: number,
    dados: {
      pessoaId: number;
      cargo: Cargo;
      statusContato: StatusContato | null;
      observacoes: string | null;
    },
  ): Observable<Vinculo> {
    return this.http.post<Vinculo>(`${this.api}/comissoes/${comissaoId}/vinculos`, dados);
  }

  atualizarVinculo(
    id: number,
    dados: { cargo: Cargo; statusContato: StatusContato | null; observacoes: string | null },
  ): Observable<Vinculo> {
    return this.http.put<Vinculo>(`${this.api}/vinculos/${id}`, dados);
  }

  removerVinculo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/vinculos/${id}`);
  }
}
