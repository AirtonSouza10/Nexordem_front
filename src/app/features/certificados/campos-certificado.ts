import {
  CampoPosicionado,
  OrientacaoCertificado,
  TipoCampo,
} from '../../core/models/certificados.models';

/** Largura da pagina A4 em pontos, para converter o tamanho da fonte (pt) em pixels na tela. */
export function larguraEmPontos(orientacao: OrientacaoCertificado): number {
  return orientacao === 'PAISAGEM' ? 842 : 595;
}

/** Proporcao largura/altura da pagina A4. */
export function proporcao(orientacao: OrientacaoCertificado): number {
  return orientacao === 'PAISAGEM' ? 297 / 210 : 210 / 297;
}

/** Pixels em % do total, com duas casas e dentro de [min, max]. */
export function emPercentual(px: number, total: number, min = 0, max = 100): number {
  if (!total) return min;
  const p = Math.round((px / total) * 10000) / 100;
  return Math.min(max, Math.max(min, p));
}

/** Altura do campo em % da altura da pagina (o QR code e quadrado: lado = largura em % da largura). */
export function alturaEmPercentual(c: CampoPosicionado, orientacao: OrientacaoCertificado): number {
  return c.tipo === 'QRCODE' ? c.largura * proporcao(orientacao) : c.altura;
}

/** Troca as variaveis pelo valor de exemplo, para o texto que aparece no editor. */
export function comExemplos(conteudo: string | null, exemplos: Record<string, string>): string {
  if (!conteudo) return '';
  return conteudo
    .replace(/\{\{\s*[#^/][^}]*\}\}/g, '')
    .replace(/\{\{\{?\s*([\w.]+)\s*\}?\}\}/g, (_, nome: string) => exemplos[nome] ?? `[${nome}]`);
}

export function novoCampo(tipo: TipoCampo, conteudo: string | null = null): CampoPosicionado {
  const base: CampoPosicionado = {
    tipo,
    conteudo,
    x: 20,
    y: 40,
    largura: 60,
    altura: 0,
    fonte: 'SERIF',
    tamanho: 16,
    cor: '#222222',
    alinhamento: 'CENTRO',
    negrito: false,
    italico: false,
  };
  if (tipo === 'QRCODE') return { ...base, conteudo: null, x: 84, y: 74, largura: 11 };
  if (tipo === 'ASSINATURAS')
    return { ...base, conteudo: null, x: 15, y: 70, largura: 55, altura: 22, tamanho: 11 };
  return base;
}

/** Campos de partida de um modelo novo com fundo. */
export function camposPadrao(orientacao: OrientacaoCertificado): CampoPosicionado[] {
  const paisagem = orientacao === 'PAISAGEM';
  return [
    { ...novoCampo('TEXTO', 'Certificamos que'), y: paisagem ? 30 : 28, tamanho: 16 },
    {
      ...novoCampo('TEXTO', '{{participante.nome}}'),
      x: 10,
      y: paisagem ? 36 : 32,
      largura: 80,
      tamanho: 28,
      negrito: true,
    },
    {
      ...novoCampo('TEXTO', '{{certificado.texto}}'),
      x: 12,
      y: paisagem ? 47 : 40,
      largura: 76,
      tamanho: 15,
    },
    {
      ...novoCampo('TEXTO', '{{unidade.cidade}}, {{certificado.dataEmissao}}.'),
      y: paisagem ? 62 : 56,
      tamanho: 13,
    },
    { ...novoCampo('ASSINATURAS'), y: paisagem ? 70 : 66 },
    {
      ...novoCampo('QRCODE'),
      x: paisagem ? 84 : 78,
      y: paisagem ? 72 : 78,
      largura: paisagem ? 11 : 15,
    },
    {
      ...novoCampo('TEXTO', 'Código {{certificado.codigo}}'),
      x: paisagem ? 76 : 66,
      y: paisagem ? 93 : 94,
      largura: paisagem ? 22 : 30,
      tamanho: 9,
      fonte: 'SANS',
      alinhamento: 'CENTRO',
    },
  ];
}

export const NOME_TIPO_CAMPO: Record<TipoCampo, string> = {
  TEXTO: 'Texto',
  QRCODE: 'QR code',
  ASSINATURAS: 'Assinaturas',
};
