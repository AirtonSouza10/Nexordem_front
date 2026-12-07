export type AcaoAuditoria =
  'CRIACAO' | 'EDICAO' | 'INATIVACAO' | 'APROVACAO' | 'REJEICAO' | 'EXPORTACAO';

export type DadosAuditados = Record<string, unknown> | null;

export interface RegistroAuditoria {
  id: number;
  dataHora: string;
  usuarioId: number | null;
  usuarioNome: string | null;
  entidade: string;
  entidadeId: number | null;
  acao: AcaoAuditoria;
  dadosAntes: DadosAuditados;
  dadosDepois: DadosAuditados;
}

export interface FiltroAuditoria {
  entidade?: string | null;
  entidadeId?: number | null;
  usuarioId?: number | null;
  acao?: AcaoAuditoria | null;
  de?: string | null;
  ate?: string | null;
  page?: number;
  size?: number;
}

export const NOME_ACAO: Record<AcaoAuditoria, string> = {
  CRIACAO: 'Criação',
  EDICAO: 'Edição',
  INATIVACAO: 'Inativação',
  APROVACAO: 'Aprovação',
  REJEICAO: 'Rejeição',
  EXPORTACAO: 'Exportação',
};

export const NOME_ENTIDADE: Record<string, string> = {
  Pessoa: 'Pessoa',
  VinculoComissao: 'Integrante de comissão',
  Comissao: 'Comissão',
  Unidade: 'Unidade',
  Usuario: 'Usuário',
  TipoPessoa: 'Tipo de pessoa',
  Exportacao: 'Exportação',
};
