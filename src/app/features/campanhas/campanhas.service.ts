import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SEM_AVISO_DE_ERRO } from '../../core/http/erro.interceptor';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import {
  AnexoCampanha,
  CampanhaRequest,
  ConteudoModeloCampanha,
  DestinatariosCampanha,
  ModeloCampanha,
  EnvioEmail,
  FiltroDestinatarios,
} from '../../core/models/campanhas.models';
import { EmailMensagem, PreviaEmail, StatusEmail } from '../../core/models/emails.models';

/** Campanhas de e-mail de um evento e o descadastro publico. */
@Injectable({ providedIn: 'root' })
export class CampanhasService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  private base(eventoId: number): string {
    return `${this.api}/eventos/${eventoId}/envios-email`;
  }

  destinatarios(
    eventoId: number,
    filtro: FiltroDestinatarios,
    anexarCertificado: boolean,
  ): Observable<DestinatariosCampanha> {
    return this.http.post<DestinatariosCampanha>(`${this.base(eventoId)}/destinatarios`, filtro, {
      params: { anexarCertificado },
    });
  }

  previa(eventoId: number, dados: CampanhaRequest): Observable<PreviaEmail> {
    return this.http.post<PreviaEmail>(`${this.base(eventoId)}/pre-visualizar`, dados, {
      context: new HttpContext().set(SEM_AVISO_DE_ERRO, true),
    });
  }

  /** Galeria do editor visual: modelos de divulgação e de comunicado (de fábrica e da unidade). */
  modelos(eventoId: number): Observable<ModeloCampanha[]> {
    return this.http.get<ModeloCampanha[]>(`${this.base(eventoId)}/modelos`);
  }

  modelo(eventoId: number, templateId: number): Observable<ConteudoModeloCampanha> {
    return this.http.get<ConteudoModeloCampanha>(`${this.base(eventoId)}/modelos/${templateId}`);
  }

  enviarAnexo(eventoId: number, arquivo: File): Observable<AnexoCampanha> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<AnexoCampanha>(`${this.base(eventoId)}/anexos`, form);
  }

  criar(eventoId: number, dados: CampanhaRequest): Observable<EnvioEmail> {
    return this.http.post<EnvioEmail>(this.base(eventoId), dados);
  }

  listar(eventoId: number): Observable<EnvioEmail[]> {
    return this.http.get<EnvioEmail[]>(this.base(eventoId));
  }

  detalhe(eventoId: number, id: number): Observable<EnvioEmail> {
    return this.http.get<EnvioEmail>(`${this.base(eventoId)}/${id}`);
  }

  mensagens(
    eventoId: number,
    id: number,
    status: StatusEmail | null,
    page: number,
  ): Observable<Pagina<EmailMensagem>> {
    return this.http.get<Pagina<EmailMensagem>>(`${this.base(eventoId)}/${id}/mensagens`, {
      params: montarParams({ status, page, size: 20 }),
    });
  }

  cancelar(eventoId: number, id: number): Observable<EnvioEmail> {
    return this.http.post<EnvioEmail>(`${this.base(eventoId)}/${id}/cancelar`, {});
  }

  reenviarFalhas(eventoId: number, id: number): Observable<EnvioEmail> {
    return this.http.post<EnvioEmail>(`${this.base(eventoId)}/${id}/reenviar-falhas`, {});
  }

  // publico
  descadastro(token: string): Observable<{ email: string; descadastrado: boolean }> {
    return this.http.get<{ email: string; descadastrado: boolean }>(
      `${this.api}/publico/descadastro/${encodeURIComponent(token)}`,
      { context: new HttpContext().set(SEM_AVISO_DE_ERRO, true) },
    );
  }

  descadastrar(token: string): Observable<{ email: string; descadastrado: boolean }> {
    return this.http.post<{ email: string; descadastrado: boolean }>(
      `${this.api}/publico/descadastro/${encodeURIComponent(token)}`,
      {},
    );
  }
}
