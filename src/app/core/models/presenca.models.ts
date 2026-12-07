import { PapelEvento, StatusEvento } from './eventos.models';
import { StatusInscricao } from './inscricoes-evento.models';

export type MetodoPresenca = 'QRCODE' | 'MANUAL' | 'LISTA';
export type SituacaoCheckin = 'REGISTRADA' | 'JA_REGISTRADA' | 'NAO_CONFIRMADA' | 'NAO_ENCONTRADA';
export type FiltroPresenca = 'TODOS' | 'PRESENTES' | 'AUSENTES';

export const NOME_METODO_PRESENCA: Record<MetodoPresenca, string> = {
  QRCODE: 'QR code',
  MANUAL: 'Busca',
  LISTA: 'Lista assinada',
};

export interface SessaoCheckin {
  id: number;
  titulo: string;
  inicio: string;
  fim: string;
  local: string | null;
  cargaHoraria: number;
  presentes: number;
}

export interface PainelCheckin {
  eventoId: number;
  titulo: string;
  status: StatusEvento;
  papel: PapelEvento;
  aceitaCheckin: boolean;
  confirmadas: number;
  presentesEvento: number;
  sessoes: SessaoCheckin[];
  sessaoSugerida: number | null;
  frequenciaMinima: number;
}

export interface ParticipantePresenca {
  inscricaoId: number;
  codigo: string;
  nome: string;
  cpfMascarado: string | null;
  categoriaNome: string;
  status: StatusInscricao;
  presencaId: number | null;
  presencaEm: string | null;
  metodo: MetodoPresenca | null;
  registradoPor: string | null;
  frequencia: number;
}

export interface ResultadoCheckin {
  situacao: SituacaoCheckin;
  mensagem: string;
  participante: ParticipantePresenca | null;
}

export interface ResultadoLotePresenca {
  processados: number[];
  falhas: { id: number; codigo: string | null; mensagem: string }[];
}
