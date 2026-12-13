import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import {
  ComissoesPosse,
  InscricaoEvento,
  InscricaoEventoResumo,
  InscricaoManualRequest,
  PagamentoRequest,
  PerguntaFormulario,
  PerguntaRequest,
  ResultadoImportacao,
  ResumoInscricoes,
  StatusInscricao,
} from '../../core/models/inscricoes-evento.models';
import { SEM_AVISO_DE_ERRO } from '../../core/http/erro.interceptor';
import { ExportacaoService } from '../../shared/exportacao.service';

export interface FiltroInscricoesEvento {
  status?: StatusInscricao | null;
  categoriaId?: number | null;
  termo?: string | null;
  page?: number;
  size?: number;
}

/** Inscricoes, pagamentos e perguntas do formulario de um evento (area da equipe). */
@Injectable({ providedIn: 'root' })
export class InscricoesEventoService {
  private readonly http = inject(HttpClient);
  private readonly arquivos = inject(ExportacaoService);
  private readonly api = `${environment.apiUrl}/eventos`;

  // perguntas
  perguntas(eventoId: number): Observable<PerguntaFormulario[]> {
    return this.http.get<PerguntaFormulario[]>(`${this.api}/${eventoId}/perguntas`);
  }

  salvarPergunta(
    eventoId: number,
    id: number | null,
    dados: PerguntaRequest,
  ): Observable<PerguntaFormulario> {
    return id
      ? this.http.put<PerguntaFormulario>(`${this.api}/${eventoId}/perguntas/${id}`, dados)
      : this.http.post<PerguntaFormulario>(`${this.api}/${eventoId}/perguntas`, dados);
  }

  excluirPergunta(eventoId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${eventoId}/perguntas/${id}`);
  }

  // inscricoes
  listar(
    eventoId: number,
    filtro: FiltroInscricoesEvento,
  ): Observable<Pagina<InscricaoEventoResumo>> {
    return this.http.get<Pagina<InscricaoEventoResumo>>(`${this.api}/${eventoId}/inscricoes`, {
      params: montarParams({ sort: 'dataInscricao,desc', ...filtro }),
    });
  }

  resumo(eventoId: number): Observable<ResumoInscricoes> {
    return this.http.get<ResumoInscricoes>(`${this.api}/${eventoId}/inscricoes/resumo`);
  }

  buscar(eventoId: number, id: number): Observable<InscricaoEvento> {
    return this.http.get<InscricaoEvento>(`${this.api}/${eventoId}/inscricoes/${id}`);
  }

  /** Termo de posse: comissoes em que a pessoa toma posse (um termo por comissao) e as opcoes. */
  comissoesPosse(eventoId: number, id: number): Observable<ComissoesPosse> {
    return this.http.get<ComissoesPosse>(
      `${this.api}/${eventoId}/inscricoes/${id}/comissoes-posse`,
      { context: new HttpContext().set(SEM_AVISO_DE_ERRO, true) },
    );
  }

  adicionarComissaoPosse(
    eventoId: number,
    id: number,
    comissaoId: number,
  ): Observable<ComissoesPosse> {
    return this.http.post<ComissoesPosse>(
      `${this.api}/${eventoId}/inscricoes/${id}/comissoes-posse`,
      { comissaoId },
    );
  }

  removerComissaoPosse(
    eventoId: number,
    id: number,
    comissaoId: number,
  ): Observable<ComissoesPosse> {
    return this.http.delete<ComissoesPosse>(
      `${this.api}/${eventoId}/inscricoes/${id}/comissoes-posse/${comissaoId}`,
    );
  }

  criar(eventoId: number, dados: InscricaoManualRequest): Observable<InscricaoEvento> {
    return this.http.post<InscricaoEvento>(`${this.api}/${eventoId}/inscricoes`, dados);
  }

  inscreverComissao(
    eventoId: number,
    dados: { comissaoId: number; categoriaId: number; comprovanteAprovado: boolean },
  ): Observable<ResultadoImportacao> {
    return this.http.post<ResultadoImportacao>(
      `${this.api}/${eventoId}/inscricoes/lote-comissao`,
      dados,
    );
  }

  importar(
    eventoId: number,
    arquivo: File,
    categoriaId: number | null,
  ): Observable<ResultadoImportacao> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<ResultadoImportacao>(
      `${this.api}/${eventoId}/inscricoes/importar`,
      form,
      {
        params: montarParams({ categoriaId }),
      },
    );
  }

  exportar(eventoId: number, filtro: FiltroInscricoesEvento): void {
    const { status, categoriaId, termo } = filtro;
    this.arquivos.baixarDe(
      `${this.api}/${eventoId}/inscricoes/exportar`,
      { status, categoriaId, termo },
      'inscricoes.xlsx',
    );
  }

  acao(
    eventoId: number,
    id: number,
    acao: 'cancelar' | 'recusar' | 'promover' | 'comprovante/aprovar' | 'comprovante/recusar',
    motivo?: string,
  ): Observable<InscricaoEvento> {
    const corpo = motivo === undefined ? {} : { motivo };
    return this.http.post<InscricaoEvento>(
      `${this.api}/${eventoId}/inscricoes/${id}/${acao}`,
      corpo,
    );
  }

  anexarComprovante(eventoId: number, id: number, arquivo: File): Observable<InscricaoEvento> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<InscricaoEvento>(
      `${this.api}/${eventoId}/inscricoes/${id}/comprovante`,
      form,
    );
  }

  abrirComprovante(eventoId: number, id: number): void {
    this.arquivos.abrir(`${this.api}/${eventoId}/inscricoes/${id}/comprovante`);
  }

  // pagamentos
  registrarPagamento(
    eventoId: number,
    id: number,
    dados: PagamentoRequest,
    comprovante: File | null,
  ): Observable<InscricaoEvento> {
    const form = new FormData();
    form.append('dados', new Blob([JSON.stringify(dados)], { type: 'application/json' }));
    if (comprovante) form.append('comprovante', comprovante);
    return this.http.post<InscricaoEvento>(
      `${this.api}/${eventoId}/inscricoes/${id}/pagamentos`,
      form,
    );
  }

  acaoPagamento(
    eventoId: number,
    id: number,
    pagamentoId: number,
    acao: 'confirmar' | 'recusar' | 'estornar',
    motivo?: string,
  ): Observable<InscricaoEvento> {
    const corpo = motivo === undefined ? {} : { motivo };
    return this.http.post<InscricaoEvento>(
      `${this.api}/${eventoId}/inscricoes/${id}/pagamentos/${pagamentoId}/${acao}`,
      corpo,
    );
  }

  abrirComprovantePagamento(eventoId: number, id: number, pagamentoId: number): void {
    this.arquivos.abrir(
      `${this.api}/${eventoId}/inscricoes/${id}/pagamentos/${pagamentoId}/comprovante`,
    );
  }
}
