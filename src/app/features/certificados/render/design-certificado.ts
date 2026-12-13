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
  /**
   * Fontes enviadas pela unidade usadas no design. Preenchido pelo backend ao resolver (o editor guarda so o nome
   * da familia no texto); cada arquivo e uma referencia "fonte:<id>".
   */
  fontes?: FonteCertificado[];
}

export interface PaginaCertificado {
  id: string;
  /** Nome mostrado nas abas do editor (Frente, Verso). */
  nome?: string;
  fundo: FundoPagina;
  elementos: ElementoCertificado[];
}

export type FundoPagina =
  | { tipo: 'cor'; cor: string }
  | { tipo: 'degrade'; de: string; para: string; angulo: number }
  | { tipo: 'imagem'; arquivo: string; ajuste: 'cobrir' | 'conter'; opacidade?: number }
  /** PDF enviado: no PDF final entra como vetor (PDFBox); no editor aparece a imagem `previa`. */
  | { tipo: 'pdf'; arquivo: string; previa?: string };

/** "Exibir so se...": avaliada no backend com os dados do certificado. */
export interface RegraElemento {
  variavel: string;
  operador: 'preenchido' | 'vazio' | 'igual' | 'diferente' | 'contem';
  valor?: string;
}

interface ElementoBase {
  id: string;
  /** Nome na lista de camadas. */
  nome?: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
  rotacao?: number;
  opacidade?: number;
  oculto?: boolean;
  /** So no editor: nao move nem redimensiona. */
  travado?: boolean;
  /** Modo conteudo: quem configura o evento pode trocar o texto deste elemento. */
  editavel?: boolean;
  /** So aparece se a variavel tiver valor (forma curta de `regra` com "preenchido"). */
  condicao?: string;
  regra?: RegraElemento;
}

export interface EstiloTexto {
  fonte: string;
  tamanho: number;
  peso?: number;
  italico?: boolean;
  cor?: string;
  alinhamento?: 'esquerda' | 'centro' | 'direita' | 'justificado';
  entrelinha?: number;
  /** Espaco entre letras, em em. */
  espacamento?: number;
  /** Espaco extra entre palavras, em em (fontes manuscritas tem espaco estreito). */
  espacoPalavras?: number;
  maiusculas?: boolean;
}

export interface PropsTexto extends EstiloTexto {
  /**
   * Texto com variaveis ({{participante.nome}}) e marcacao simples: <b>, <i>, <u> e quebras de linha. Qualquer
   * outra marcacao e descartada no desenho e no backend.
   */
  texto: string;
  vertical?: 'topo' | 'meio' | 'base';
  /** reduzir: diminui a fonte ate caber na caixa (nomes longos), sem passar de `tamanhoMinimo`. */
  ajuste?: 'nenhum' | 'reduzir';
  tamanhoMinimo?: number;
  /** Recuo da primeira linha do paragrafo, em mm (texto de ata, como o termo de posse). */
  recuoPrimeiraLinha?: number;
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

/** Assinatura configurada no evento (1 = primeira). O backend preenche nome, cargo e imagem. */
export interface PropsAssinatura extends EstiloTexto {
  indice: number;
  mostrarImagem?: boolean;
  mostrarCargo?: boolean;
  corLinha?: string;
  nome?: string;
  cargo?: string;
  imagem?: string;
}

export interface ItemAssinatura {
  nome: string;
  cargo?: string;
  imagem?: string;
}

/** Todas as assinaturas do evento lado a lado. O backend preenche `itens`. */
export interface PropsAssinaturas extends EstiloTexto {
  mostrarImagem?: boolean;
  mostrarCargo?: boolean;
  corLinha?: string;
  itens?: ItemAssinatura[];
}

/** Logotipo cadastrado: unidade.logo, unidade.simbolo, sistema.logo, parceiro:ID ou evento.parceiros (todos). */
export interface PropsLogotipo {
  chave: string;
  ajuste?: 'conter' | 'cobrir';
  /** Preenchido pelo backend em evento.parceiros: uma referencia por parceiro. */
  itens?: string[];
}

/** Moldura decorativa pronta (SVG do sistema), na cor escolhida. */
export interface PropsMoldura {
  chave: string;
  cor: string;
}

/** Programacao do evento (atividades, datas e carga), em geral no verso. O backend preenche `linhas`. */
export interface PropsProgramacao extends EstiloTexto {
  corCabecalho?: string;
  corTextoCabecalho?: string;
  corLinhas?: string;
  linhas?: string[][];
}

export type ElementoCertificado =
  | (ElementoBase & { tipo: 'texto'; props: PropsTexto })
  | (ElementoBase & { tipo: 'imagem'; props: PropsImagem })
  | (ElementoBase & { tipo: 'forma'; props: PropsForma })
  | (ElementoBase & { tipo: 'qrcode'; props: PropsQrCode })
  | (ElementoBase & { tipo: 'assinatura'; props: PropsAssinatura })
  | (ElementoBase & { tipo: 'assinaturas'; props: PropsAssinaturas })
  | (ElementoBase & { tipo: 'logotipo'; props: PropsLogotipo })
  | (ElementoBase & { tipo: 'moldura'; props: PropsMoldura })
  | (ElementoBase & { tipo: 'programacao'; props: PropsProgramacao });

export type TipoElemento = ElementoCertificado['tipo'];

/**
 * Fontes embutidas (servidas pelo backend em /publico/certificados/fontes). Licenca SIL OFL. Arquivos estaticos por
 * peso: o Chromium embute TrueType no PDF. Peso sem arquivo usa o mais proximo (igual no editor e no PDF).
 */
export interface FonteCertificado {
  familia: string;
  generica: 'serif' | 'sans-serif' | 'cursive';
  /** arquivo: nome na pasta das fontes embutidas; ou referencia "fonte:<id>" (fonte enviada pela unidade). */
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
