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
