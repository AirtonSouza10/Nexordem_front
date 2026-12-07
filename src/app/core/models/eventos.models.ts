export type TipoEvento = 'PALESTRA' | 'CURSO' | 'WORKSHOP' | 'SEMINARIO' | 'CONGRESSO' | 'OUTRO';
export type ModalidadeEvento = 'PRESENCIAL' | 'ONLINE' | 'HIBRIDO';
export type StatusEvento =
  | 'RASCUNHO'
  | 'PUBLICADO'
  | 'INSCRICOES_ENCERRADAS'
  | 'EM_ANDAMENTO'
  | 'FINALIZADO'
  | 'CANCELADO';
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
