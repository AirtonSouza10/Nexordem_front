export type TipoEvento = 'PALESTRA' | 'CURSO' | 'WORKSHOP' | 'SEMINARIO' | 'CONGRESSO' | 'OUTRO';
export type ModalidadeEvento = 'PRESENCIAL' | 'ONLINE' | 'HIBRIDO';
export type StatusEvento =
  'RASCUNHO' | 'PUBLICADO' | 'INSCRICOES_ENCERRADAS' | 'EM_ANDAMENTO' | 'FINALIZADO' | 'CANCELADO';
/** Papel do usuario no evento: GESTAO edita tudo; ORGANIZADOR cuida de inscricoes etc.; CHECKIN so faz check-in. */
export type PapelEvento = 'GESTAO' | 'ORGANIZADOR' | 'CHECKIN';
export type FuncaoEquipe =
  | 'ORGANIZADOR'
  | 'COORDENADOR'
  | 'PALESTRANTE'
  | 'MEDIADOR'
  | 'DEBATEDOR'
  | 'MESTRE_CERIMONIAS'
  | 'APOIO'
  | 'CHECKIN'
  | 'OUTRO';

export const NOME_TIPO_EVENTO: Record<TipoEvento, string> = {
  PALESTRA: 'Palestra',
  CURSO: 'Curso',
  WORKSHOP: 'Workshop',
  SEMINARIO: 'Seminário',
  CONGRESSO: 'Congresso',
  OUTRO: 'Outro',
};

export const NOME_MODALIDADE: Record<ModalidadeEvento, string> = {
  PRESENCIAL: 'Presencial',
  ONLINE: 'On-line',
  HIBRIDO: 'Híbrido',
};

export const NOME_STATUS_EVENTO: Record<StatusEvento, string> = {
  RASCUNHO: 'Rascunho',
  PUBLICADO: 'Publicado',
  INSCRICOES_ENCERRADAS: 'Inscrições encerradas',
  EM_ANDAMENTO: 'Em andamento',
  FINALIZADO: 'Finalizado',
  CANCELADO: 'Cancelado',
};

export const NOME_PAPEL: Record<PapelEvento, string> = {
  GESTAO: 'Gestão',
  ORGANIZADOR: 'Organizador',
  CHECKIN: 'Check-in',
};

export const NOME_FUNCAO: Record<FuncaoEquipe, string> = {
  ORGANIZADOR: 'Organizador(a)',
  COORDENADOR: 'Coordenador(a)',
  PALESTRANTE: 'Palestrante',
  MEDIADOR: 'Mediador(a)',
  DEBATEDOR: 'Debatedor(a)',
  MESTRE_CERIMONIAS: 'Mestre de cerimônias',
  APOIO: 'Apoio',
  CHECKIN: 'Check-in',
  OUTRO: 'Outra função',
};

export interface EventoResumo {
  id: number;
  titulo: string;
  slug: string;
  tipo: TipoEvento;
  modalidade: ModalidadeEvento;
  status: StatusEvento;
  dataInicio: string;
  dataFim: string;
  local: string | null;
  unidadeId: number;
  unidadeNome: string;
  comissaoId: number | null;
  comissaoNome: string | null;
  capacidade: number | null;
  gratuito: boolean;
  valorBase: number | null;
  publico: boolean;
  bannerUrl: string | null;
  cargaHorariaTotal: number;
  papel: PapelEvento | null;
  /** Inscricoes que ocupam vaga (confirmadas e pendentes). */
  ocupadas: number | null;
  /** Pagamentos confirmados; null para quem so faz check-in. */
  arrecadado: number | null;
}

export interface EventoRequest {
  unidadeId: number;
  comissaoId: number | null;
  titulo: string;
  slug: string | null;
  descricao: string | null;
  tipo: TipoEvento;
  modalidade: ModalidadeEvento;
  local: string | null;
  endereco: string | null;
  linkTransmissao: string | null;
  dataInicio: string;
  dataFim: string;
  cargaHorariaManual: boolean;
  cargaHorariaTotal: number | null;
  capacidade: number | null;
  permiteListaEspera: boolean;
  inscricoesAbertura: string | null;
  inscricoesEncerramento: string | null;
  gratuito: boolean;
  valorBase: number | null;
  instrucoesPagamento: string | null;
  horasLimiteCancelamento: number;
  frequenciaMinimaCertificado: number;
  publico: boolean;
}

export interface Evento extends Omit<EventoRequest, 'slug'> {
  id: number;
  slug: string;
  unidadeNome: string;
  comissaoNome: string | null;
  cargaHorariaTotal: number;
  status: StatusEvento;
  motivoCancelamento: string | null;
  bannerUrl: string | null;
  totalSessoes: number;
  totalEquipe: number;
  criadoEm: string;
  atualizadoEm: string;
  papel: PapelEvento | null;
}

export interface SessaoEvento {
  id: number;
  eventoId: number;
  titulo: string;
  descricao: string | null;
  inicio: string;
  fim: string;
  local: string | null;
  cargaHoraria: number;
  ordem: number;
}

export interface SessaoRequest {
  titulo: string;
  descricao: string | null;
  inicio: string;
  fim: string;
  local: string | null;
  cargaHoraria: number | null;
  ordem: number | null;
}

export interface MembroEquipe {
  id: number;
  eventoId: number;
  pessoaId: number;
  pessoaNome: string;
  pessoaTipoNome: string;
  oabNumero: string | null;
  oabUf: string;
  cpfMascarado: string | null;
  email: string | null;
  sessaoId: number | null;
  sessaoTitulo: string | null;
  funcao: FuncaoEquipe;
  funcaoDescricao: string | null;
  miniCurriculo: string | null;
  fotoUrl: string | null;
  exibirNaPaginaPublica: boolean;
  usuarioId: number | null;
  usuarioNome: string | null;
  usuarioEmail: string | null;
  ordem: number;
}

export interface EquipeRequest {
  pessoaId: number;
  sessaoId: number | null;
  funcao: FuncaoEquipe;
  funcaoDescricao: string | null;
  miniCurriculo: string | null;
  exibirNaPaginaPublica: boolean;
  ordem: number | null;
}

export interface UsuarioOpcao {
  id: number;
  nome: string;
  email: string;
  perfil: string;
}

export type AcaoStatusEvento =
  | 'publicar'
  | 'despublicar'
  | 'encerrar-inscricoes'
  | 'reabrir-inscricoes'
  | 'iniciar'
  | 'finalizar';

// ---------------------------- precos (fase 2) ----------------------------

export interface CategoriaParticipante {
  id: number;
  codigo: string;
  nome: string;
  descricao: string | null;
  exigeComprovante: boolean;
  ativo: boolean;
  ordem: number;
}

export interface CategoriaRequest {
  nome: string;
  descricao: string | null;
  exigeComprovante: boolean;
  ordem: number | null;
}

export interface LoteIngresso {
  id: number;
  eventoId: number;
  nome: string;
  valor: number;
  inicioVigencia: string | null;
  fimVigencia: string | null;
  quantidadeMaxima: number | null;
  ordem: number;
  vendidos: number;
  vigenteAgora: boolean;
}

export interface LoteRequest {
  nome: string;
  valor: number;
  inicioVigencia: string | null;
  fimVigencia: string | null;
  quantidadeMaxima: number | null;
  ordem: number | null;
}

export type TipoDesconto = 'PERCENTUAL' | 'VALOR_FIXO' | 'ISENCAO';
export type CriterioDesconto =
  'CATEGORIA' | 'CUPOM' | 'MEMBRO_COMISSAO' | 'LISTA_CPF' | 'PRIMEIROS_N';

export const NOME_TIPO_DESCONTO: Record<TipoDesconto, string> = {
  PERCENTUAL: 'Percentual',
  VALOR_FIXO: 'Valor fixo',
  ISENCAO: 'Isenção',
};

export const NOME_CRITERIO: Record<CriterioDesconto, string> = {
  CATEGORIA: 'Por categoria',
  CUPOM: 'Cupom',
  MEMBRO_COMISSAO: 'Integrante de comissão',
  LISTA_CPF: 'Lista de CPFs',
  PRIMEIROS_N: 'Primeiras inscrições',
};

export interface RegraDesconto {
  id: number;
  eventoId: number | null;
  unidadeId: number | null;
  unidadeNome: string | null;
  nome: string;
  tipo: TipoDesconto;
  valor: number | null;
  criterio: CriterioDesconto;
  categoriaId: number | null;
  categoriaNome: string | null;
  codigoCupom: string | null;
  comissaoId: number | null;
  comissaoNome: string | null;
  limiteUsos: number | null;
  usosRealizados: number;
  inicioVigencia: string | null;
  fimVigencia: string | null;
  exigeComprovante: boolean;
  cumulativa: boolean;
  prioridade: number;
  ativo: boolean;
  cpfs: string[];
}

export interface RegraRequest {
  nome: string;
  tipo: TipoDesconto;
  valor: number | null;
  criterio: CriterioDesconto;
  categoriaId: number | null;
  codigoCupom: string | null;
  comissaoId: number | null;
  limiteUsos: number | null;
  inicioVigencia: string | null;
  fimVigencia: string | null;
  exigeComprovante: boolean;
  cumulativa: boolean;
  prioridade: number;
  ativo: boolean;
  cpfs: string[];
  unidadeId: number | null;
}

export interface SimulacaoRequest {
  categoriaId: number;
  cupom: string | null;
  cpf: string | null;
  comissaoId: number | null;
  dataReferencia: string | null;
}

export interface ResultadoPreco {
  valorBase: number;
  loteId: number | null;
  loteNome: string | null;
  descontos: {
    regraId: number;
    nome: string;
    tipo: TipoDesconto;
    valorRegra: number | null;
    valorDesconto: number;
  }[];
  valorDesconto: number;
  valorFinal: number;
  isento: boolean;
  exigeComprovante: boolean;
  cupomInvalido: boolean;
}

/** Texto curto do desconto: "50%", "R$ 20,00", "Isenção". */
export function resumoDesconto(r: Pick<RegraDesconto, 'tipo' | 'valor'>): string {
  if (r.tipo === 'ISENCAO') return 'Isenção';
  const v = r.valor ?? 0;
  return r.tipo === 'PERCENTUAL'
    ? `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
    : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Quem recebe o desconto, em uma linha. */
export function resumoCriterio(r: RegraDesconto): string {
  switch (r.criterio) {
    case 'CATEGORIA':
      return `Categoria ${r.categoriaNome ?? ''}`.trim();
    case 'CUPOM':
      return `Cupom ${r.codigoCupom ?? ''}`.trim();
    case 'MEMBRO_COMISSAO':
      return r.comissaoNome
        ? `Integrantes da ${r.comissaoNome}`
        : 'Integrantes de qualquer comissão da unidade';
    case 'LISTA_CPF':
      return `${r.cpfs.length} CPF(s) da lista`;
    case 'PRIMEIROS_N':
      return `Primeiras ${r.limiteUsos ?? 0} inscrições`;
  }
}
