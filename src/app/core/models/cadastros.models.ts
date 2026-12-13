import { Perfil, TipoUnidade, UnidadeResumo } from './auth.models';

export interface Unidade {
  id: number;
  nome: string;
  tipo: TipoUnidade;
  cidade: string | null;
  uf: string;
  unidadePaiId: number | null;
  unidadePaiNome: string | null;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface UnidadeRequest {
  nome: string;
  tipo: TipoUnidade;
  cidade: string | null;
  uf: string;
  unidadePaiId: number | null;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  ativo: boolean;
  unidades: UnidadeResumo[];
  criadoEm: string;
  atualizadoEm: string;
}

export interface UsuarioRequest {
  nome: string;
  email: string;
  senha: string | null;
  perfil: Perfil;
  unidadeIds: number[];
}

export const NOME_PERFIL: Record<Perfil | string, string> = {
  ADMIN_MASTER: 'Administrador master',
  SUPER_ADMIN: 'Super administrador',
  GESTOR: 'Gestor',
  PRESIDENTE_COMISSAO: 'Presidente de comissão',
  EQUIPE_EVENTO: 'Equipe de evento',
  MARKETING: 'Marketing (Mailing)',
};

export const NOME_TIPO_UNIDADE: Record<TipoUnidade | string, string> = {
  SEDE: 'Sede',
  SUBSECAO: 'Subseção',
};
