import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { VariaveisService } from '../../core/variaveis/variaveis.service';
import { Pagina } from '../../core/models/auth.models';
import {
  ConfiguracaoEmailEvento,
  EmailMensagem,
  ModeloEmail,
  ModeloEmailRequest,
  ModeloVisual,
  PreviaEmail,
  StatusEmail,
  VariavelEmail,
} from '../../core/models/emails.models';

/** Modelos de e-mail e e-mails dos eventos. */
@Injectable({ providedIn: 'root' })
export class EmailsService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private readonly registro = inject(VariaveisService);

  modelos(): Observable<ModeloEmail[]> {
    return this.http.get<ModeloEmail[]>(`${this.api}/modelos-email`);
  }

  modelo(id: number): Observable<ModeloEmail> {
    return this.http.get<ModeloEmail>(`${this.api}/modelos-email/${id}`);
  }

  salvarModelo(id: number | null, dados: ModeloEmailRequest): Observable<ModeloEmail> {
    return id
      ? this.http.put<ModeloEmail>(`${this.api}/modelos-email/${id}`, dados)
      : this.http.post<ModeloEmail>(`${this.api}/modelos-email`, dados);
  }

  /** Editor visual do mailing para os e-mails dos eventos. */
  modeloVisual(id: number): Observable<ModeloVisual> {
    return this.http.get<ModeloVisual>(`${this.api}/modelos-email/${id}/visual`);
  }

  salvarModeloVisual(id: number, dados: ModeloVisual): Observable<ModeloEmail> {
    return this.http.put<ModeloEmail>(`${this.api}/modelos-email/${id}/visual`, dados);
  }

  /** Volta ao texto simples de antes do editor visual. */
  desfazerModeloVisual(id: number): Observable<ModeloEmail> {
    return this.http.delete<ModeloEmail>(`${this.api}/modelos-email/${id}/visual`);
  }

  excluirModelo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/modelos-email/${id}`);
  }

  /** Variaveis dos e-mails dos eventos (registro central, contexto EVENTO_INSCRICAO). */
  variaveis(): Observable<VariavelEmail[]> {
    return this.registro.lista('EVENTO_INSCRICAO');
  }

  previa(dados: {
    assunto: string;
    corpoHtml: string;
    codigoInscricao: string | null;
    /** Logotipo de qual unidade na previa de exemplo (nulo = o geral do cliente). */
    unidadeId: number | null;
    /** Corpo feito no editor visual (documento completo, sem o layout padrao). */
    visual?: boolean;
  }): Observable<PreviaEmail> {
    return this.http.post<PreviaEmail>(`${this.api}/modelos-email/pre-visualizar`, dados);
  }

  // por evento
  configuracao(eventoId: number): Observable<ConfiguracaoEmailEvento> {
    return this.http.get<ConfiguracaoEmailEvento>(
      `${this.api}/eventos/${eventoId}/emails-automaticos`,
    );
  }

  salvarConfiguracao(
    eventoId: number,
    dados: ConfiguracaoEmailEvento,
  ): Observable<ConfiguracaoEmailEvento> {
    return this.http.put<ConfiguracaoEmailEvento>(
      `${this.api}/eventos/${eventoId}/emails-automaticos`,
      dados,
    );
  }

  mensagens(
    eventoId: number,
    status: StatusEmail | null,
    page: number,
  ): Observable<Pagina<EmailMensagem>> {
    return this.http.get<Pagina<EmailMensagem>>(`${this.api}/eventos/${eventoId}/emails`, {
      params: montarParams({ status, page, size: 20 }),
    });
  }

  resumo(eventoId: number): Observable<Record<StatusEmail, number>> {
    return this.http.get<Record<StatusEmail, number>>(
      `${this.api}/eventos/${eventoId}/emails/resumo`,
    );
  }

  corpo(eventoId: number, id: number): Observable<{ html: string }> {
    return this.http.get<{ html: string }>(`${this.api}/eventos/${eventoId}/emails/${id}/corpo`);
  }

  reenviar(eventoId: number, id: number): Observable<EmailMensagem> {
    return this.http.post<EmailMensagem>(
      `${this.api}/eventos/${eventoId}/emails/${id}/reenviar`,
      {},
    );
  }

  reenviarFalhas(eventoId: number): Observable<{ reenviados: number }> {
    return this.http.post<{ reenviados: number }>(
      `${this.api}/eventos/${eventoId}/emails/reenviar-falhas`,
      {},
    );
  }
}
