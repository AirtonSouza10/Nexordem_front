import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import {
  FiltroPresenca,
  MetodoPresenca,
  PainelCheckin,
  ParticipantePresenca,
  ResultadoCheckin,
  ResultadoLotePresenca,
} from '../../core/models/presenca.models';

/** Check-in e presenca dos eventos. */
@Injectable({ providedIn: 'root' })
export class PresencaService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  url(eventoId: number): string {
    return `${this.api}/eventos/${eventoId}/presencas`;
  }

  painel(eventoId: number): Observable<PainelCheckin> {
    return this.http.get<PainelCheckin>(`${this.url(eventoId)}/painel`);
  }

  listar(
    eventoId: number,
    filtros: {
      sessaoId: number | null;
      termo?: string | null;
      filtro?: FiltroPresenca;
      page?: number;
      size?: number;
    },
  ): Observable<Pagina<ParticipantePresenca>> {
    return this.http.get<Pagina<ParticipantePresenca>>(this.url(eventoId), {
      params: montarParams(filtros),
    });
  }

  checkin(
    eventoId: number,
    dados: {
      codigo?: string;
      inscricaoId?: number;
      sessaoId: number | null;
      metodo: MetodoPresenca;
    },
  ): Observable<ResultadoCheckin> {
    return this.http.post<ResultadoCheckin>(`${this.url(eventoId)}/checkin`, dados);
  }

  desfazer(eventoId: number, presencaId: number): Observable<void> {
    return this.http.delete<void>(`${this.url(eventoId)}/${presencaId}`);
  }

  lote(
    eventoId: number,
    dados: { sessaoId: number | null; inscricaoIds: number[]; presente: boolean },
  ): Observable<ResultadoLotePresenca> {
    return this.http.post<ResultadoLotePresenca>(`${this.url(eventoId)}/lote`, dados);
  }

  urlListaPdf(eventoId: number, sessaoId: number | null): string {
    return `${this.url(eventoId)}/lista.pdf` + (sessaoId ? `?sessaoId=${sessaoId}` : '');
  }
}
