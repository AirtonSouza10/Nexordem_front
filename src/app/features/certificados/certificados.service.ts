import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { VariaveisService } from '../../core/variaveis/variaveis.service';
import {
  CertificadoParticipante,
  CertificadoResumo,
  ConfiguracaoCertificado,
  EmissaoCertificados,
  ModeloCertificado,
  CampoPosicionado,
  ModeloCertificadoRequest,
  OrientacaoCertificado,
  PainelCertificados,
  TipoCertificado,
  TipoModelo,
  ValidacaoCertificado,
} from '../../core/models/certificados.models';
import { VariavelEmail } from '../../core/models/emails.models';
import { SEM_AVISO_DE_ERRO } from '../../core/http/erro.interceptor';
import { CertificadoTemplate } from './editor-certificado/editor-certificado.service';

const SILENCIOSO = () => new HttpContext().set(SEM_AVISO_DE_ERRO, true);

/** Modelos de certificado, certificados do evento e validacao publica. */
@Injectable({ providedIn: 'root' })
export class CertificadosService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private readonly registro = inject(VariaveisService);

  // modelos
  modelos(): Observable<ModeloCertificado[]> {
    return this.http.get<ModeloCertificado[]>(`${this.api}/modelos-certificado`);
  }

  modelo(id: number): Observable<ModeloCertificado> {
    return this.http.get<ModeloCertificado>(`${this.api}/modelos-certificado/${id}`);
  }

  salvarModelo(id: number | null, dados: ModeloCertificadoRequest): Observable<ModeloCertificado> {
    return id
      ? this.http.put<ModeloCertificado>(`${this.api}/modelos-certificado/${id}`, dados)
      : this.http.post<ModeloCertificado>(`${this.api}/modelos-certificado`, dados);
  }

  excluirModelo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/modelos-certificado/${id}`);
  }

  /** Variaveis dos certificados (registro central, contexto CERTIFICADO). */
  variaveis(): Observable<VariavelEmail[]> {
    return this.registro.lista('CERTIFICADO');
  }

  /** Envia a imagem de fundo (PNG, JPG ou PDF de uma pagina). */
  enviarFundo(arquivo: File): Observable<{ id: string; contentType: string }> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<{ id: string; contentType: string }>(
      `${this.api}/modelos-certificado/fundos`,
      form,
    );
  }

  /** O fundo como imagem (o PDF vem convertido em PNG), para o editor visual. */
  imagemFundo(id: string): Observable<Blob> {
    return this.http.get(`${this.api}/modelos-certificado/fundos/${id}`, { responseType: 'blob' });
  }

  previaModelo(dados: {
    tipo: TipoModelo;
    orientacao: OrientacaoCertificado;
    htmlConteudo: string;
    cssConteudo: string | null;
    versoHtml: string | null;
    imagemFundoId: string | null;
    campos: CampoPosicionado[] | null;
    verso: boolean;
    /** Logotipos de qual unidade (nulo = os gerais do cliente). */
    unidadeId: number | null;
  }): Observable<Blob> {
    return this.http.post(`${this.api}/modelos-certificado/pre-visualizar`, dados, {
      responseType: 'blob',
      context: SILENCIOSO(),
    });
  }

  // por evento
  private base(eventoId: number): string {
    return `${this.api}/eventos/${eventoId}/certificados`;
  }

  /** Copia o modelo do tipo para o evento e passa a usa-la; devolve a copia (abrir no editor). */
  personalizar(eventoId: number, tipo: TipoCertificado): Observable<CertificadoTemplate> {
    return this.http.post<CertificadoTemplate>(`${this.base(eventoId)}/personalizacao/${tipo}`, {});
  }

  /** O tipo volta ao modelo de origem (a copia do evento e arquivada). */
  voltarAoModelo(eventoId: number, tipo: TipoCertificado): Observable<void> {
    return this.http.delete<void>(`${this.base(eventoId)}/personalizacao/${tipo}`);
  }

  configuracao(eventoId: number): Observable<ConfiguracaoCertificado> {
    return this.http.get<ConfiguracaoCertificado>(`${this.base(eventoId)}/configuracao`);
  }

  salvarConfiguracao(
    eventoId: number,
    dados: ConfiguracaoCertificado,
  ): Observable<ConfiguracaoCertificado> {
    return this.http.put<ConfiguracaoCertificado>(`${this.base(eventoId)}/configuracao`, dados);
  }

  enviarAssinatura(eventoId: number, arquivo: File): Observable<{ id: string }> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<{ id: string }>(`${this.base(eventoId)}/assinaturas`, form);
  }

  imagemAssinatura(eventoId: number, arquivoId: string): Observable<Blob> {
    return this.http.get(`${this.base(eventoId)}/assinaturas/${arquivoId}`, {
      responseType: 'blob',
    });
  }

  previa(
    eventoId: number,
    tipo: TipoCertificado,
    dados: ConfiguracaoCertificado,
  ): Observable<Blob> {
    return this.http.post(`${this.base(eventoId)}/pre-visualizar`, dados, {
      params: { tipo },
      responseType: 'blob',
      context: SILENCIOSO(),
    });
  }

  painel(eventoId: number): Observable<PainelCertificados> {
    return this.http.get<PainelCertificados>(this.base(eventoId));
  }

  emitir(
    eventoId: number,
    dados: {
      inscricaoIds: number[];
      equipeIds: number[];
      todosElegiveis: boolean;
      enviarEmail: boolean;
      /** Termos de posse escolhidos (inscricao + comissao). */
      termos?: { inscricaoId: number; comissaoId: number }[];
    },
  ): Observable<EmissaoCertificados> {
    return this.http.post<EmissaoCertificados>(`${this.base(eventoId)}/emissoes`, dados);
  }

  emissao(eventoId: number, id: number): Observable<EmissaoCertificados> {
    return this.http.get<EmissaoCertificados>(`${this.base(eventoId)}/emissoes/${id}`);
  }

  emitirUm(
    eventoId: number,
    alvo: { inscricaoId: number | null; equipeId: number | null; comissaoId?: number | null },
  ): Observable<CertificadoResumo> {
    return this.http.post<CertificadoResumo>(`${this.base(eventoId)}/emitir-um`, alvo);
  }

  reemitir(eventoId: number, id: number): Observable<CertificadoResumo> {
    return this.http.post<CertificadoResumo>(`${this.base(eventoId)}/${id}/reemitir`, {});
  }

  /** Termo de posse: revoga os termos de quem nao tem presenca registrada. */
  revogarAusentes(eventoId: number): Observable<{ revogados: number; mantidos: number }> {
    return this.http.post<{ revogados: number; mantidos: number }>(
      `${this.base(eventoId)}/revogar-ausentes`,
      {},
    );
  }

  revogar(eventoId: number, id: number, motivo: string): Observable<CertificadoResumo> {
    return this.http.post<CertificadoResumo>(`${this.base(eventoId)}/${id}/revogar`, { motivo });
  }

  urlPdf(eventoId: number, id: number): string {
    return `${this.base(eventoId)}/${id}/pdf`;
  }

  urlZip(eventoId: number): string {
    return `${this.base(eventoId)}/zip`;
  }

  enviar(
    eventoId: number,
    dados: { certificadoIds: number[] | null; todosNaoEnviados: boolean },
  ): Observable<{ enfileirados: number; semEmail: number }> {
    return this.http.post<{ enfileirados: number; semEmail: number }>(
      `${this.base(eventoId)}/enviar`,
      dados,
    );
  }

  // publico
  validar(codigo: string): Observable<ValidacaoCertificado> {
    return this.http.get<ValidacaoCertificado>(
      `${this.api}/publico/certificados/validar/${encodeURIComponent(codigo.trim())}`,
      { context: SILENCIOSO() },
    );
  }

  doParticipante(codigo: string, cpf: string): Observable<CertificadoParticipante[]> {
    return this.http.post<CertificadoParticipante[]>(
      `${this.api}/publico/inscricoes-evento/certificados`,
      {
        codigo,
        cpf,
      },
    );
  }

  pdfDoParticipante(
    codigoInscricao: string,
    cpf: string,
    codigoCertificado: string,
  ): Observable<Blob> {
    return this.http.post(
      `${this.api}/publico/inscricoes-evento/certificados/${encodeURIComponent(codigoCertificado)}/pdf`,
      { codigo: codigoInscricao, cpf },
      { responseType: 'blob' },
    );
  }
}
