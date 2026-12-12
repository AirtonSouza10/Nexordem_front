export type GrupoDestinatario =
  | 'CONFIRMADOS'
  | 'PENDENTES_PAGAMENTO'
  | 'PENDENTES_APROVACAO'
  | 'LISTA_ESPERA'
  | 'PRESENTES'
  | 'AUSENTES'
  | 'ELEGIVEIS_CERTIFICADO'
  | 'COM_CERTIFICADO'
  | 'EQUIPE'
  | 'PALESTRANTES';

export const GRUPOS: { grupo: GrupoDestinatario; rotulo: string; ajuda: string }[] = [
  {
    grupo: 'CONFIRMADOS',
    rotulo: 'Inscritos confirmados',
    ajuda: 'Todas as inscrições confirmadas.',
  },
  { grupo: 'PRESENTES', rotulo: 'Presentes', ajuda: 'Confirmados com pelo menos uma presença.' },
  { grupo: 'AUSENTES', rotulo: 'Ausentes', ajuda: 'Confirmados sem nenhuma presença.' },
  {
    grupo: 'ELEGIVEIS_CERTIFICADO',
    rotulo: 'Elegíveis ao certificado',
    ajuda: 'Confirmados com a frequência mínima.',
  },
  {
    grupo: 'COM_CERTIFICADO',
    rotulo: 'Com certificado emitido',
    ajuda: 'Participantes e equipe com certificado válido.',
  },
  {
    grupo: 'PENDENTES_PAGAMENTO',
    rotulo: 'Aguardando pagamento',
    ajuda: 'Inscrições com pagamento pendente.',
  },
  {
    grupo: 'PENDENTES_APROVACAO',
    rotulo: 'Aguardando comprovante',
    ajuda: 'Comprovante de categoria a conferir.',
  },
  { grupo: 'LISTA_ESPERA', rotulo: 'Lista de espera', ajuda: 'Quem aguarda vaga.' },
  {
    grupo: 'EQUIPE',
    rotulo: 'Equipe',
    ajuda: 'Organização, palestrantes, mediadores e apoio (sem o check-in).',
  },
  { grupo: 'PALESTRANTES', rotulo: 'Palestrantes', ajuda: 'Só quem está como palestrante.' },
];

export interface FiltroDestinatarios {
  grupos: GrupoDestinatario[];
  categoriaIds: number[];
  inscricaoIds: number[];
  equipeIds: number[];
}

export interface DestinatarioCampanha {
  inscricaoId: number | null;
  equipeId: number | null;
  pessoaId: number;
  nome: string;
  email: string | null;
  origem: string;
  /** Nulo: recebe. Senao, por que fica de fora. */
  motivo: string | null;
}

export interface DestinatariosCampanha {
  destinatarios: DestinatarioCampanha[];
  recebem: number;
  ignorados: number;
}

export interface AnexoCampanha {
  id: string;
  nome: string;
  contentType: string;
  tamanho: number;
}

export interface CampanhaRequest {
  filtro: FiltroDestinatarios;
  modeloId: number | null;
  assunto: string;
  corpoHtml: string;
  anexarCertificado: boolean;
  anexos: string[];
  agendadoPara: string | null;
  indice?: number | null;
  /** Feita no editor visual: corpoHtml é o documento completo. */
  visual?: boolean;
  editorJson?: unknown | null;
  preHeader?: string | null;
  /** Template da galeria usado como ponto de partida. */
  templateId?: number | null;
}

/** Template da galeria para começar a campanha no editor visual. */
export interface ModeloCampanha {
  id: number;
  nome: string;
  descricao: string | null;
  thumbnailUrl: string | null;
  sistema: boolean;
  padrao: boolean;
  assunto: string | null;
}

export interface ConteudoModeloCampanha {
  id: number;
  nome: string;
  assunto: string | null;
  preHeader: string | null;
  conteudoJson: unknown | null;
  mjml: string | null;
  html: string;
}

export type StatusEnvioEmail =
  'AGENDADO' | 'ENVIANDO' | 'CONCLUIDO' | 'CONCLUIDO_COM_FALHAS' | 'CANCELADO';

export const NOME_STATUS_ENVIO: Record<StatusEnvioEmail, string> = {
  AGENDADO: 'Agendada',
  ENVIANDO: 'Enviando',
  CONCLUIDO: 'Concluída',
  CONCLUIDO_COM_FALHAS: 'Concluída com falhas',
  CANCELADO: 'Cancelada',
};

export interface EnvioEmail {
  id: number;
  assunto: string;
  corpoHtml: string;
  filtro: FiltroDestinatarios;
  status: StatusEnvioEmail;
  agendadoPara: string | null;
  anexarCertificado: boolean;
  anexos: AnexoCampanha[];
  totalDestinatarios: number;
  pendentes: number;
  enviados: number;
  falhas: number;
  cancelados: number;
  ignorados: { nome: string; motivo: string }[];
  criadoPor: string | null;
  criadoEm: string;
  iniciadoEm: string | null;
  concluidoEm: string | null;
  visual?: boolean;
  preHeader?: string | null;
}

/** Percentual ja processado (enviados + falhas + cancelados) do total. */
export function progresso(e: Pick<EnvioEmail, 'totalDestinatarios' | 'pendentes'>): number {
  if (!e.totalDestinatarios) return 0;
  return Math.round(((e.totalDestinatarios - e.pendentes) / e.totalDestinatarios) * 100);
}

/** Resumo dos grupos escolhidos, para a lista de campanhas. */
export function descreverFiltro(f: FiltroDestinatarios): string {
  const nomes = (f.grupos ?? []).map((g) => GRUPOS.find((x) => x.grupo === g)?.rotulo ?? g);
  const manuais = (f.inscricaoIds?.length ?? 0) + (f.equipeIds?.length ?? 0);
  if (manuais) nomes.push(`${manuais} escolhido(s) na lista`);
  return nomes.join(', ') || 'Ninguém';
}

/** Valor de um input datetime-local ("2026-12-08T10:00") a partir de uma data. */
export function paraDataHoraLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
