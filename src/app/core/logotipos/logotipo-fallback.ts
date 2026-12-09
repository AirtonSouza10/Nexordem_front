import { LogotipoEfetivo, LogotiposEfetivos, VarianteLogotipo } from '../models/logotipos.models';
import { urlArquivo } from '../../shared/arquivos';

/**
 * Logotipos fixos do Nexordem: ultimo nivel do fallback
 * (logotipo da unidade -> unidade superior -> geral do cliente -> Nexordem).
 * O backend resolve os tres primeiros niveis (LogotipoService); aqui so completamos com o Nexordem.
 */
export const LOGO_NEXORDEM: Record<Exclude<VarianteLogotipo, 'PARCEIRO'>, string> = {
  PRINCIPAL: 'assets/brand/nexordem-horizontal-colorido.svg',
  FUNDO_ESCURO: 'assets/brand/nexordem-horizontal-branco.svg',
  SIMBOLO: 'assets/brand/nexordem-simbolo-colorido.svg',
  MONOCROMATICO: 'assets/brand/nexordem-horizontal-mono-preto.svg',
};

export const SIMBOLO_NEXORDEM_BRANCO = 'assets/brand/nexordem-simbolo-branco.svg';

/** URL da imagem a exibir para um logotipo efetivo (com o Nexordem como ultimo recurso). */
export function srcLogotipo(
  efetivo: LogotipoEfetivo | null | undefined,
  variante: Exclude<VarianteLogotipo, 'PARCEIRO'>,
): string {
  return (efetivo?.url && urlArquivo(efetivo.url)) || LOGO_NEXORDEM[variante];
}

export function ehDoCliente(efetivo: LogotipoEfetivo | null | undefined): boolean {
  return !!efetivo && efetivo.origem !== 'NEXORDEM' && !!efetivo.url;
}

export interface LogoParaFundoEscuro {
  src: string;
  /** true = logo de fundo claro exibido dentro de um "chip" claro. */
  emChip: boolean;
  doCliente: boolean;
}

/**
 * Logo para fundo escuro (sidebar navy, cabecalhos escuros): versao para fundo escuro do cliente; se nao
 * houver, a principal do cliente dentro de um chip claro; sem logo do cliente, o Nexordem branco.
 */
export function logoParaFundoEscuro(e: LogotiposEfetivos | null | undefined): LogoParaFundoEscuro {
  if (ehDoCliente(e?.fundoEscuro)) {
    return { src: srcLogotipo(e!.fundoEscuro, 'FUNDO_ESCURO'), emChip: false, doCliente: true };
  }
  if (ehDoCliente(e?.principal)) {
    return { src: srcLogotipo(e!.principal, 'PRINCIPAL'), emChip: true, doCliente: true };
  }
  return { src: LOGO_NEXORDEM.FUNDO_ESCURO, emChip: false, doCliente: false };
}

/** Simbolo para fundo escuro (sidebar recolhida). */
export function simboloParaFundoEscuro(
  e: LogotiposEfetivos | null | undefined,
): LogoParaFundoEscuro {
  if (ehDoCliente(e?.simbolo)) {
    return { src: srcLogotipo(e!.simbolo, 'SIMBOLO'), emChip: true, doCliente: true };
  }
  return { src: SIMBOLO_NEXORDEM_BRANCO, emChip: false, doCliente: false };
}
