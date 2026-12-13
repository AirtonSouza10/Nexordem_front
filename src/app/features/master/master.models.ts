import { Pagina } from '../../core/models/auth.models';

export type SituacaoEmpresa = 'ATIVA' | 'SUSPENSA';
export type SituacaoLiberacao = 'ATIVA' | 'SUSPENSA';

export interface EmpresaResumoMaster {
  id: number;
  nome: string;
  nomeExibicao: string;
  slug: string;
  cnpj: string | null;
  situacao: SituacaoEmpresa;
  usuarios: number;
  unidades: number;
  sistemas: string[];
  criadoEm: string;
}

export interface LiberacaoSistema {
  codigo: string;
  nome: string;
  icone: string;
  cor: string;
  liberado: boolean;
  situacao: SituacaoLiberacao | null;
  inicio: string | null;
  fim: string | null;
  vigente: boolean;
}

export interface AdministradorEmpresa {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
  criadoEm: string;
}

export interface EmpresaMaster {
  id: number;
  nome: string;
  nomeExibicao: string;
  slug: string;
  cnpj: string | null;
  situacao: SituacaoEmpresa;
  usuarios: number;
  unidades: number;
  sistemas: LiberacaoSistema[];
  administradores: AdministradorEmpresa[];
  criadoEm: string;
}

export interface EmpresaRequest {
  nome: string;
  nomeExibicao: string;
  slug: string;
  cnpj: string;
}

export interface SistemaCatalogo {
  id: number;
  codigo: string;
  nome: string;
  descricaoCurta: string;
  descricaoLonga: string | null;
  icone: string;
  cor: string;
  rotaEntrada: string;
  ativo: boolean;
  naLanding: boolean;
  ordem: number;
  empresas: number;
}

export type SistemaRequest = Omit<SistemaCatalogo, 'id' | 'codigo' | 'rotaEntrada' | 'empresas'>;

export type PaginaEmpresas = Pagina<EmpresaResumoMaster>;

/** Identificador de URL a partir de um nome: minusculas, sem acento, palavras unidas por hifen. */
export function gerarSlug(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/** CNPJ com mascara (00.000.000/0000-00); vazio se nao houver. */
export function formatarCnpj(cnpj: string | null): string {
  if (!cnpj || cnpj.length !== 14) {
    return cnpj ?? '';
  }
  return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}
