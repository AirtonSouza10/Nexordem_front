/** Numeros do evento devolvidos por GET /eventos/{id}/relatorios. */
export interface RelatorioEvento {
  indicadores: IndicadoresEvento;
  financeiro: FinanceiroEvento;
  porStatus: Record<string, number>;
  porCategoria: RelatorioPorCategoria[];
  descontos: DescontoConcedido[];
  presencaPorSessao: PresencaSessao[];
  certificados: CertificadosPorTipo[];
  inscricoesPorDia: InscricoesNoDia[];
  geradoEm: string;
}

export interface IndicadoresEvento {
  inscritos: number;
  confirmados: number;
  pendentesPagamento: number;
  pendentesAprovacao: number;
  listaEspera: number;
  cancelados: number;
  capacidade: number | null;
  vagasRestantes: number | null;
  presentes: number;
  frequenciaMinima: number;
  elegiveisCertificado: number;
  certificadosValidos: number;
  certificadosRevogados: number;
  emailsEnviados: number;
  emailsComFalha: number;
}

export interface FinanceiroEvento {
  gratuito: boolean;
  previsto: number;
  confirmado: number;
  aReceber: number;
  descontos: number;
  isentos: number;
}

export interface RelatorioPorCategoria {
  categoria: string;
  inscritos: number;
  confirmados: number;
  previsto: number;
  confirmado: number;
  descontos: number;
}

export interface DescontoConcedido {
  regra: string;
  tipo: string;
  usos: number;
  total: number;
}

export interface PresencaSessao {
  sessaoId: number | null;
  titulo: string;
  inicio: string | null;
  presentes: number;
  confirmados: number;
  percentual: number;
}

export interface CertificadosPorTipo {
  tipo: string;
  validos: number;
  revogados: number;
  enviadosPorEmail: number;
}

export interface InscricoesNoDia {
  dia: string;
  quantidade: number;
}

/** Percentual de 0 a 100 (0 quando o total e zero). */
export function percentual(parte: number, total: number | null | undefined): number {
  if (!total) return 0;
  return Math.min(100, Math.round((parte / total) * 100));
}

/** Ocupacao das vagas: null quando o evento nao tem limite. */
export function ocupacao(i: IndicadoresEvento): number | null {
  return i.capacidade ? percentual(i.inscritos, i.capacidade) : null;
}

/** Quanto do previsto ja entrou. */
export function recebido(f: FinanceiroEvento): number {
  return percentual(f.confirmado, f.previsto);
}
