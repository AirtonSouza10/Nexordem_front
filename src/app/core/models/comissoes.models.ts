/** Codigo de um tipo cadastrado (ex.: ADVOGADO, ESTUDANTE, MEMBRO_OUVINTE ou outros criados no sistema). */
export type TipoPessoa = string;
export type Cargo =
  | 'PRESIDENTE'
  | 'VICE_PRESIDENTE'
  | 'SECRETARIO_GERAL'
  | 'SECRETARIO_ADJUNTO'
  | 'MEMBRO'
  | 'ESTUDANTE'
  | 'OUVINTE';
export type StatusVinculo = 'PENDENTE' | 'APROVADO' | 'REJEITADO' | 'INATIVO';
export type StatusContato = 'OK' | 'SEM_MARCACAO' | 'NAO_CONSTA_FICHAS' | 'SEM_CONTATO';
export type StatusDiretoria = 'OK' | 'FALTA_INTEGRANTES' | 'SEM_CONTATO';
export type GrupoVinculo = 'DIRETORIA' | 'MEMBROS' | 'ESTUDANTES_OUVINTES';

export const CARGOS_DIRETORIA: Cargo[] = [
  'PRESIDENTE',
  'VICE_PRESIDENTE',
  'SECRETARIO_GERAL',
  'SECRETARIO_ADJUNTO',
];

export interface TipoPessoaInfo {
  id: number;
  codigo: string;
  nome: string;
  cargoPadrao: Cargo;
  permiteDiretoria: boolean;
  publico: boolean;
  sistema: boolean;
  ativo: boolean;
  exigeOab: boolean;
  cargosPermitidos: Cargo[];
  pessoas: number;
}

export const NOME_CARGO: Record<string, string> = {
  PRESIDENTE: 'Presidente',
  VICE_PRESIDENTE: 'Vice-Presidente',
  SECRETARIO_GERAL: 'Secretário(a)-Geral',
  SECRETARIO_ADJUNTO: 'Secretário(a) Adjunto(a)',
  MEMBRO: 'Membro',
  ESTUDANTE: 'Estudante',
  OUVINTE: 'Ouvinte',
};

export const NOME_STATUS_CONTATO: Record<string, string> = {
  OK: 'OK',
  SEM_MARCACAO: 'Sem marcação',
  NAO_CONSTA_FICHAS: 'Não consta nas fichas',
  SEM_CONTATO: 'Sem contato',
};

export const NOME_STATUS_DIRETORIA: Record<string, string> = {
  OK: 'OK',
  FALTA_INTEGRANTES: 'Falta integrantes',
  SEM_CONTATO: 'Sem contato',
};

export const NOME_STATUS_VINCULO: Record<string, string> = {
  PENDENTE: 'Pendente',
  APROVADO: 'Aprovado',
  REJEITADO: 'Rejeitado',
  INATIVO: 'Inativo',
};

export interface Contagem {
  totalAdvogados: number;
  cargosDiretoriaPreenchidos: number;
  cargosDiretoriaVagos: number;
  membrosSemCargo: number;
  estudantesEOuvintes: number;
  pendentes: number;
  totalGeral: number;
}

export interface Comissao {
  id: number;
  unidadeId: number;
  unidadeNome: string;
  nome: string;
  descricao: string | null;
  statusDiretoria: StatusDiretoria;
  statusDiretoriaManual: boolean;
  ativo: boolean;
  contagem: Contagem;
}

export interface PessoaResumo {
  id: number;
  nomeCompleto: string;
  cpfMascarado: string | null;
  oabNumero: string | null;
  oabUf: string;
  tipo: TipoPessoa;
  tipoNome: string;
  licenciadoOab: boolean;
  email: string | null;
  telefone: string | null;
  ativo: boolean;
}

export interface Pessoa {
  id: number;
  nomeCompleto: string;
  cpf: string | null;
  oabNumero: string | null;
  oabUf: string;
  email: string | null;
  telefone: string | null;
  tipo: TipoPessoa;
  tipoNome: string;
  licenciadoOab: boolean;
  instituicaoEnsino: string | null;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface PessoaRequest {
  nomeCompleto: string;
  cpf: string | null;
  oabNumero: string | null;
  oabUf: string | null;
  email: string | null;
  telefone: string | null;
  tipo: TipoPessoa;
  licenciadoOab: boolean;
  instituicaoEnsino: string | null;
}

export interface PessoaVinculo {
  vinculoId: number;
  comissaoId: number;
  comissaoNome: string;
  unidadeId: number;
  unidadeNome: string;
  cargo: Cargo;
  status: StatusVinculo;
  statusContato: StatusContato;
  dataInscricao: string;
}

export interface Vinculo {
  id: number;
  comissaoId: number;
  comissaoNome: string;
  unidadeId: number;
  unidadeNome: string;
  pessoaId: number;
  pessoaNome: string;
  pessoaTipo: TipoPessoa;
  pessoaTipoNome: string;
  cpfMascarado: string | null;
  oabNumero: string | null;
  oabUf: string;
  email: string | null;
  telefone: string | null;
  licenciadoOab: boolean;
  cargo: Cargo;
  status: StatusVinculo;
  statusContato: StatusContato;
  dataInscricao: string;
  dataAprovacao: string | null;
  aprovadoPorNome: string | null;
  origem: 'FORMULARIO' | 'IMPORTACAO' | 'MANUAL';
  observacoes: string | null;
}
