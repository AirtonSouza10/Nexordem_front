import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ResultadoPreco } from '../../core/models/eventos.models';
import {
  EventoPublico,
  EventoPublicoResumo,
  InscricaoPublicaRequest,
  MinhaInscricao,
} from '../../core/models/inscricoes-evento.models';

function comArquivo(dados: unknown, nome: string, arquivo: File | null): FormData {
  const form = new FormData();
  form.append('dados', new Blob([JSON.stringify(dados)], { type: 'application/json' }));
  if (arquivo) form.append(nome, arquivo);
  return form;
}

/** Agenda publica, pagina do evento, inscricao e "minha inscricao" (sem login). */
@Injectable({ providedIn: 'root' })
export class PublicoEventosService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/publico`;

  agenda(): Observable<EventoPublicoResumo[]> {
    return this.http.get<EventoPublicoResumo[]>(`${this.api}/eventos`);
  }

  evento(slug: string): Observable<EventoPublico> {
    return this.http.get<EventoPublico>(`${this.api}/eventos/${encodeURIComponent(slug)}`);
  }

  simular(
    slug: string,
    dados: { categoriaId: number; cupom: string | null; cpf: string | null },
  ): Observable<ResultadoPreco> {
    return this.http.post<ResultadoPreco>(
      `${this.api}/eventos/${encodeURIComponent(slug)}/simular-preco`,
      dados,
    );
  }

  inscrever(
    slug: string,
    dados: InscricaoPublicaRequest,
    comprovante: File | null,
  ): Observable<MinhaInscricao> {
    return this.http.post<MinhaInscricao>(
      `${this.api}/eventos/${encodeURIComponent(slug)}/inscricoes`,
      comArquivo(dados, 'comprovante', comprovante),
    );
  }

  consultar(codigo: string, cpf: string): Observable<MinhaInscricao> {
    return this.http.post<MinhaInscricao>(`${this.api}/inscricoes-evento/consulta`, {
      codigo,
      cpf,
    });
  }

  cancelar(codigo: string, cpf: string): Observable<MinhaInscricao> {
    return this.http.post<MinhaInscricao>(`${this.api}/inscricoes-evento/cancelar`, {
      codigo,
      cpf,
    });
  }

  enviarComprovante(codigo: string, cpf: string, arquivo: File): Observable<MinhaInscricao> {
    return this.http.post<MinhaInscricao>(
      `${this.api}/inscricoes-evento/comprovante`,
      comArquivo({ codigo, cpf }, 'arquivo', arquivo),
    );
  }

  enviarPagamento(codigo: string, cpf: string, arquivo: File): Observable<MinhaInscricao> {
    return this.http.post<MinhaInscricao>(
      `${this.api}/inscricoes-evento/pagamento`,
      comArquivo({ codigo, cpf }, 'arquivo', arquivo),
    );
  }
}
