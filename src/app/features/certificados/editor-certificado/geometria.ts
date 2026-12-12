/**
 * Contas do editor de certificados (em mm): caixas, encaixe nas guias, alinhar e distribuir. Sem Angular.
 */
import { ElementoCertificado } from '../render/design-certificado';

export interface Caixa {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export interface Guia {
  /** v: linha vertical (x fixo); h: linha horizontal (y fixo). */
  eixo: 'v' | 'h';
  pos: number;
}

/** Margem de seguranca da grafica (mm): nada importante deve ficar fora dela. */
export const MARGEM_SEGURANCA = 10;

export function caixaDe(e: Caixa): Caixa {
  return { x: e.x, y: e.y, largura: e.largura, altura: e.altura };
}

/** Caixa que envolve todas (para mover e alinhar varios juntos). */
export function envolvente(caixas: Caixa[]): Caixa {
  const x0 = Math.min(...caixas.map((c) => c.x));
  const y0 = Math.min(...caixas.map((c) => c.y));
  const x1 = Math.max(...caixas.map((c) => c.x + c.largura));
  const y1 = Math.max(...caixas.map((c) => c.y + c.altura));
  return { x: x0, y: y0, largura: x1 - x0, altura: y1 - y0 };
}

export function arredondar(v: number, casas = 1): number {
  const f = 10 ** casas;
  return Math.round(v * f) / f;
}

/** Linhas de referencia: bordas, centro e margem da pagina, e bordas/centros dos outros elementos. */
export function linhasDeReferencia(
  pagina: { largura: number; altura: number },
  outros: Caixa[],
): { v: number[]; h: number[] } {
  const v = [
    0,
    pagina.largura / 2,
    pagina.largura,
    MARGEM_SEGURANCA,
    pagina.largura - MARGEM_SEGURANCA,
  ];
  const h = [
    0,
    pagina.altura / 2,
    pagina.altura,
    MARGEM_SEGURANCA,
    pagina.altura - MARGEM_SEGURANCA,
  ];
  for (const c of outros) {
    v.push(c.x, c.x + c.largura / 2, c.x + c.largura);
    h.push(c.y, c.y + c.altura / 2, c.y + c.altura);
  }
  return { v, h };
}

/**
 * Encaixa a caixa que esta sendo movida na linha mais proxima (borda esquerda, centro ou direita; topo, meio ou
 * base), se estiver a menos de `limite` mm. Devolve a caixa ajustada e as guias para desenhar.
 */
export function encaixar(
  c: Caixa,
  linhas: { v: number[]; h: number[] },
  limite: number,
): { caixa: Caixa; guias: Guia[] } {
  const guias: Guia[] = [];
  const melhor = (pontos: number[], refs: number[]) => {
    let r: { delta: number; pos: number } | null = null;
    for (const p of pontos) {
      for (const ref of refs) {
        const d = ref - p;
        if (Math.abs(d) <= limite && (!r || Math.abs(d) < Math.abs(r.delta))) {
          r = { delta: d, pos: ref };
        }
      }
    }
    return r;
  };
  const bx = melhor([c.x, c.x + c.largura / 2, c.x + c.largura], linhas.v);
  const by = melhor([c.y, c.y + c.altura / 2, c.y + c.altura], linhas.h);
  const caixa = { ...c };
  if (bx) {
    caixa.x += bx.delta;
    guias.push({ eixo: 'v', pos: bx.pos });
  }
  if (by) {
    caixa.y += by.delta;
    guias.push({ eixo: 'h', pos: by.pos });
  }
  return { caixa, guias };
}

export type Alinhamento = 'esquerda' | 'centro-h' | 'direita' | 'topo' | 'meio-v' | 'base';

/**
 * Alinha os elementos entre si (2 ou mais) ou, com um so, na pagina. Devolve as novas posicoes por id.
 */
export function alinhar(
  els: Caixa[],
  como: Alinhamento,
  pagina: { largura: number; altura: number },
): { x: number; y: number }[] {
  const ref =
    els.length > 1
      ? envolvente(els)
      : { x: 0, y: 0, largura: pagina.largura, altura: pagina.altura };
  return els.map((e) => {
    switch (como) {
      case 'esquerda':
        return { x: ref.x, y: e.y };
      case 'centro-h':
        return { x: ref.x + (ref.largura - e.largura) / 2, y: e.y };
      case 'direita':
        return { x: ref.x + ref.largura - e.largura, y: e.y };
      case 'topo':
        return { x: e.x, y: ref.y };
      case 'meio-v':
        return { x: e.x, y: ref.y + (ref.altura - e.altura) / 2 };
      case 'base':
        return { x: e.x, y: ref.y + ref.altura - e.altura };
    }
  });
}

/** Distribui (3 ou mais) com o mesmo espaco entre eles. Devolve as posicoes na ordem recebida. */
export function distribuir(els: Caixa[], eixo: 'h' | 'v'): { x: number; y: number }[] {
  if (els.length < 3) {
    return els.map((e) => ({ x: e.x, y: e.y }));
  }
  const idx = els
    .map((e, i) => i)
    .sort((a, b) => (eixo === 'h' ? els[a].x - els[b].x : els[a].y - els[b].y));
  const tam = (e: Caixa) => (eixo === 'h' ? e.largura : e.altura);
  const ini = (e: Caixa) => (eixo === 'h' ? e.x : e.y);
  const primeiro = els[idx[0]];
  const ultimo = els[idx[idx.length - 1]];
  const total = ini(ultimo) + tam(ultimo) - ini(primeiro);
  const ocupado = idx.reduce((s, i) => s + tam(els[i]), 0);
  const espaco = (total - ocupado) / (idx.length - 1);
  const r = els.map((e) => ({ x: e.x, y: e.y }));
  let cursor = ini(primeiro);
  for (const i of idx) {
    if (eixo === 'h') r[i].x = cursor;
    else r[i].y = cursor;
    cursor += tam(els[i]) + espaco;
  }
  return r;
}

/** Elemento fora da pagina ou da margem de seguranca? */
export function foraDaMargem(
  e: Caixa,
  pagina: { largura: number; altura: number },
): 'pagina' | 'margem' | null {
  if (
    e.x < -0.01 ||
    e.y < -0.01 ||
    e.x + e.largura > pagina.largura + 0.01 ||
    e.y + e.altura > pagina.altura + 0.01
  ) {
    return 'pagina';
  }
  const m = MARGEM_SEGURANCA;
  if (
    e.x < m ||
    e.y < m ||
    e.x + e.largura > pagina.largura - m ||
    e.y + e.altura > pagina.altura - m
  ) {
    return 'margem';
  }
  return null;
}

/** Elementos que cobrem a pagina inteira de proposito (moldura, fundo decorativo) nao contam na margem. */
export function cobrePagina(
  e: ElementoCertificado,
  pagina: { largura: number; altura: number },
): boolean {
  return e.tipo === 'moldura' || (e.largura >= pagina.largura - 1 && e.altura >= pagina.altura - 1);
}

/** Contraste WCAG entre duas cores hex (1 a 21). */
export function contraste(a: string, b: string): number {
  const lum = (hex: string) => {
    const h = hex.replace('#', '');
    const full =
      h.length === 3 || h.length === 4
        ? [...h.slice(0, 3)].map((c) => c + c).join('')
        : h.slice(0, 6);
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(full.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
