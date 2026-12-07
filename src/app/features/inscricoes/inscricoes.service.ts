import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagina } from '../../core/models/auth.models';
import { TipoPessoaInfo, Vinculo } from '../../core/models/comissoes.models';
import {
  Aprovacao,
  ComissaoPublica,
  FiltroInscricoes,
  InscricaoPublica,
  ResultadoLote,
  UnidadePublica,
} from '../../core/models/inscricoes.models';
import { montarParams } from '../../core/http/params';

@Injectable({ providedIn: 'root' })
export class InscricoesService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  // ---- publico (sem login)
  unidadesPublicas(): Observable<UnidadePublica[]> {
    return this.http.get<UnidadePublica[]>(`${this.api}/publico/unidades`);
  }

  tiposPublicos(): Observable<TipoPessoaInfo[]> {
    return this.http.get<TipoPessoaInfo[]>(`${this.api}/publico/tipos-pessoa`);
  }

  comissoesPublicas(unidadeId: number): Observable<ComissaoPublica[]> {
    return this.http.get<ComissaoPublica[]>(`${this.api}/publico/unidades/${unidadeId}/comissoes`);
  }

  inscrever(dados: InscricaoPublica): Observable<{ mensagem: string }> {
    return this.http.post<{ mensagem: string }>(`${this.api}/publico/inscricoes`, dados);
  }

  // ---- gestao
  listar(filtro: FiltroInscricoes, page = 0, size = 20): Observable<Pagina<Vinculo>> {
    return this.http.get<Pagina<Vinculo>>(`${this.api}/inscricoes`, {
      params: montarParams({ ...filtro, page, size }),
    });
  }

  aprovar(id: number, dados: Aprovacao = {}): Observable<Vinculo> {
    return this.http.post<Vinculo>(`${this.api}/vinculos/${id}/aprovar`, dados);
  }

  rejeitar(id: number, motivo: string | null): Observable<Vinculo> {
    return this.http.post<Vinculo>(`${this.api}/vinculos/${id}/rejeitar`, { motivo });
  }

  aprovarLote(ids: number[]): Observable<ResultadoLote> {
    return this.http.post<ResultadoLote>(`${this.api}/inscricoes/aprovar-lote`, { ids });
  }

  rejeitarLote(ids: number[], motivo: string | null): Observable<ResultadoLote> {
    return this.http.post<ResultadoLote>(`${this.api}/inscricoes/rejeitar-lote`, { ids, motivo });
  }
}
