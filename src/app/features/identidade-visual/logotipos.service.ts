import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CorFundoLogotipo,
  Logotipo,
  LogotiposEfetivos,
  VarianteLogotipo,
} from '../../core/models/logotipos.models';

export interface EnvioLogotipo {
  arquivo: File;
  variante: VarianteLogotipo;
  unidadeId: number | null;
  nome?: string | null;
  corFundoRecomendada?: CorFundoLogotipo | null;
  padrao?: boolean;
}

@Injectable({ providedIn: 'root' })
export class LogotiposService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/logotipos`;

  private params(unidadeId: number | null): HttpParams {
    return unidadeId == null ? new HttpParams() : new HttpParams().set('unidadeId', unidadeId);
  }

  listar(unidadeId: number | null): Observable<Logotipo[]> {
    return this.http.get<Logotipo[]>(this.base, { params: this.params(unidadeId) });
  }

  efetivos(unidadeId: number | null): Observable<LogotiposEfetivos> {
    return this.http.get<LogotiposEfetivos>(`${this.base}/efetivos`, {
      params: this.params(unidadeId),
    });
  }

  enviar(e: EnvioLogotipo): Observable<Logotipo> {
    const form = new FormData();
    form.append('arquivo', e.arquivo);
    form.append('variante', e.variante);
    if (e.unidadeId != null) form.append('unidadeId', String(e.unidadeId));
    if (e.nome) form.append('nome', e.nome);
    if (e.corFundoRecomendada) form.append('corFundoRecomendada', e.corFundoRecomendada);
    if (e.padrao != null) form.append('padrao', String(e.padrao));
    return this.http.post<Logotipo>(this.base, form);
  }

  definirPadrao(id: number): Observable<Logotipo> {
    return this.http.patch<Logotipo>(`${this.base}/${id}/padrao`, {});
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
