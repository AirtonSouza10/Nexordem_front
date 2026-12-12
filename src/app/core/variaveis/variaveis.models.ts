import { VariavelEmail } from '../models/emails.models';

/** Onde o texto e usado: define quais variaveis existem (ver VariavelRegistry no backend). */
export type ContextoVariaveis =
  'MAILING_CONTATO' | 'EVENTO_INSCRICAO' | 'EVENTO_EQUIPE' | 'EVENTO_GERAL' | 'CERTIFICADO';

export type TipoVariavel = NonNullable<VariavelEmail['tipo']>;

export interface FormatacaoVariavel {
  /** O que vai depois do "|", ex.: data:"dd/MM/yyyy". */
  expressao: string;
  rotulo: string;
  /** O valor de exemplo com a formatacao. */
  exemplo: string;
}

export interface VariavelDef {
  chave: string;
  rotulo: string;
  descricao: string;
  tipo: TipoVariavel;
  grupo: string;
  exemplo: string;
  bruta: boolean;
  formatacoes: FormatacaoVariavel[];
}

export interface GrupoVariaveis {
  grupo: string;
  rotulo: string;
  variaveis: VariavelDef[];
}

export interface VariaveisContexto {
  contexto: ContextoVariaveis;
  grupos: GrupoVariaveis[];
  /** Aceitas no texto sem aparecer no menu (links do rodape do mailing nos e-mails de eventos). */
  toleradas: string[];
  /** Nomes das formatacoes validas. */
  formatacoes: string[];
}
