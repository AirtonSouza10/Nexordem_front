/** ADMIN_MASTER: dono da plataforma (hub), sem empresa; nao usa os sistemas das empresas. */
export type Perfil =
  | 'ADMIN_MASTER'
  | 'SUPER_ADMIN'
  | 'GESTOR'
  | 'PRESIDENTE_COMISSAO'
  | 'EQUIPE_EVENTO'
  | 'MARKETING';
export type TipoUnidade = 'SEDE' | 'SUBSECAO';

export interface UnidadeResumo {
  id: number;
  nome: string;
  tipo: TipoUnidade;
}

export type TemaInterface = 'CLARO' | 'ESCURO' | 'SISTEMA';

/** Preferencias de interface salvas no backend (valem em qualquer navegador). */
export interface PreferenciasUsuario {
  sidebarRecolhida: boolean;
  tema: TemaInterface;
}

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  unidades: UnidadeResumo[];
  /** Ausente em sessoes salvas antes desta versao. */
  preferencias?: PreferenciasUsuario;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tipo: string;
  expiraEm: string;
  usuario: UsuarioLogado;
}

export interface ErroApi {
  codigo: string;
  mensagem: string;
  campos: { campo: string; mensagem: string }[];
}

export interface Pagina<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}
