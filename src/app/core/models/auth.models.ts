/** ADMIN_MASTER: dono da plataforma (hub), sem empresa; nao usa os sistemas das empresas. */
export type Perfil =
  'ADMIN_MASTER' | 'SUPER_ADMIN' | 'GESTOR' | 'PRESIDENTE_COMISSAO' | 'EQUIPE_EVENTO' | 'MARKETING';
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

/** Papel na plataforma (hub), independente do perfil dentro de cada sistema. */
export type PapelPlataforma = 'ADMIN_MASTER' | 'ADMIN_EMPRESA' | 'MEMBRO';

/** Empresa do usuario logado (nula para o administrador master). */
export interface EmpresaResumo {
  id: number;
  nome: string;
  nomeExibicao: string;
  slug: string;
  logotipoUrl: string | null;
}

/** Sistema liberado para o usuario, com o perfil dele ali. */
export interface SistemaLiberado {
  codigo: string;
  nome: string;
  descricaoCurta: string;
  icone: string;
  cor: string;
  rotaEntrada: string;
  perfil: Perfil;
}

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  /** Perfil no sistema atual (Gestao de Comissoes e Eventos). */
  perfil: Perfil;
  unidades: UnidadeResumo[];
  /** Ausente em sessoes salvas antes desta versao. */
  preferencias?: PreferenciasUsuario;
  /** Hub (Fase 3). Ausentes em sessoes salvas antes desta versao. */
  papel?: PapelPlataforma;
  empresa?: EmpresaResumo | null;
  sistemas?: SistemaLiberado[];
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
