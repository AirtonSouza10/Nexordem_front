import { Contagem, StatusDiretoria } from './comissoes.models';

export interface TotaisDashboard {
  comissoes: number;
  diretoriaOk: number;
  faltaIntegrantes: number;
  semContato: number;
  cargosPreenchidos: number;
  cargosVagos: number;
  advogados: number;
  membrosSemCargo: number;
  estudantesEOuvintes: number;
  totalIntegrantes: number;
  pendentes: number;
  pessoasUnicas: number;
}

export interface LinhaComissaoDashboard {
  id: number;
  nome: string;
  statusDiretoria: StatusDiretoria;
  contagem: Contagem;
}

export interface PessoasPorTipo {
  tipo: string;
  tipoNome: string;
  quantidade: number;
}

export interface Dashboard {
  unidadeId: number;
  unidadeNome: string;
  totais: TotaisDashboard;
  comissoes: LinhaComissaoDashboard[];
  pessoasPorTipo: PessoasPorTipo[];
}
