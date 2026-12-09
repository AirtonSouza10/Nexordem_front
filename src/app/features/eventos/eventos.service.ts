import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import {
  AcaoStatusEvento,
  EquipeRequest,
  Evento,
  EventoRequest,
  EventoResumo,
  LoteIngresso,
  LoteRequest,
  RegraDesconto,
  RegraRequest,
  ResultadoPreco,
  SimulacaoRequest,
  MembroEquipe,
  SessaoEvento,
  SessaoRequest,
  StatusEvento,
  TipoEvento,
  UsuarioOpcao,
} from '../../core/models/eventos.models';

export interface FiltroEventos {
  termo?: string | null;
  unidadeId?: number | null;
  status?: StatusEvento | null;
  tipo?: TipoEvento | null;
  page?: number;
  size?: number;
}

@Injectable({ providedIn: 'root' })
export class EventosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/eventos`;

  listar(filtro: FiltroEventos): Observable<Pagina<EventoResumo>> {
    return this.http.get<Pagina<EventoResumo>>(this.url, { params: montarParams({ ...filtro }) });
  }

  buscar(id: number): Observable<Evento> {
    return this.http.get<Evento>(`${this.url}/${id}`);
  }

  criar(dados: EventoRequest): Observable<Evento> {
    return this.http.post<Evento>(this.url, dados);
  }

  atualizar(id: number, dados: EventoRequest): Observable<Evento> {
    return this.http.put<Evento>(`${this.url}/${id}`, dados);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  duplicar(id: number): Observable<Evento> {
    return this.http.post<Evento>(`${this.url}/${id}/duplicar`, {});
  }

  mudarStatus(id: number, acao: AcaoStatusEvento): Observable<Evento> {
    return this.http.post<Evento>(`${this.url}/${id}/${acao}`, {});
  }

  cancelar(id: number, motivo: string): Observable<Evento> {
    return this.http.post<Evento>(`${this.url}/${id}/cancelar`, { motivo });
  }

  enviarBanner(id: number, arquivo: File): Observable<Evento> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<Evento>(`${this.url}/${id}/banner`, form);
  }

  removerBanner(id: number): Observable<Evento> {
    return this.http.delete<Evento>(`${this.url}/${id}/banner`);
  }

  qrcode(id: number): Observable<Blob> {
    return this.http.get(`${this.url}/${id}/qrcode`, { responseType: 'blob' });
  }

  // programacao
  sessoes(id: number): Observable<SessaoEvento[]> {
    return this.http.get<SessaoEvento[]>(`${this.url}/${id}/sessoes`);
  }

  criarSessao(id: number, dados: SessaoRequest): Observable<SessaoEvento> {
    return this.http.post<SessaoEvento>(`${this.url}/${id}/sessoes`, dados);
  }

  atualizarSessao(id: number, sessaoId: number, dados: SessaoRequest): Observable<SessaoEvento> {
    return this.http.put<SessaoEvento>(`${this.url}/${id}/sessoes/${sessaoId}`, dados);
  }

  excluirSessao(id: number, sessaoId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/sessoes/${sessaoId}`);
  }

  // equipe
  equipe(id: number): Observable<MembroEquipe[]> {
    return this.http.get<MembroEquipe[]>(`${this.url}/${id}/equipe`);
  }

  adicionarEquipe(id: number, dados: EquipeRequest): Observable<MembroEquipe> {
    return this.http.post<MembroEquipe>(`${this.url}/${id}/equipe`, dados);
  }

  atualizarEquipe(id: number, membroId: number, dados: EquipeRequest): Observable<MembroEquipe> {
    return this.http.put<MembroEquipe>(`${this.url}/${id}/equipe/${membroId}`, dados);
  }

  removerEquipe(id: number, membroId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/equipe/${membroId}`);
  }

  enviarFoto(id: number, membroId: number, arquivo: File): Observable<MembroEquipe> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<MembroEquipe>(`${this.url}/${id}/equipe/${membroId}/foto`, form);
  }

  removerFoto(id: number, membroId: number): Observable<MembroEquipe> {
    return this.http.delete<MembroEquipe>(`${this.url}/${id}/equipe/${membroId}/foto`);
  }

  definirAcesso(
    id: number,
    membroId: number,
    dados: { usuarioId: number | null; email: string | null; senha: string | null },
  ): Observable<MembroEquipe> {
    return this.http.put<MembroEquipe>(`${this.url}/${id}/equipe/${membroId}/acesso`, dados);
  }

  usuariosDisponiveis(id: number, termo: string): Observable<UsuarioOpcao[]> {
    return this.http.get<UsuarioOpcao[]>(`${this.url}/${id}/usuarios-disponiveis`, {
      params: montarParams({ termo }),
    });
  }

  // lotes
  lotes(id: number): Observable<LoteIngresso[]> {
    return this.http.get<LoteIngresso[]>(`${this.url}/${id}/lotes`);
  }

  salvarLote(id: number, loteId: number | null, dados: LoteRequest): Observable<LoteIngresso> {
    return loteId
      ? this.http.put<LoteIngresso>(`${this.url}/${id}/lotes/${loteId}`, dados)
      : this.http.post<LoteIngresso>(`${this.url}/${id}/lotes`, dados);
  }

  excluirLote(id: number, loteId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/lotes/${loteId}`);
  }

  // regras de desconto
  regras(id: number): Observable<RegraDesconto[]> {
    return this.http.get<RegraDesconto[]>(`${this.url}/${id}/regras-desconto`);
  }

  salvarRegra(id: number, regraId: number | null, dados: RegraRequest): Observable<RegraDesconto> {
    return regraId
      ? this.http.put<RegraDesconto>(`${this.url}/${id}/regras-desconto/${regraId}`, dados)
      : this.http.post<RegraDesconto>(`${this.url}/${id}/regras-desconto`, dados);
  }

  excluirRegra(id: number, regraId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/regras-desconto/${regraId}`);
  }

  modelosDeDesconto(id: number): Observable<RegraDesconto[]> {
    return this.http.get<RegraDesconto[]>(`${this.url}/${id}/regras-desconto/modelos`);
  }

  importarRegras(id: number, regraIds: number[]): Observable<RegraDesconto[]> {
    return this.http.post<RegraDesconto[]>(`${this.url}/${id}/regras-desconto/importar`, {
      regraIds,
    });
  }

  simularPreco(id: number, dados: SimulacaoRequest): Observable<ResultadoPreco> {
    return this.http.post<ResultadoPreco>(`${this.url}/${id}/simular-preco`, dados);
  }
}
