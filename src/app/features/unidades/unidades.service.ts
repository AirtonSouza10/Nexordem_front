import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagina, TipoUnidade } from '../../core/models/auth.models';
import { Unidade, UnidadeRequest } from '../../core/models/cadastros.models';
import { montarParams } from '../../core/http/params';

export interface FiltroUnidades {
  nome?: string | null;
  tipo?: TipoUnidade | null;
  ativo?: boolean | null;
  unidadePaiId?: number | null;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
export class UnidadesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/unidades`;

  listar(filtro: FiltroUnidades): Observable<Pagina<Unidade>> {
    return this.http.get<Pagina<Unidade>>(this.url, { params: montarParams({ ...filtro }) });
  }

  /** Todas as unidades ativas visiveis ao usuario (para selects). */
  ativas(tipo?: TipoUnidade): Observable<Pagina<Unidade>> {
    return this.listar({ ativo: true, tipo: tipo ?? null, size: 500, sort: 'nome' });
  }

  criar(dados: UnidadeRequest): Observable<Unidade> {
    return this.http.post<Unidade>(this.url, dados);
  }

  atualizar(id: number, dados: UnidadeRequest): Observable<Unidade> {
    return this.http.put<Unidade>(`${this.url}/${id}`, dados);
  }

  alterarStatus(id: number, ativo: boolean): Observable<Unidade> {
    return this.http.patch<Unidade>(`${this.url}/${id}/status`, { ativo });
  }
}
