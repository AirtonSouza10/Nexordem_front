/**
 * Design do certificado do editor visual (JSON salvo no banco, versao 1).
 * Medidas em milimetros, a partir do canto superior esquerdo da pagina. Tamanho de fonte em pt.
 * O mesmo JSON e desenhado pela funcao de render no editor, na previa e no PDF (Chromium no backend).
 */
export const VERSAO_DESIGN = 1;

export type Orientacao = 'PAISAGEM' | 'RETRATO';

export interface DesignCertificado {
  versao: number;
  pagina: { largura: number; altura: number; orientacao: Orientacao };
  paginas: PaginaCertificado[];
}

export interface PaginaCertificado {
  id: string;
  fundo: FundoPagina;
  elementos: ElementoCertificado[];
}

export type FundoPagina =
  | { tipo: 'cor'; cor: string }
  | { tipo: 'degrade'; de: string; para: string; angulo: number }
  | { tipo: 'imagem'; arquivo: string; ajuste: 'cobrir' | 'conter'; opacidade?: number }
  /** PDF enviado: no PDF final entra como vetor (PDFBox); no editor aparece a imagem `previa`. */
  | { tipo: 'pdf'; arquivo: string; previa?: string };

interface ElementoBase {
  id: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
  rotacao?: number;
  opacidade?: number;
  oculto?: boolean;
  /** So aparece se a variavel tiver valor (resolvido no backend antes de desenhar). */
  condicao?: string;
}

export interface PropsTexto {
  /** Texto com variaveis ({{participante.nome}}); quebras de linha com \n. */
  texto: string;
  fonte: string;
  tamanho: number;
  peso?: number;
  italico?: boolean;
  cor?: string;
  alinhamento?: 'esquerda' | 'centro' | 'direita' | 'justificado';
  vertical?: 'topo' | 'meio' | 'base';
  entrelinha?: number;
  /** Espaco entre letras, em em. */
  espacamento?: number;
  /** Espaco extra entre palavras, em em (fontes manuscritas tem espaco estreito). */
  espacoPalavras?: number;
  maiusculas?: boolean;
  /** reduzir: diminui a fonte ate caber na caixa (nomes longos), sem passar de `tamanhoMinimo`. */
  ajuste?: 'nenhum' | 'reduzir';
  tamanhoMinimo?: number;
  /** false: uma linha so (o nome nunca quebra). */
  quebrar?: boolean;
}

export interface PropsImagem {
  arquivo: string;
  ajuste?: 'conter' | 'cobrir';
  raio?: number;
}

export interface PropsForma {
  forma: 'retangulo' | 'elipse' | 'linha';
  preenchimento?: string;
  borda?: string;
  espessura?: number;
  raio?: number;
}

export interface PropsQrCode {
  /** Conteudo com variaveis; o backend troca por `imagem` (SVG em data URI). */
  conteudo: string;
  imagem?: string;
  cor?: string;
}

export type ElementoCertificado =
  | (ElementoBase & { tipo: 'texto'; props: PropsTexto })
  | (ElementoBase & { tipo: 'imagem'; props: PropsImagem })
  | (ElementoBase & { tipo: 'forma'; props: PropsForma })
  | (ElementoBase & { tipo: 'qrcode'; props: PropsQrCode });

/**
 * Fontes embutidas (servidas pelo backend em /publico/certificados/fontes). Licenca SIL OFL. Arquivos estaticos por
 * peso: o Chromium embute TrueType no PDF. Peso sem arquivo usa o mais proximo (igual no editor e no PDF).
 */
export interface FonteCertificado {
  familia: string;
  generica: 'serif' | 'sans-serif' | 'cursive';
  arquivos: { arquivo: string; peso: string; estilo: 'normal' | 'italic' }[];
}

export const FONTES_CERTIFICADO: FonteCertificado[] = [
  {
    familia: 'Playfair Display',
    generica: 'serif',
    arquivos: [
      { arquivo: 'PlayfairDisplay-400-normal.woff2', peso: '400', estilo: 'normal' },
      { arquivo: 'PlayfairDisplay-700-normal.woff2', peso: '700', estilo: 'normal' },
      { arquivo: 'PlayfairDisplay-400-italic.woff2', peso: '400', estilo: 'italic' },
      { arquivo: 'PlayfairDisplay-700-italic.woff2', peso: '700', estilo: 'italic' },
    ],
  },
  {
    familia: 'EB Garamond',
    generica: 'serif',
    arquivos: [
      { arquivo: 'EBGaramond-400-normal.woff2', peso: '400', estilo: 'normal' },
      { arquivo: 'EBGaramond-600-normal.woff2', peso: '600', estilo: 'normal' },
      { arquivo: 'EBGaramond-400-italic.woff2', peso: '400', estilo: 'italic' },
    ],
  },
  {
    familia: 'Great Vibes',
    generica: 'cursive',
    arquivos: [{ arquivo: 'GreatVibes-400-normal.woff2', peso: '400', estilo: 'normal' }],
  },
  {
    familia: 'Montserrat',
    generica: 'sans-serif',
    arquivos: [
      { arquivo: 'Montserrat-400-normal.woff2', peso: '400', estilo: 'normal' },
      { arquivo: 'Montserrat-500-normal.woff2', peso: '500', estilo: 'normal' },
      { arquivo: 'Montserrat-600-normal.woff2', peso: '600', estilo: 'normal' },
      { arquivo: 'Montserrat-700-normal.woff2', peso: '700', estilo: 'normal' },
      { arquivo: 'Montserrat-400-italic.woff2', peso: '400', estilo: 'italic' },
    ],
  },
  {
    familia: 'Inter',
    generica: 'sans-serif',
    arquivos: [
      { arquivo: 'Inter-400-normal.woff2', peso: '400', estilo: 'normal' },
      { arquivo: 'Inter-600-normal.woff2', peso: '600', estilo: 'normal' },
      { arquivo: 'Inter-700-normal.woff2', peso: '700', estilo: 'normal' },
      { arquivo: 'Inter-400-italic.woff2', peso: '400', estilo: 'italic' },
    ],
  },
];
