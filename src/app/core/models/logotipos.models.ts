export type VarianteLogotipo =
  'PRINCIPAL' | 'FUNDO_ESCURO' | 'SIMBOLO' | 'MONOCROMATICO' | 'PARCEIRO';
export type FormatoLogotipo = 'SVG' | 'PNG' | 'JPG' | 'WEBP';
export type CorFundoLogotipo = 'CLARO' | 'ESCURO';
export type OrigemLogotipo = 'UNIDADE' | 'UNIDADE_SUPERIOR' | 'CLIENTE' | 'NEXORDEM';

export interface Logotipo {
  id: number;
  unidadeId: number | null;
  unidadeNome: string | null;
  nome: string;
  variante: VarianteLogotipo;
  formato: FormatoLogotipo;
  larguraPx: number | null;
  alturaPx: number | null;
  corFundoRecomendada: CorFundoLogotipo;
  padrao: boolean;
  url: string;
  pngUrl: string;
  criadoEm: string;
  avisos: string[];
}

/** Logotipo que vale apos o fallback. Origem NEXORDEM = sem URL (usa o logotipo fixo do Nexordem). */
export interface LogotipoEfetivo {
  variante: VarianteLogotipo;
  origem: OrigemLogotipo;
  logotipoId: number | null;
  unidadeId: number | null;
  nome: string;
  url: string | null;
  pngUrl: string | null;
  larguraPx: number | null;
  alturaPx: number | null;
}

export interface LogotiposEfetivos {
  unidadeId: number | null;
  unidadeNome: string | null;
  principal: LogotipoEfetivo;
  fundoEscuro: LogotipoEfetivo;
  simbolo: LogotipoEfetivo;
  monocromatico: LogotipoEfetivo;
  parceiros: LogotipoEfetivo[];
}

export const NOME_VARIANTE: Record<VarianteLogotipo, string> = {
  PRINCIPAL: 'Principal',
  FUNDO_ESCURO: 'Para fundo escuro',
  SIMBOLO: 'Símbolo',
  MONOCROMATICO: 'Monocromático',
  PARCEIRO: 'Parceiro',
};
