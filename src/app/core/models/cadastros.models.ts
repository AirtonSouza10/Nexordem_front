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
  /** Hub: administrador da empresa (todos os sistemas liberados). */
  administrador?: boolean;
  /** Hub: acesso a cada sistema (desligado = sem acesso, perfil guardado). */
  acessos?: AcessoUsuario[];
}

export interface AcessoUsuario {
  sistema: string;
  nome: string;
  perfil: Perfil;
  ativo: boolean;
}

/** Sistema liberado para a empresa e os perfis que ele aceita. */
export interface SistemaDisponivel {
  codigo: string;
  nome: string;
  icone: string;
  cor: string;
  perfis: Perfil[];
}

export interface UsuarioRequest {
  nome: string;
  email: string;
  senha: string | null;
  unidadeIds: number[];
  /** Formato antigo (um perfil no sistema atual); com administrador/acessos, fica de fora. */
  perfil?: Perfil;
  administrador?: boolean;
  acessos?: { sistema: string; perfil: Perfil }[];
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
