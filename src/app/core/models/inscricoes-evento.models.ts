import {
  CategoriaParticipante,
  FuncaoEquipe,
  ModalidadeEvento,
  StatusEvento,
  TipoDesconto,
  TipoEvento,
} from './eventos.models';

// ---------------------------- formulario ----------------------------

export type TipoPergunta = 'TEXTO' | 'NUMERO' | 'SELECAO' | 'MULTIPLA' | 'SIM_NAO';

export const NOME_TIPO_PERGUNTA: Record<TipoPergunta, string> = {
  TEXTO: 'Texto',
  NUMERO: 'Número',
  SELECAO: 'Escolha uma opção',
  MULTIPLA: 'Várias opções',
  SIM_NAO: 'Sim ou não',
};

export interface PerguntaFormulario {
  id: number;
  rotulo: string;
  tipo: TipoPergunta;
  opcoes: string[];
  obrigatoria: boolean;
  ordem: number;
}

export interface PerguntaRequest {
  rotulo: string;
  tipo: TipoPergunta;
  opcoes: string[];
  obrigatoria: boolean;
  ordem: number | null;
}

export type Respostas = Record<number, string | number | boolean | string[]>;

// ---------------------------- inscricoes ----------------------------

export type StatusInscricao =
  | 'PENDENTE_PAGAMENTO'
  | 'PENDENTE_APROVACAO'
  | 'CONFIRMADA'
  | 'LISTA_ESPERA'
  | 'CANCELADA'
  | 'RECUSADA';

export const NOME_STATUS_INSCRICAO: Record<StatusInscricao, string> = {
  PENDENTE_PAGAMENTO: 'Aguardando pagamento',
  PENDENTE_APROVACAO: 'Aguardando comprovante',
  CONFIRMADA: 'Confirmada',
  LISTA_ESPERA: 'Lista de espera',
  CANCELADA: 'Cancelada',
  RECUSADA: 'Recusada',
};

export type OrigemInscricao = 'FORMULARIO_PUBLICO' | 'MANUAL' | 'IMPORTACAO';

export const NOME_ORIGEM: Record<OrigemInscricao, string> = {
  FORMULARIO_PUBLICO: 'Formulário público',
  MANUAL: 'Manual',
  IMPORTACAO: 'Importação',
};

export type StatusComprovante = 'PENDENTE' | 'APROVADO' | 'RECUSADO';

export const NOME_STATUS_COMPROVANTE: Record<StatusComprovante, string> = {
  PENDENTE: 'Comprovante em análise',
  APROVADO: 'Comprovante aprovado',
  RECUSADO: 'Comprovante recusado',
};

export type FormaPagamento = 'PIX' | 'DINHEIRO' | 'TRANSFERENCIA' | 'CARTAO' | 'ISENTO' | 'OUTRO';

export const NOME_FORMA_PAGAMENTO: Record<FormaPagamento, string> = {
  PIX: 'PIX',
  DINHEIRO: 'Dinheiro',
  TRANSFERENCIA: 'Transferência',
  CARTAO: 'Cartão',
  ISENTO: 'Isento',
  OUTRO: 'Outro',
};

export type StatusPagamento = 'PENDENTE' | 'CONFIRMADO' | 'ESTORNADO' | 'CANCELADO';

export const NOME_STATUS_PAGAMENTO: Record<StatusPagamento, string> = {
  PENDENTE: 'A conferir',
  CONFIRMADO: 'Confirmado',
  ESTORNADO: 'Estornado',
  CANCELADO: 'Cancelado',
};

export interface DescontoAplicado {
  regraId: number;
  nome: string;
  tipo: TipoDesconto;
  valorRegra: number | null;
  valorDesconto: number;
}

export interface InscricaoEventoResumo {
  id: number;
  codigo: string;
  pessoaId: number;
  nome: string;
  cpfMascarado: string;
  email: string | null;
  categoriaNome: string;
  status: StatusInscricao;
  origem: OrigemInscricao;
  valorFinal: number;
  isento: boolean;
  exigeComprovante: boolean;
  comprovanteStatus: StatusComprovante | null;
  dataInscricao: string;
}

export interface Pagamento {
  id: number;
  valor: number;
  forma: FormaPagamento;
  status: StatusPagamento;
  temComprovante: boolean;
  enviadoPeloParticipante: boolean;
  confirmadoPorNome: string | null;
  confirmadoEm: string | null;
  observacao: string | null;
  criadoEm: string;
}

export interface InscricaoEvento {
  id: number;
  eventoId: number;
  codigo: string;
  pessoaId: number;
  nome: string;
  cpf: string;
  oab: string | null;
  email: string | null;
  telefone: string | null;
  categoriaId: number;
  categoriaNome: string;
  loteNome: string | null;
  status: StatusInscricao;
  origem: OrigemInscricao;
  valorBase: number;
  valorDesconto: number;
  valorFinal: number;
  isento: boolean;
  descontos: DescontoAplicado[];
  cupomInformado: string | null;
  exigeComprovante: boolean;
  temComprovante: boolean;
  comprovanteStatus: StatusComprovante | null;
  comprovanteObservacao: string | null;
  respostas: { perguntaId: number; pergunta: string; resposta: string }[];
  aceiteLgpd: boolean;
  dataAceite: string | null;
  dataInscricao: string;
  confirmadaEm: string | null;
  canceladaEm: string | null;
  motivoCancelamento: string | null;
  pagamentos: Pagamento[];
}

export interface DadosParticipante {
  nomeCompleto: string;
  cpf: string;
  email: string;
  telefone: string | null;
  oabNumero: string | null;
  oabUf: string | null;
}

export interface InscricaoManualRequest {
  pessoaId: number | null;
  participante: DadosParticipante | null;
  categoriaId: number;
  cupom: string | null;
  respostas: Respostas | null;
  comprovanteAprovado: boolean;
}

export interface PagamentoRequest {
  valor: number;
  forma: FormaPagamento;
  observacao: string | null;
}

export interface ResultadoImportacao {
  criadas: number;
  jaInscritas: number;
  falhas: { linha: string; motivo: string }[];
}

export type ResumoInscricoes = Partial<Record<StatusInscricao, number>>;

// ---------------------------- publico ----------------------------

export interface EventoPublicoResumo {
  slug: string;
  titulo: string;
  tipo: TipoEvento;
  modalidade: ModalidadeEvento;
  status: StatusEvento;
  dataInicio: string;
  dataFim: string;
  local: string | null;
  unidadeNome: string;
  comissaoNome: string | null;
  gratuito: boolean;
  valorAtual: number | null;
  bannerUrl: string | null;
  inscricoesAbertas: boolean;
}

export interface EventoPublico {
  slug: string;
  titulo: string;
  descricao: string | null;
  tipo: TipoEvento;
  modalidade: ModalidadeEvento;
  status: StatusEvento;
  motivoCancelamento: string | null;
  dataInicio: string;
  dataFim: string;
  local: string | null;
  endereco: string | null;
  cargaHorariaTotal: number;
  unidadeNome: string;
  comissaoNome: string | null;
  bannerUrl: string | null;
  gratuito: boolean;
  valorBase: number | null;
  loteAtual: string | null;
  valorAtual: number | null;
  lotes: {
    nome: string;
    valor: number;
    inicio: string | null;
    fim: string | null;
    vigente: boolean;
    esgotado: boolean;
  }[];
  descontos: {
    nome: string;
    tipo: TipoDesconto;
    valor: number | null;
    quem: string;
    exigeComprovante: boolean;
  }[];
  vagasRestantes: number | null;
  permiteListaEspera: boolean;
  inscricoesAbertura: string | null;
  inscricoesEncerramento: string | null;
  inscricoesAbertas: boolean;
  situacaoInscricao: string | null;
  programacao: {
    titulo: string;
    descricao: string | null;
    inicio: string;
    fim: string;
    local: string | null;
    cargaHoraria: number;
  }[];
  equipe: {
    nome: string;
    funcao: FuncaoEquipe;
    funcaoDescricao: string | null;
    miniCurriculo: string | null;
    fotoUrl: string | null;
    sessaoTitulo: string | null;
  }[];
  categorias: CategoriaParticipante[];
  perguntas: PerguntaFormulario[];
  temCupons: boolean;
  captchaChaveSite: string | null;
  /** Unidade organizadora (logo do topo da pagina publica). */
  unidadeId: number;
}

export interface InscricaoPublicaRequest {
  participante: DadosParticipante;
  categoriaId: number;
  cupom: string | null;
  respostas: Respostas | null;
  aceiteLgpd: boolean;
  site: string | null;
  captcha: string | null;
}

/** Inscricao vista pelo participante (codigo + CPF). */
export interface MinhaInscricao {
  codigo: string;
  nome: string;
  cpfMascarado: string;
  categoriaNome: string;
  status: StatusInscricao;
  eventoTitulo: string;
  eventoSlug: string;
  eventoInicio: string;
  eventoFim: string;
  eventoLocal: string | null;
  valorBase: number;
  valorDesconto: number;
  valorFinal: number;
  isento: boolean;
  descontos: DescontoAplicado[];
  instrucoesPagamento: string | null;
  exigeComprovante: boolean;
  comprovanteStatus: StatusComprovante | null;
  comprovanteObservacao: string | null;
  pagamentos: { valor: number; status: StatusPagamento; criadoEm: string }[];
  podeCancelar: boolean;
  cancelavelAte: string | null;
  podeEnviarPagamento: boolean;
  posicaoListaEspera: number | null;
}

/** Comissao da posse de uma inscricao (termo de posse) ou opcao para escolher. */
export interface ComissaoPosseItem {
  comissaoId: number;
  nome: string;
  /** Cargo da pessoa na comissao ("membro(a)"), quando tem vinculo aprovado. */
  cargo: string | null;
  vinculoAprovado: boolean;
}

export interface ComissoesPosse {
  selecionadas: ComissaoPosseItem[];
  /** Comissoes ativas da unidade do evento. */
  opcoes: ComissaoPosseItem[];
}
