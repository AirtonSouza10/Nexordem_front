import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { montarParams } from '../../../core/http/params';
import { DesignCertificado, Orientacao } from '../render/design-certificado';

export type CategoriaCertificado =
  'PARTICIPACAO' | 'PALESTRANTE' | 'ORGANIZACAO' | 'POSSE' | 'OUTRO';
export type ModoEdicaoCertificado = 'LIVRE' | 'CONTEUDO_APENAS';

export const CATEGORIAS_CERTIFICADO: { valor: CategoriaCertificado; rotulo: string }[] = [
  { valor: 'PARTICIPACAO', rotulo: 'Participação' },
  { valor: 'PALESTRANTE', rotulo: 'Palestrante' },
  { valor: 'ORGANIZACAO', rotulo: 'Organização' },
  { valor: 'POSSE', rotulo: 'Termo de posse' },
  { valor: 'OUTRO', rotulo: 'Outro' },
];

export interface CertificadoTemplate {
  id: number;
  nome: string;
  descricao: string | null;
  unidadeId: number | null;
  unidadeNome: string | null;
  eventoId: number | null;
  categoria: CategoriaCertificado;
  orientacao: Orientacao;
  modoEdicao: ModoEdicaoCertificado;
  fabrica: boolean;
  ativo: boolean;
  versaoAtual: number;
  atualizadoEm: string;
  podeEditar: boolean;
  /** Personalizacao de evento de um modelo "so conteudo": so os textos editaveis mudam. */
  layoutTravado: boolean;
  origemId: number | null;
  /** Modelo antigo (imagem de fundo) do qual este foi convertido. */
  modeloLegadoId: number | null;
  design: DesignCertificado | null;
}

/** Situacao de um modelo antigo na conversao para o editor visual. */
export interface MigracaoModelo {
  modeloId: number;
  nome: string;
  tipo: 'HTML' | 'IMAGEM_FUNDO';
  unidadeNome: string | null;
  ativo: boolean;
  situacao: 'CONVERTIDO' | 'HTML' | 'PENDENTE';
  templateId: number | null;
  /** 0..1 entre o PDF antigo e o novo com os dados de exemplo. */
  similaridade: number | null;
  avisos: string[];
}

export interface VersaoTemplate {
  versao: number;
  criadoEm: string;
  criadoPor: number | null;
}

export interface CertificadoTemplateRequest {
  nome: string;
  descricao: string | null;
  unidadeId: number | null;
  categoria: CategoriaCertificado;
  modoEdicao: ModoEdicaoCertificado;
  design: DesignCertificado;
}

export interface FonteDisponivel {
  id: number | null;
  familia: string;
  peso: number;
  estilo: 'normal' | 'italic';
  sistema: boolean;
  arquivo: string | null;
}

export interface MolduraDisponivel {
  chave: string;
  nome: string;
}

/** Com que dados desenhar: exemplo, uma inscricao real do evento ou o nome longo de teste. */
export interface OpcoesDados {
  unidadeId: number | null;
  eventoId?: number | null;
  inscricao?: string | null;
  nomeLongo?: boolean;
}

/** API do editor de certificados: templates, previa resolvida, PDF, arquivos, paleta, molduras e fontes. */
@Injectable({ providedIn: 'root' })
export class EditorCertificadoService {
  private readonly http = inject(HttpClient);
  private readonly templates = `${environment.apiUrl}/certificados/templates`;
  private readonly design = `${environment.apiUrl}/modelos-certificado/design`;
  private readonly fontesApi = `${environment.apiUrl}/certificados/fontes`;

  readonly urlFontes = `${environment.apiUrl}/publico/certificados/fontes`;

  listar(): Observable<CertificadoTemplate[]> {
    return this.http.get<CertificadoTemplate[]>(this.templates);
  }

  buscar(id: number): Observable<CertificadoTemplate> {
    return this.http.get<CertificadoTemplate>(`${this.templates}/${id}`);
  }

  criar(dados: CertificadoTemplateRequest): Observable<CertificadoTemplate> {
    return this.http.post<CertificadoTemplate>(this.templates, dados);
  }

  salvar(id: number, dados: CertificadoTemplateRequest): Observable<CertificadoTemplate> {
    return this.http.put<CertificadoTemplate>(`${this.templates}/${id}`, dados);
  }

  migracao(): Observable<MigracaoModelo[]> {
    return this.http.get<MigracaoModelo[]>(`${this.templates}/migracao`);
  }

  versoes(id: number): Observable<VersaoTemplate[]> {
    return this.http.get<VersaoTemplate[]>(`${this.templates}/${id}/versoes`);
  }

  versao(id: number, versao: number): Observable<DesignCertificado> {
    return this.http.get<DesignCertificado>(`${this.templates}/${id}/versoes/${versao}`);
  }

  restaurar(id: number, versao: number): Observable<CertificadoTemplate> {
    return this.http.post<CertificadoTemplate>(
      `${this.templates}/${id}/versoes/${versao}/restaurar`,
      {},
    );
  }

  duplicar(
    id: number,
    dados: { nome?: string | null; unidadeId: number | null },
  ): Observable<CertificadoTemplate> {
    return this.http.post<CertificadoTemplate>(`${this.templates}/${id}/duplicar`, dados);
  }

  ativar(id: number, ativo: boolean): Observable<CertificadoTemplate> {
    return this.http.post<CertificadoTemplate>(
      `${this.templates}/${id}/${ativo ? 'ativar' : 'desativar'}`,
      {},
    );
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.templates}/${id}`);
  }

  /** Primeira pagina do PDF em JPEG (o navegador guarda por um dia; a versao entra na URL). */
  miniatura(t: Pick<CertificadoTemplate, 'id' | 'versaoAtual'>): Observable<Blob> {
    return this.http.get(`${this.templates}/${t.id}/miniatura`, {
      params: { v: t.versaoAtual },
      responseType: 'blob',
    });
  }

  exemplo(nome: 'classico' | 'em-branco' | 'em-branco-retrato'): Observable<DesignCertificado> {
    return this.http.get<DesignCertificado>(`${this.design}/exemplos/${nome}`);
  }

  /** Design com variaveis, assinaturas, logotipos e programacao preenchidos (o que o PDF vai mostrar). */
  previa(design: DesignCertificado, o: OpcoesDados): Observable<DesignCertificado> {
    return this.http.post<DesignCertificado>(`${this.design}/previa`, this.corpo(design, o));
  }

  pdf(design: DesignCertificado, o: OpcoesDados): Observable<Blob> {
    return this.http.post(`${this.design}/pdf`, this.corpo(design, o), { responseType: 'blob' });
  }

  private corpo(design: DesignCertificado, o: OpcoesDados) {
    return {
      design,
      unidadeId: o.unidadeId,
      eventoId: o.eventoId ?? null,
      inscricao: o.inscricao?.trim() || null,
      nomeLongo: !!o.nomeLongo,
    };
  }

  /** Arquivo de uma referencia do design ("arquivo:", "logotipo:", "moldura:", "fonte:"). */
  recurso(ref: string, unidadeId: number | null): Observable<Blob> {
    return this.http.get(`${this.design}/recurso`, {
      params: montarParams({ ref, unidadeId }),
      responseType: 'blob',
    });
  }

  paleta(unidadeId: number | null): Observable<string[]> {
    return this.http.get<string[]>(`${this.design}/paleta`, {
      params: montarParams({ unidadeId }),
    });
  }

  molduras(): Observable<MolduraDisponivel[]> {
    return this.http.get<MolduraDisponivel[]>(`${this.design}/molduras`);
  }

  fontes(unidadeId: number | null): Observable<FonteDisponivel[]> {
    return this.http.get<FonteDisponivel[]>(this.fontesApi, {
      params: montarParams({ unidadeId }),
    });
  }

  enviarFonte(
    unidadeId: number,
    familia: string,
    peso: number,
    estilo: string,
    arquivo: File,
  ): Observable<FonteDisponivel> {
    const form = new FormData();
    form.append('unidadeId', String(unidadeId));
    form.append('familia', familia);
    form.append('peso', String(peso));
    form.append('estilo', estilo);
    form.append('aceiteLicenca', 'true');
    form.append('arquivo', arquivo);
    return this.http.post<FonteDisponivel>(this.fontesApi, form);
  }

  excluirFonte(id: number): Observable<void> {
    return this.http.delete<void>(`${this.fontesApi}/${id}`);
  }

  /** Envia imagem ou PDF (fundo ou imagem livre); devolve o id do arquivo para a referencia "arquivo:id". */
  enviarArquivo(arquivo: File): Observable<{ id: string; contentType: string }> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<{ id: string; contentType: string }>(
      `${environment.apiUrl}/modelos-certificado/fundos`,
      form,
    );
  }
}
