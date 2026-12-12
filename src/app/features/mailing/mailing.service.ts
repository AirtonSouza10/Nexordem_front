import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HttpContext } from '@angular/common/http';
import { SEM_AVISO_DE_ERRO } from '../../core/http/erro.interceptor';
import { montarParams } from '../../core/http/params';
import { VariaveisService } from '../../core/variaveis/variaveis.service';
import { Pagina } from '../../core/models/auth.models';
import {
  Campanha,
  CampanhaEnvio,
  CampanhaRequest,
  CampanhaResumo,
  ConfiguracaoMailing,
  CalendarioCampanha,
  HistoricoContato,
  InteracaoEnvio,
  RelatorioCampanha,
  VisaoGeralMailing,
  DescadastroMailing,
  FormularioMailing,
  FormularioPublico,
  InscricaoConfirmada,
  InscricaoListaRequest,
  RemetenteMailing,
  VersaoWeb,
  ContagemDestinatarios,
  DestinatariosRequest,
  StatusCampanha,
  StatusEnvioCampanha,
  CategoriaTemplate,
  EscopoTemplate,
  TemplateMailing,
  TemplateRequest,
  TemplateResumo,
  TemplateVersao,
  Assinatura,
  AssinaturaConteudo,
  AssinaturaRequest,
  MarcaUnidade,
  CategoriaContato,
  CategoriaContatoRequest,
  EmailEditorRequest,
  EnvioTeste,
  EnvioTesteRequest,
  Midia,
  VerificacaoEmail,
  ConfiguracaoImportacao,
  Contato,
  ContatoRequest,
  FiltroContatos,
  ImportacaoContatos,
  ImportarPessoas,
  MotivoSupressao,
  OpcoesImportarPessoas,
  PreviaImportacao,
  ResultadoImportacaoPessoas,
  StatusContato,
  Supressao,
} from '../../core/models/mailing.models';
import { PreviaEmail, VariavelEmail } from '../../core/models/emails.models';
import { ExportacaoService } from '../../shared/exportacao.service';

/** API do Mailing (/mailing): categorias, contatos, importacao e supressao. */
@Injectable({ providedIn: 'root' })
export class MailingService {
  private readonly http = inject(HttpClient);
  private readonly registro = inject(VariaveisService);
  private readonly exportacao = inject(ExportacaoService);
  readonly url = `${environment.apiUrl}/mailing`;

  // ------------------------------ categorias ------------------------------

  categorias(unidadeId: number): Observable<CategoriaContato[]> {
    return this.http.get<CategoriaContato[]>(`${this.url}/categorias`, {
      params: montarParams({ unidadeId }),
    });
  }

  criarCategoria(dados: CategoriaContatoRequest): Observable<CategoriaContato> {
    return this.http.post<CategoriaContato>(`${this.url}/categorias`, dados);
  }

  atualizarCategoria(id: number, dados: CategoriaContatoRequest): Observable<CategoriaContato> {
    return this.http.put<CategoriaContato>(`${this.url}/categorias/${id}`, dados);
  }

  moverContatos(origemId: number, destinoId: number): Observable<{ movidos: number }> {
    return this.http.post<{ movidos: number }>(
      `${this.url}/categorias/${origemId}/mover-contatos`,
      null,
      { params: montarParams({ destinoId }) },
    );
  }

  excluirCategoria(id: number, moverPara?: number | null): Observable<void> {
    return this.http.delete<void>(`${this.url}/categorias/${id}`, {
      params: montarParams({ moverPara }),
    });
  }

  // ------------------------------ contatos ------------------------------

  contatos(filtro: FiltroContatos): Observable<Pagina<Contato>> {
    return this.http.get<Pagina<Contato>>(`${this.url}/contatos`, {
      params: montarParams({ ...filtro }),
    });
  }

  contato(id: number): Observable<Contato> {
    return this.http.get<Contato>(`${this.url}/contatos/${id}`);
  }

  criarContato(dados: ContatoRequest): Observable<Contato> {
    return this.http.post<Contato>(`${this.url}/contatos`, dados);
  }

  atualizarContato(id: number, dados: ContatoRequest): Observable<Contato> {
    return this.http.put<Contato>(`${this.url}/contatos/${id}`, dados);
  }

  alterarStatus(
    id: number,
    status: StatusContato,
    motivo?: string | null,
    novoConsentimento?: boolean,
  ): Observable<Contato> {
    return this.http.patch<Contato>(`${this.url}/contatos/${id}/status`, {
      status,
      motivo,
      novoConsentimento,
    });
  }

  excluirContato(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/contatos/${id}`);
  }

  lote(
    unidadeId: number,
    ids: number[],
    acao: 'MOVER' | 'EXCLUIR',
    categoriaId?: number | null,
  ): Observable<{ afetados: number }> {
    return this.http.post<{ afetados: number }>(`${this.url}/contatos/lote`, {
      unidadeId,
      ids,
      acao,
      categoriaId,
    });
  }

  exportar(filtro: FiltroContatos, ids?: number[]): void {
    const { page: _p, size: _s, sort: _o, ...resto } = filtro;
    this.exportacao.baixarDe(
      `${this.url}/contatos/exportar`,
      { ...resto, ids: ids?.length ? ids.join(',') : null },
      'contatos-mailing.xlsx',
    );
  }

  // ------------------------------ importacao ------------------------------

  enviarPlanilha(unidadeId: number, arquivo: File): Observable<ImportacaoContatos> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<ImportacaoContatos>(`${this.url}/contatos/importacoes`, form, {
      params: montarParams({ unidadeId }),
    });
  }

  previaImportacao(id: number, cfg: ConfiguracaoImportacao): Observable<PreviaImportacao> {
    return this.http.post<PreviaImportacao>(`${this.url}/contatos/importacoes/${id}/previa`, cfg);
  }

  confirmarImportacao(id: number, cfg: ConfiguracaoImportacao): Observable<PreviaImportacao> {
    return this.http.post<PreviaImportacao>(
      `${this.url}/contatos/importacoes/${id}/confirmar`,
      cfg,
    );
  }

  baixarRelatorio(id: number): void {
    this.exportacao.baixarDe(
      `${this.url}/contatos/importacoes/${id}/relatorio`,
      {},
      `importacao-contatos-${id}.xlsx`,
      'Relatório baixado.',
    );
  }

  opcoesPessoas(unidadeId: number): Observable<OpcoesImportarPessoas> {
    return this.http.get<OpcoesImportarPessoas>(`${this.url}/contatos/importar-pessoas/opcoes`, {
      params: montarParams({ unidadeId }),
    });
  }

  previaPessoas(dados: ImportarPessoas): Observable<ResultadoImportacaoPessoas> {
    return this.http.post<ResultadoImportacaoPessoas>(
      `${this.url}/contatos/importar-pessoas/previa`,
      dados,
    );
  }

  importarPessoas(dados: ImportarPessoas): Observable<ResultadoImportacaoPessoas> {
    return this.http.post<ResultadoImportacaoPessoas>(
      `${this.url}/contatos/importar-pessoas`,
      dados,
    );
  }

  // ------------------------------ supressao ------------------------------

  supressao(
    unidadeId: number,
    termo: string,
    page: number,
    size: number,
  ): Observable<Pagina<Supressao>> {
    return this.http.get<Pagina<Supressao>>(`${this.url}/supressao`, {
      params: montarParams({ unidadeId, termo, page, size }),
    });
  }

  suprimir(
    unidadeId: number,
    email: string,
    motivo: MotivoSupressao,
    observacao?: string | null,
  ): Observable<Supressao> {
    return this.http.post<Supressao>(`${this.url}/supressao`, {
      unidadeId,
      email,
      motivo,
      observacao,
    });
  }

  removerSupressao(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/supressao/${id}`);
  }

  // ------------------------------ midias ------------------------------

  midias(unidadeId: number, termo = '', page = 0, size = 24): Observable<Pagina<Midia>> {
    return this.http.get<Pagina<Midia>>(`${this.url}/midias`, {
      params: montarParams({ unidadeId, termo, page, size }),
    });
  }

  enviarMidia(unidadeId: number, arquivo: File): Observable<Midia> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<Midia>(`${this.url}/midias`, form, {
      params: montarParams({ unidadeId }),
    });
  }

  excluirMidia(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/midias/${id}`);
  }

  // ------------------------------ editor ------------------------------

  /** Variaveis do mailing (registro central): as padrao e os campos extras dos contatos da unidade. */
  variaveis(unidadeId: number): Observable<VariavelEmail[]> {
    return this.registro.lista('MAILING_CONTATO', unidadeId);
  }

  previa(dados: EmailEditorRequest): Observable<PreviaEmail> {
    return this.http.post<PreviaEmail>(`${this.url}/editor/previa`, dados);
  }

  verificar(dados: EmailEditorRequest): Observable<VerificacaoEmail> {
    return this.http.post<VerificacaoEmail>(`${this.url}/editor/verificar`, dados);
  }

  enviarTeste(dados: EnvioTesteRequest): Observable<EnvioTeste> {
    return this.http.post<EnvioTeste>(`${this.url}/editor/teste`, dados);
  }

  marca(unidadeId: number): Observable<MarcaUnidade> {
    return this.http.get<MarcaUnidade>(`${this.url}/editor/marca`, { params: { unidadeId } });
  }

  // ------------------------------ assinaturas ------------------------------

  assinaturas(unidadeId: number): Observable<Assinatura[]> {
    return this.http.get<Assinatura[]>(`${this.url}/assinaturas`, { params: { unidadeId } });
  }

  criarAssinatura(dados: AssinaturaRequest): Observable<Assinatura> {
    return this.http.post<Assinatura>(`${this.url}/assinaturas`, dados);
  }

  atualizarAssinatura(id: number, dados: AssinaturaRequest): Observable<Assinatura> {
    return this.http.put<Assinatura>(`${this.url}/assinaturas/${id}`, dados);
  }

  excluirAssinatura(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/assinaturas/${id}`);
  }

  previaAssinatura(unidadeId: number, conteudo: AssinaturaConteudo): Observable<{ html: string }> {
    return this.http.post<{ html: string }>(`${this.url}/assinaturas/previa`, {
      unidadeId,
      conteudo,
    });
  }

  // ------------------------------ templates ------------------------------

  templates(
    unidadeId: number,
    categoria?: CategoriaTemplate | null,
    arquivados = false,
    escopo?: EscopoTemplate | null,
  ): Observable<TemplateResumo[]> {
    return this.http.get<TemplateResumo[]>(`${this.url}/templates`, {
      params: montarParams({ unidadeId, categoria, arquivados, escopo }),
    });
  }

  /** Marca (ou desmarca) o template de evento como o padrão da finalidade no nível dele. */
  padraoTemplate(id: number, padrao: boolean): Observable<TemplateResumo> {
    return this.http.put<TemplateResumo>(
      `${this.url}/templates/${id}/padrao`,
      {},
      {
        params: montarParams({ padrao }),
      },
    );
  }

  template(id: number): Observable<TemplateMailing> {
    return this.http.get<TemplateMailing>(`${this.url}/templates/${id}`);
  }

  criarTemplate(dados: TemplateRequest): Observable<TemplateMailing> {
    return this.http.post<TemplateMailing>(`${this.url}/templates`, dados);
  }

  atualizarTemplate(id: number, dados: TemplateRequest): Observable<TemplateMailing> {
    return this.http.put<TemplateMailing>(`${this.url}/templates/${id}`, dados);
  }

  duplicarTemplate(
    id: number,
    unidadeId: number | null,
    nome?: string,
  ): Observable<TemplateMailing> {
    return this.http.post<TemplateMailing>(`${this.url}/templates/${id}/duplicar`, {
      unidadeId,
      nome: nome ?? null,
    });
  }

  arquivarTemplate(id: number, arquivar: boolean): Observable<TemplateResumo> {
    return this.http.post<TemplateResumo>(
      `${this.url}/templates/${id}/${arquivar ? 'arquivar' : 'desarquivar'}`,
      {},
    );
  }

  excluirTemplate(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/templates/${id}`);
  }

  enviarMiniatura(id: number, imagem: Blob): Observable<TemplateResumo> {
    const form = new FormData();
    form.append('arquivo', imagem, 'miniatura.jpg');
    return this.http.post<TemplateResumo>(`${this.url}/templates/${id}/miniatura`, form);
  }

  versoesTemplate(id: number): Observable<TemplateVersao[]> {
    return this.http.get<TemplateVersao[]>(`${this.url}/templates/${id}/versoes`);
  }

  versaoTemplate(id: number, versao: number): Observable<TemplateVersao> {
    return this.http.get<TemplateVersao>(`${this.url}/templates/${id}/versoes/${versao}`);
  }

  restaurarVersaoTemplate(id: number, versao: number): Observable<TemplateMailing> {
    return this.http.post<TemplateMailing>(
      `${this.url}/templates/${id}/versoes/${versao}/restaurar`,
      {},
    );
  }

  // ------------------------------ campanhas ------------------------------

  campanhas(filtro: {
    unidadeId: number;
    status?: StatusCampanha | null;
    termo?: string;
    page?: number;
    size?: number;
  }): Observable<Pagina<CampanhaResumo>> {
    return this.http.get<Pagina<CampanhaResumo>>(`${this.url}/campanhas`, {
      params: montarParams({ ...filtro, sort: 'atualizadoEm,desc' }),
    });
  }

  campanha(id: number): Observable<Campanha> {
    return this.http.get<Campanha>(`${this.url}/campanhas/${id}`);
  }

  criarCampanha(dados: CampanhaRequest): Observable<Campanha> {
    return this.http.post<Campanha>(`${this.url}/campanhas`, dados);
  }

  /** "Divulgar evento": rascunho com o convite preenchido com os dados do evento. */
  campanhaDeEvento(eventoId: number): Observable<Campanha> {
    return this.http.post<Campanha>(`${this.url}/campanhas/de-evento/${eventoId}`, null);
  }

  formularioInscricao(unidadeId: number): Observable<FormularioMailing> {
    return this.http.get<FormularioMailing>(`${this.url}/formulario`, {
      params: montarParams({ unidadeId }),
    });
  }

  salvarFormularioInscricao(
    unidadeId: number,
    dados: FormularioMailing,
  ): Observable<FormularioMailing> {
    return this.http.put<FormularioMailing>(`${this.url}/formulario`, dados, {
      params: montarParams({ unidadeId }),
    });
  }

  campanhaDeTemplate(templateId: number, unidadeId: number): Observable<Campanha> {
    return this.http.post<Campanha>(`${this.url}/campanhas/de-template/${templateId}`, null, {
      params: montarParams({ unidadeId }),
    });
  }

  atualizarCampanha(id: number, dados: CampanhaRequest): Observable<Campanha> {
    return this.http.put<Campanha>(`${this.url}/campanhas/${id}`, dados);
  }

  salvarConteudoCampanha(
    id: number,
    dados: { conteudoJson: unknown; html: string; assunto?: string; preHeader?: string },
  ): Observable<Campanha> {
    return this.http.put<Campanha>(`${this.url}/campanhas/${id}/conteudo`, dados);
  }

  excluirCampanha(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/campanhas/${id}`);
  }

  contarDestinatarios(dados: DestinatariosRequest): Observable<ContagemDestinatarios> {
    return this.http.post<ContagemDestinatarios>(
      `${this.url}/campanhas/destinatarios/contagem`,
      dados,
    );
  }

  verificarCampanha(id: number): Observable<VerificacaoEmail> {
    return this.http.get<VerificacaoEmail>(`${this.url}/campanhas/${id}/verificacao`);
  }

  destinatariosCampanha(
    id: number,
    filtro: {
      status?: StatusEnvioCampanha | null;
      interacao?: InteracaoEnvio | null;
      termo?: string;
      page?: number;
      size?: number;
    },
  ): Observable<Pagina<CampanhaEnvio>> {
    return this.http.get<Pagina<CampanhaEnvio>>(`${this.url}/campanhas/${id}/destinatarios`, {
      params: montarParams(filtro),
    });
  }

  /** enviar, desagendar, pausar, retomar, cancelar, duplicar ou reenviar a quem nao abriu. */
  acaoCampanha(
    id: number,
    acao:
      | 'enviar'
      | 'desagendar'
      | 'pausar'
      | 'retomar'
      | 'cancelar'
      | 'duplicar'
      | 'reenviar-nao-abriram',
  ): Observable<Campanha> {
    return this.http.post<Campanha>(`${this.url}/campanhas/${id}/${acao}`, {});
  }

  /** agendadaPara: data e hora de Brasilia, "2026-12-20T09:00:00". */
  agendarCampanha(id: number, agendadaPara: string): Observable<Campanha> {
    return this.http.post<Campanha>(`${this.url}/campanhas/${id}/agendar`, { agendadaPara });
  }

  relatorioCampanha(id: number): Observable<RelatorioCampanha> {
    return this.http.get<RelatorioCampanha>(`${this.url}/campanhas/${id}/relatorio`);
  }

  /** Planilha dos destinatarios com os mesmos filtros da lista. */
  exportarDestinatarios(
    id: number,
    filtro: {
      status?: StatusEnvioCampanha | null;
      interacao?: InteracaoEnvio | null;
      termo?: string;
    },
  ): void {
    this.exportacao.baixarDe(
      `${this.url}/campanhas/${id}/destinatarios/exportar`,
      filtro,
      `campanha-${id}-destinatarios.xlsx`,
    );
  }

  /** de/ate: datas "2026-12-01". */
  calendario(unidadeId: number, de: string, ate: string): Observable<CalendarioCampanha[]> {
    return this.http.get<CalendarioCampanha[]>(`${this.url}/campanhas/calendario`, {
      params: montarParams({ unidadeId, de, ate }),
    });
  }

  visaoGeral(unidadeId: number, dias: number): Observable<VisaoGeralMailing> {
    return this.http.get<VisaoGeralMailing>(`${this.url}/visao-geral`, {
      params: montarParams({ unidadeId, dias }),
    });
  }

  historicoContato(id: number): Observable<HistoricoContato[]> {
    return this.http.get<HistoricoContato[]>(`${this.url}/contatos/${id}/campanhas`);
  }

  configuracao(unidadeId: number): Observable<ConfiguracaoMailing> {
    return this.http.get<ConfiguracaoMailing>(`${this.url}/configuracao`, {
      params: montarParams({ unidadeId }),
    });
  }

  salvarConfiguracao(dados: ConfiguracaoMailing): Observable<ConfiguracaoMailing> {
    return this.http.put<ConfiguracaoMailing>(`${this.url}/configuracao`, dados, {
      params: montarParams({ unidadeId: dados.unidadeId }),
    });
  }

  // ------------------------------ remetentes ------------------------------

  remetentes(unidadeId: number): Observable<RemetenteMailing[]> {
    return this.http.get<RemetenteMailing[]>(`${this.url}/remetentes`, {
      params: montarParams({ unidadeId }),
    });
  }

  /** Cria o remetente e envia o link de confirmacao para o proprio endereco. */
  criarRemetente(dados: {
    unidadeId: number;
    nome: string;
    email: string;
  }): Observable<RemetenteMailing> {
    return this.http.post<RemetenteMailing>(`${this.url}/remetentes`, dados);
  }

  renomearRemetente(id: number, nome: string): Observable<RemetenteMailing> {
    return this.http.put<RemetenteMailing>(`${this.url}/remetentes/${id}`, { nome });
  }

  reenviarVerificacao(id: number): Observable<RemetenteMailing> {
    return this.http.post<RemetenteMailing>(`${this.url}/remetentes/${id}/reenviar`, {});
  }

  excluirRemetente(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/remetentes/${id}`);
  }

  // ------------------------------ LGPD (titular) ------------------------------

  /** Baixa em JSON tudo o que o sistema guarda sobre o contato. */
  exportarTitular(id: number): void {
    this.exportacao.baixarDe(
      `${this.url}/contatos/${id}/titular`,
      {},
      `dados-contato-${id}.json`,
      'Dados do contato exportados.',
    );
  }

  /** Exclui o contato a pedido do titular; manterBloqueio deixa o e-mail na supressao. */
  excluirTitular(id: number, manterBloqueio: boolean): Observable<void> {
    return this.http.delete<void>(`${this.url}/contatos/${id}/titular`, {
      params: montarParams({ manterBloqueio }),
    });
  }
}

/** Paginas publicas do mailing (sem login): descadastro, preferencias, versao web. */
@Injectable({ providedIn: 'root' })
export class MailingPublicoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/publico/mailing`;

  formulario(unidadeId: number): Observable<FormularioPublico> {
    return this.http.get<FormularioPublico>(`${this.url}/inscricao/${unidadeId}`, {
      context: semAviso(),
    });
  }

  inscrever(unidadeId: number, dados: InscricaoListaRequest): Observable<void> {
    return this.http.post<void>(`${this.url}/inscricao/${unidadeId}`, dados, {
      context: semAviso(),
    });
  }

  confirmarInscricao(token: string): Observable<InscricaoConfirmada> {
    return this.http.post<InscricaoConfirmada>(
      `${this.url}/inscricao/confirmar/${token}`,
      {},
      { context: semAviso() },
    );
  }

  consultar(token: string): Observable<DescadastroMailing> {
    return this.http.get<DescadastroMailing>(`${this.url}/descadastro/${token}`);
  }

  descadastrar(token: string, motivo: string | null): Observable<DescadastroMailing> {
    return this.http.post<DescadastroMailing>(`${this.url}/descadastro/${token}`, { motivo });
  }

  trocarCategoria(token: string, categoriaId: number): Observable<DescadastroMailing> {
    return this.http.post<DescadastroMailing>(`${this.url}/preferencias/${token}`, {
      categoriaId,
    });
  }

  versaoWeb(token: string): Observable<VersaoWeb> {
    return this.http.get<VersaoWeb>(`${this.url}/ver/${token}`);
  }

  confirmarRemetente(token: string): Observable<RemetenteMailing> {
    return this.http.post<RemetenteMailing>(`${this.url}/remetentes/confirmar/${token}`, {});
  }
}

/** A tela trata o erro (sem o snackbar padrao). */
function semAviso(): HttpContext {
  return new HttpContext().set(SEM_AVISO_DE_ERRO, true);
}
