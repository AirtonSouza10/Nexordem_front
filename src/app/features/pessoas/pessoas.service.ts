import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import {
  Pessoa,
  PessoaRequest,
  PessoaResumo,
  PessoaVinculo,
  TipoPessoa,
} from '../../core/models/comissoes.models';

export interface FiltroPessoas {
  termo?: string | null;
  tipo?: TipoPessoa | null;
  ativo?: boolean | null;
  unidadeId?: number | null;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
export class PessoasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/pessoas`;

  listar(filtro: FiltroPessoas): Observable<Pagina<PessoaResumo>> {
    return this.http.get<Pagina<PessoaResumo>>(this.url, { params: montarParams({ ...filtro }) });
  }

  /** Procura em todo o cadastro pelo CPF ou OAB; null se nao existir. */
  porDocumento(doc: {
    cpf?: string | null;
    oabNumero?: string | null;
    oabUf?: string | null;
  }): Observable<PessoaResumo | null> {
    return this.http
      .get<PessoaResumo>(`${this.url}/documento`, {
        params: montarParams(doc),
        observe: 'response',
      })
      .pipe(map((r) => (r.status === 200 ? r.body : null)));
  }

  buscar(id: number): Observable<Pessoa> {
    return this.http.get<Pessoa>(`${this.url}/${id}`);
  }

  vinculos(id: number): Observable<PessoaVinculo[]> {
    return this.http.get<PessoaVinculo[]>(`${this.url}/${id}/vinculos`);
  }

  criar(dados: PessoaRequest): Observable<Pessoa> {
    return this.http.post<Pessoa>(this.url, dados);
  }

  atualizar(id: number, dados: PessoaRequest): Observable<Pessoa> {
    return this.http.put<Pessoa>(`${this.url}/${id}`, dados);
  }

  alterarStatus(id: number, ativo: boolean): Observable<Pessoa> {
    return this.http.patch<Pessoa>(`${this.url}/${id}/status`, { ativo });
  }
}
