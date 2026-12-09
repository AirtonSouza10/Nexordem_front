// Componentes de interface padrao do Nexordem (ver docs/design-system.md).
export { DataTable } from './data-table';
export { EmptyState } from './empty-state';
export { FileUpload, formatarTamanho, validarArquivo } from './file-upload';
export { FiltroChips, type OpcaoFiltro } from './filtro-chips';
export { FormSection } from './form-section';
export { GraficoBarras, type ItemGraficoBarras } from './grafico-barras';
export { GraficoColunas, type ItemGraficoColunas } from './grafico-colunas';
export { PageHeader } from './page-header';
export { Skeleton } from './skeleton';
export { StatCard, type TomStat } from './stat-card';
export { StatusBadge, TOM_DO_STATUS, rotuloStatus, type TomStatus } from './status-badge';
export {
  ConfirmacaoDialog as ConfirmDialog,
  confirmar,
  type DadosConfirmacao,
} from '../confirmacao-dialog';
