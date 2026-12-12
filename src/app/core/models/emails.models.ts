export type FinalidadeEmail =
  | 'INSCRICAO_RECEBIDA'
  | 'CONFIRMACAO_INSCRICAO'
  | 'PAGAMENTO_CONFIRMADO'
  | 'VAGA_LIBERADA'
  | 'LEMBRETE'
  | 'CANCELAMENTO'
  | 'CERTIFICADO'
  | 'COMUNICADO'
  | 'PERSONALIZADO';

export const NOME_FINALIDADE: Record<FinalidadeEmail, string> = {
  INSCRICAO_RECEBIDA: 'Inscrição recebida',
  CONFIRMACAO_INSCRICAO: 'Inscrição confirmada',
  PAGAMENTO_CONFIRMADO: 'Pagamento confirmado',
  VAGA_LIBERADA: 'Vaga liberada (lista de espera)',
  LEMBRETE: 'Lembrete do evento',
  CANCELAMENTO: 'Cancelamento',
  CERTIFICADO: 'Envio de certificado',
  COMUNICADO: 'Comunicado',
  PERSONALIZADO: 'Personalizado',
};

export const AJUDA_FINALIDADE: Partial<Record<FinalidadeEmail, string>> = {
  INSCRICAO_RECEBIDA:
    'Enviado quando a inscrição ainda depende de pagamento, comprovante ou está na lista de espera.',
  CONFIRMACAO_INSCRICAO:
    'Enviado quando a inscrição fica confirmada sem pagamento (gratuita, isenta ou aprovada).',
  PAGAMENTO_CONFIRMADO:
    'Enviado quando a equipe confirma o pagamento e a inscrição fica confirmada.',
  VAGA_LIBERADA:
    'Enviado a quem sai da lista de espera e ainda precisa pagar ou enviar comprovante.',
  LEMBRETE: 'Enviado aos confirmados alguns dias antes do evento.',
  CANCELAMENTO:
    'Enviado quando a inscrição é cancelada ou recusada (inclusive se o evento for cancelado).',
  CERTIFICADO:
    'Enviado com o PDF do certificado em anexo (emissão com envio ou botão Enviar na aba Certificados).',
};

export type StatusEmail = 'PENDENTE' | 'ENVIANDO' | 'ENVIADO' | 'FALHA' | 'CANCELADO';

export const NOME_STATUS_EMAIL: Record<StatusEmail, string> = {
  PENDENTE: 'Na fila',
  ENVIANDO: 'Enviando',
  ENVIADO: 'Enviado',
  FALHA: 'Falhou',
  CANCELADO: 'Cancelado',
};

export interface ModeloEmail {
  id: number;
  unidadeId: number | null;
  unidadeNome: string | null;
  nome: string;
  finalidade: FinalidadeEmail;
  assunto: string;
  corpoHtml: string;
  ativo: boolean;
  padrao: boolean;
  /** Montado no editor visual do mailing (o corpo e um documento completo). */
  visual: boolean;
  atualizadoEm: string;
  /** Migrado para os templates: fica só para consulta. */
  migradoEm: string | null;
  /** Template que substituiu o modelo (null quando o de fábrica ocupou o lugar). */
  templateId: number | null;
}

// ------------------------------ migracao dos modelos antigos ------------------------------

export type AcaoMigracao = 'MIGRAR' | 'SUBSTITUIDO_PELA_FABRICA' | 'JA_MIGRADO';

export interface ItemMigracao {
  modeloId: number;
  nome: string;
  unidadeId: number | null;
  unidadeNome: string | null;
  finalidadeAntiga: FinalidadeEmail;
  /** E-mails do evento que o template cobre. */
  finalidades: FinalidadeEmailEvento[];
  escopo: 'EVENTO_TRANSACIONAL' | 'EVENTO_DIVULGACAO' | null;
  visual: boolean;
  ativo: boolean;
  acao: AcaoMigracao;
  /** Vira o padrão da unidade (ou do sistema). */
  padrao: boolean;
  /** Sai com o mesmo texto, imagens e links com dados de exemplo. */
  identico: boolean;
  diferencas: string[];
  variaveisDesconhecidas: string[];
  templateIds: number[];
  observacao: string | null;
}

export interface RelatorioMigracao {
  simulacao: boolean;
  geradoEm: string;
  total: number;
  aMigrar: number;
  migrados: number;
  substituidosPelaFabrica: number;
  jaMigrados: number;
  comDiferencas: number;
  comVariaveisDesconhecidas: number;
  itens: ItemMigracao[];
}

/** Estado do editor visual de um modelo de evento. */
export interface ModeloVisual {
  conteudoJson: unknown | null;
  html: string;
}

export interface ModeloEmailRequest {
  unidadeId: number | null;
  nome: string;
  finalidade: FinalidadeEmail;
  assunto: string;
  corpoHtml: string;
  ativo: boolean;
}

export interface VariavelEmail {
  nome: string;
  descricao: string;
  exemplo: string;
  /** Grupo do menu (Participante, Evento...), quando vem do registro central de variaveis. */
  grupo?: string;
  tipo?: 'TEXTO' | 'DATA' | 'NUMERO' | 'IMAGEM' | 'URL' | 'LISTA';
  /** HTML gerado pelo sistema (QR code, logotipo): sem formatacao nem valor padrao. */
  bruta?: boolean;
  /** Formatacoes sugeridas, com o resultado no exemplo. */
  formatacoes?: { expressao: string; rotulo: string; exemplo: string }[];
}

export interface PreviaEmail {
  assunto: string;
  html: string;
  dadosDe: string;
}

export interface ConfiguracaoEmailEvento {
  inscricaoRecebida: boolean;
  confirmacao: boolean;
  pagamentoConfirmado: boolean;
  vagaLiberada: boolean;
  cancelamento: boolean;
  lembrete: boolean;
  lembreteDiasAntes: number;
}

/** E-mails dos eventos que usam template (aba "E-mails automáticos"). */
export type FinalidadeEmailEvento =
  | 'INSCRICAO_RECEBIDA'
  | 'PENDENTE_PAGAMENTO'
  | 'CONFIRMACAO_INSCRICAO'
  | 'PAGAMENTO_CONFIRMADO'
  | 'LEMBRETE'
  | 'LISTA_ESPERA'
  | 'VAGA_LIBERADA'
  | 'CANCELAMENTO_INSCRICAO'
  | 'CANCELAMENTO_EVENTO'
  | 'CERTIFICADO_DISPONIVEL'
  | 'COMUNICADO_PARTICIPANTES'
  | 'CONVITE_PALESTRANTE';

/** Nome de cada e-mail do evento (o mesmo do servidor). */
export const ROTULO_FINALIDADE_EVENTO: Record<FinalidadeEmailEvento, string> = {
  INSCRICAO_RECEBIDA: 'Inscrição recebida',
  PENDENTE_PAGAMENTO: 'Pagamento pendente',
  CONFIRMACAO_INSCRICAO: 'Inscrição confirmada',
  PAGAMENTO_CONFIRMADO: 'Pagamento confirmado',
  LEMBRETE: 'Lembrete',
  LISTA_ESPERA: 'Lista de espera',
  VAGA_LIBERADA: 'Vaga liberada',
  CANCELAMENTO_INSCRICAO: 'Inscrição cancelada',
  CANCELAMENTO_EVENTO: 'Evento cancelado',
  CERTIFICADO_DISPONIVEL: 'Certificado disponível',
  COMUNICADO_PARTICIPANTES: 'Comunicado aos participantes',
  CONVITE_PALESTRANTE: 'Convite para palestrante',
};

/** De onde vem o template: do evento, padrão da unidade, padrão do sistema ou modelo antigo. */
export type OrigemTemplateEmail = 'EVENTO' | 'UNIDADE' | 'SISTEMA' | 'LEGADO';

export interface EmailAutomatico {
  finalidade: FinalidadeEmailEvento;
  rotulo: string;
  descricao: string;
  /** O sistema envia sozinho (os outros são bases do envio manual). */
  automatico: boolean;
  ativo: boolean;
  /** null: não há template e o e-mail não sai. */
  origem: OrigemTemplateEmail | null;
  origemRotulo: string;
  templateId: number | null;
  templateNome: string | null;
  assunto: string | null;
  personalizado: boolean;
  atualizadoEm: string | null;
}

export interface EmailsAutomaticosEvento {
  lembreteDiasAntes: number;
  itens: EmailAutomatico[];
}

export interface EmailEventoTemplate {
  id: number;
  eventoId: number;
  unidadeId: number;
  finalidade: FinalidadeEmailEvento;
  rotulo: string;
  nome: string;
  assunto: string | null;
  preHeader: string | null;
  conteudoJson: unknown | null;
  mjml: string | null;
  htmlCompilado: string;
  versao: number;
  atualizadoEm: string;
}

/** Modelo da galeria do "Trocar modelo" de um e-mail do evento. */
export interface ModeloEmailEvento {
  id: number;
  nome: string;
  descricao: string | null;
  thumbnailUrl: string | null;
  /** Modelo de fábrica (do sistema). */
  sistema: boolean;
  /** É o padrão em uso quando o evento não personaliza. */
  padrao: boolean;
  assunto: string | null;
}

export interface EmailEventoTemplateRequest {
  assunto: string | null;
  preHeader: string | null;
  conteudoJson: unknown | null;
  html: string;
}

/** Prévia ou teste: sem html usa o template em uso; sem código, participante de exemplo. */
export interface PreviaEmailEventoRequest {
  codigoInscricao: string | null;
  assunto?: string | null;
  preHeader?: string | null;
  html?: string | null;
  emails?: string[];
}

export interface EmailMensagem {
  id: number;
  inscricaoId: number | null;
  finalidade: FinalidadeEmail;
  destinatario: string;
  nomeDestinatario: string | null;
  assunto: string;
  status: StatusEmail;
  tentativas: number;
  erro: string | null;
  enviadoEm: string | null;
  criadoEm: string;
}
