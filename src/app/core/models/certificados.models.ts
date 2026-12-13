export type OrientacaoCertificado = 'PAISAGEM' | 'RETRATO';
export type TipoCertificado = 'PARTICIPANTE' | 'PALESTRANTE' | 'ORGANIZADOR' | 'OUTRO';
export type StatusCertificado = 'VALIDO' | 'REVOGADO' | 'SUBSTITUIDO';
export type StatusEmissao = 'PROCESSANDO' | 'CONCLUIDA' | 'FALHA';
export type CargaEquipe = 'SESSAO_OU_EVENTO' | 'EVENTO';

export const NOME_TIPO_CERTIFICADO: Record<TipoCertificado, string> = {
  PARTICIPANTE: 'Participante',
  PALESTRANTE: 'Palestrante',
  ORGANIZADOR: 'Organização',
  OUTRO: 'Equipe',
};

export const NOME_STATUS_CERTIFICADO: Record<StatusCertificado, string> = {
  VALIDO: 'Válido',
  REVOGADO: 'Revogado',
  SUBSTITUIDO: 'Substituído',
};

export type TipoModelo = 'HTML' | 'IMAGEM_FUNDO';
export type TipoCampo = 'TEXTO' | 'QRCODE' | 'ASSINATURAS' | 'LOGOTIPO';
export type FonteCampo = 'SERIF' | 'SANS' | 'MONO';
export type AlinhamentoCampo = 'ESQUERDA' | 'CENTRO' | 'DIREITA';

/**
 * Campo do modelo com fundo: posicao e tamanho em % da pagina, a partir do canto superior esquerdo.
 * No LOGOTIPO, conteudo diz qual logo (ver CHAVES_LOGOTIPO) e o logo cabe na caixa sem distorcer.
 */
export interface CampoPosicionado {
  tipo: TipoCampo;
  conteudo: string | null;
  x: number;
  y: number;
  largura: number;
  altura: number;
  fonte: FonteCampo;
  /** Em pontos. */
  tamanho: number;
  cor: string;
  alinhamento: AlinhamentoCampo;
  negrito: boolean;
  italico: boolean;
}

export interface ModeloCertificado {
  id: number;
  unidadeId: number | null;
  unidadeNome: string | null;
  nome: string;
  tipo: TipoModelo;
  orientacao: OrientacaoCertificado;
  htmlConteudo: string | null;
  cssConteudo: string | null;
  versoHtml: string | null;
  imagemFundoId: string | null;
  imagemFundoTipo: string | null;
  campos: CampoPosicionado[];
  ativo: boolean;
  padrao: boolean;
  atualizadoEm: string;
}

export interface ModeloCertificadoRequest {
  unidadeId: number | null;
  nome: string;
  tipo: TipoModelo;
  orientacao: OrientacaoCertificado;
  htmlConteudo: string | null;
  cssConteudo: string | null;
  versoHtml: string | null;
  imagemFundoId: string | null;
  campos: CampoPosicionado[] | null;
  ativo: boolean;
}

export interface Assinatura {
  nome: string;
  cargo: string | null;
  arquivoId: string | null;
}

export interface ConfiguracaoCertificado {
  modeloParticipanteId: number | null;
  modeloPalestranteId: number | null;
  modeloOrganizadorId: number | null;
  textoParticipante: string | null;
  textoPalestrante: string | null;
  textoOrganizador: string | null;
  assinaturas: Assinatura[];
  incluirVerso: boolean;
  cargaEquipe: CargaEquipe;
  emitirAoFinalizar: boolean;
  /** Template do editor visual do tipo (tem precedencia sobre o modelo antigo). */
  templateParticipanteId: number | null;
  templatePalestranteId: number | null;
  templateOrganizadorId: number | null;
  /** Termo de posse: texto do periodo ("para o ano de 2026"); vazio = padrao. */
  posseMandato?: string | null;
}

export interface CertificadoResumo {
  id: number;
  codigo: string;
  status: StatusCertificado;
  versao: number;
  cargaHoraria: number;
  emitidoEm: string;
  enviadoPorEmailEm: string | null;
  motivoRevogacao: string | null;
}

export interface ElegivelCertificado {
  tipo: TipoCertificado;
  inscricaoId: number | null;
  equipeId: number | null;
  pessoaId: number;
  nome: string;
  cpfMascarado: string | null;
  email: string | null;
  funcao: string | null;
  atividade: string | null;
  frequencia: number | null;
  cargaHoraria: number;
  elegivel: boolean;
  motivo: string | null;
  certificado: CertificadoResumo | null;
  /** Termo de posse: a comissao deste termo (um termo por comissao). */
  comissaoPosseId?: number | null;
  comissaoPosse?: string | null;
  /** O que falta para emitir (atalho na tela). */
  pendencia?: PendenciaCertificado | null;
}

export type PendenciaCertificado = 'ESCOLHER_COMISSAO' | 'MODELO_EQUIPE';

export interface EmissaoCertificados {
  id: number;
  status: StatusEmissao;
  total: number;
  processados: number;
  emitidos: number;
  falhas: number;
  erros: { nome: string; mensagem: string }[];
  enviarEmail: boolean;
  criadoEm: string;
  concluidaEm: string | null;
}

export interface PainelCertificados {
  participantes: ElegivelCertificado[];
  equipe: ElegivelCertificado[];
  frequenciaMinima: number;
  podeEmitir: boolean;
  motivoNaoEmite: string | null;
  validos: number;
  revogados: number;
  emissao: EmissaoCertificados | null;
  /** O modelo dos participantes e um termo de posse (um termo por comissao). */
  termoPosse?: boolean;
}

export interface ValidacaoCertificado {
  codigo: string;
  status: StatusCertificado;
  nome: string;
  tipo: string;
  funcao: string | null;
  eventoTitulo: string;
  eventoPeriodo: string;
  unidade: string;
  /** Nulo no termo de posse. */
  cargaHoraria: string | null;
  emitidoEm: string;
  motivoRevogacao: string | null;
  revogadoEm: string | null;
  hashArquivo: string;
  unidadeId: number;
  /** "termo de posse" ou "certificado". */
  documento?: string | null;
  /** Termo de posse: a comissao. */
  comissao?: string | null;
}

export interface CertificadoParticipante {
  codigo: string;
  tipo: string;
  funcao: string | null;
  eventoTitulo: string;
  cargaHoraria: string;
  emitidoEm: string;
}

/** Minutos em "3 horas" / "1h30". */
export function horas(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (!m) return h === 1 ? '1 hora' : `${h} horas`;
  return `${h}h${String(m).padStart(2, '0')}`;
}
