export type AcaoAuditoria =
  | 'CRIACAO'
  | 'EDICAO'
  | 'INATIVACAO'
  | 'APROVACAO'
  | 'REJEICAO'
  | 'EXPORTACAO'
  | 'EXCLUSAO'
  | 'ENVIO';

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
  EXCLUSAO: 'Exclusão',
  ENVIO: 'Envio de e-mail',
};

export const NOME_ENTIDADE: Record<string, string> = {
  Pessoa: 'Pessoa',
  VinculoComissao: 'Integrante de comissão',
  Comissao: 'Comissão',
  Unidade: 'Unidade',
  Usuario: 'Usuário',
  TipoPessoa: 'Tipo de pessoa',
  Exportacao: 'Exportação',
  Evento: 'Evento',
  SessaoEvento: 'Sessão de evento',
  EquipeEvento: 'Equipe de evento',
  CategoriaParticipante: 'Categoria de participante',
  LoteIngresso: 'Lote de ingresso',
  RegraDesconto: 'Regra de desconto',
  ModeloEmail: 'Modelo de e-mail',
  ModeloCertificado: 'Modelo de certificado',
  ConfiguracaoCertificadoEvento: 'Certificados do evento (configuração)',
  Certificado: 'Certificado',
  ConfiguracaoEmailEvento: 'E-mails automáticos do evento',
  InscricaoEvento: 'Inscrição em evento',
  Pagamento: 'Pagamento',
  PerguntaFormulario: 'Pergunta do formulário',
  EnvioEmail: 'Campanha de e-mail',
  EnvioCertificado: 'Envio de certificados',
  EmailMensagem: 'E-mail do evento',
  Empresa: 'Empresa',
  EmpresaSistema: 'Sistema liberado para a empresa',
  Sistema: 'Sistema do catálogo',
};
