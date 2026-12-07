import { TipoUnidade } from './auth.models';
import { Cargo, StatusContato, StatusVinculo, TipoPessoa } from './comissoes.models';

export interface UnidadePublica {
  id: number;
  nome: string;
  tipo: TipoUnidade;
}

export interface ComissaoPublica {
  id: number;
  nome: string;
  descricao: string | null;
}

export interface InscricaoPublica {
  nomeCompleto: string;
  cpf: string;
  tipo: TipoPessoa;
  oabNumero: string | null;
  oabUf: string | null;
  licenciadoOab: boolean;
  instituicaoEnsino: string | null;
  email: string;
  telefone: string;
  unidadeId: number;
  comissaoIds: number[];
  consentimento: boolean;
  site: string;
}

export interface FiltroInscricoes {
  status?: StatusVinculo | null;
  unidadeId?: number | null;
  comissaoId?: number | null;
  tipo?: TipoPessoa | null;
  de?: string | null;
  ate?: string | null;
  termo?: string | null;
}

export interface Aprovacao {
  cargo?: Cargo | null;
  statusContato?: StatusContato | null;
  observacoes?: string | null;
}

export interface ResultadoLote {
  processados: number[];
  falhas: { id: number; codigo: string; mensagem: string }[];
}

export const NOME_ORIGEM: Record<string, string> = {
  FORMULARIO: 'Formulário',
  IMPORTACAO: 'Importação',
  MANUAL: 'Manual',
};
