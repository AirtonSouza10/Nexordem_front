import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import {
  AdministradorEmpresa,
  EmpresaMaster,
  EmpresaRequest,
  FiltroAuditoriaMaster,
  PaginaEmpresas,
  RegistroAuditoriaMaster,
  SistemaCatalogo,
  SistemaRequest,
  SituacaoEmpresa,
} from './master.models';

/** API do painel do administrador master. */
@Injectable({ providedIn: 'root' })
export class MasterService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/master`;

  empresas(filtros: {
    busca?: string;
    situacao?: SituacaoEmpresa | null;
    page: number;
    size: number;
  }): Observable<PaginaEmpresas> {
    return this.http.get<PaginaEmpresas>(`${this.url}/empresas`, { params: montarParams(filtros) });
  }

  empresa(id: number): Observable<EmpresaMaster> {
    return this.http.get<EmpresaMaster>(`${this.url}/empresas/${id}`);
  }

  criar(dto: EmpresaRequest): Observable<EmpresaMaster> {
    return this.http.post<EmpresaMaster>(`${this.url}/empresas`, dto);
  }

  atualizar(id: number, dto: EmpresaRequest): Observable<EmpresaMaster> {
    return this.http.put<EmpresaMaster>(`${this.url}/empresas/${id}`, dto);
  }

  alterarSituacao(id: number, situacao: SituacaoEmpresa): Observable<EmpresaMaster> {
    return this.http.patch<EmpresaMaster>(`${this.url}/empresas/${id}/situacao`, { situacao });
  }

  liberarSistema(
    id: number,
    codigo: string,
    vigencia: { inicio: string | null; fim: string | null },
  ): Observable<EmpresaMaster> {
    return this.http.put<EmpresaMaster>(`${this.url}/empresas/${id}/sistemas/${codigo}`, vigencia);
  }

  retirarSistema(id: number, codigo: string): Observable<EmpresaMaster> {
    return this.http.delete<EmpresaMaster>(`${this.url}/empresas/${id}/sistemas/${codigo}`);
  }

  criarAdministrador(
    id: number,
    dto: { nome: string; email: string; senha: string },
  ): Observable<AdministradorEmpresa> {
    return this.http.post<AdministradorEmpresa>(`${this.url}/empresas/${id}/administradores`, dto);
  }

  redefinirSenha(id: number, usuarioId: number, senha: string): Observable<AdministradorEmpresa> {
    return this.http.put<AdministradorEmpresa>(
      `${this.url}/empresas/${id}/administradores/${usuarioId}/senha`,
      { senha },
    );
  }

  alterarAdministrador(
    id: number,
    usuarioId: number,
    ativo: boolean,
  ): Observable<AdministradorEmpresa> {
    return this.http.patch<AdministradorEmpresa>(
      `${this.url}/empresas/${id}/administradores/${usuarioId}/status`,
      { ativo },
    );
  }

  sistemas(): Observable<SistemaCatalogo[]> {
    return this.http.get<SistemaCatalogo[]>(`${this.url}/sistemas`);
  }

  atualizarSistema(id: number, dto: SistemaRequest): Observable<SistemaCatalogo> {
    return this.http.put<SistemaCatalogo>(`${this.url}/sistemas/${id}`, dto);
  }

  auditoria(filtros: FiltroAuditoriaMaster): Observable<Pagina<RegistroAuditoriaMaster>> {
    return this.http.get<Pagina<RegistroAuditoriaMaster>>(`${this.url}/auditoria`, {
      params: montarParams({ ...filtros }),
    });
  }

  entidadesAuditadas(): Observable<string[]> {
    return this.http.get<string[]>(`${this.url}/auditoria/entidades`);
  }
}
