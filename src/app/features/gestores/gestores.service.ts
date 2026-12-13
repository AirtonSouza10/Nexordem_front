import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina, Perfil } from '../../core/models/auth.models';
import { SistemaDisponivel, Usuario, UsuarioRequest } from '../../core/models/cadastros.models';

export interface FiltroUsuarios {
  termo?: string | null;
  perfil?: Perfil | null;
  ativo?: boolean | null;
  unidadeId?: number | null;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
/** Usuarios da empresa (antiga tela Gestores). */
export class GestoresService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/usuarios`;

  listar(filtro: FiltroUsuarios): Observable<Pagina<Usuario>> {
    return this.http.get<Pagina<Usuario>>(this.url, { params: montarParams({ ...filtro }) });
  }

  /** Sistemas liberados para a empresa, para a secao "Acesso aos sistemas". */
  sistemasDisponiveis(): Observable<SistemaDisponivel[]> {
    return this.http.get<SistemaDisponivel[]>(`${this.url}/sistemas-disponiveis`);
  }

  criar(dados: UsuarioRequest): Observable<Usuario> {
    return this.http.post<Usuario>(this.url, dados);
  }

  atualizar(id: number, dados: UsuarioRequest): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.url}/${id}`, dados);
  }

  alterarStatus(id: number, ativo: boolean): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.url}/${id}/status`, { ativo });
  }
}
