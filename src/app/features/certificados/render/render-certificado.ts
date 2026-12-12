/**
 * Funcao unica de desenho do certificado: monta o DOM de cada pagina a partir do design (JSON v1).
 * E usada no editor e na previa (Angular) e no PDF (o mesmo arquivo, empacotado com esbuild, roda no Chromium do
 * backend: scripts/gerar-render-certificado.mjs). Sem dependencia de Angular.
 *
 * Seguranca: nada vira HTML. Textos entram por textContent, cores e medidas por propriedades de estilo, imagens so
 * pelo `recurso` informado (o backend so serve arquivos do proprio sistema).
 */
import {
  DesignCertificado,
  ElementoCertificado,
  FONTES_CERTIFICADO,
  FundoPagina,
  PaginaCertificado,
  PropsTexto,
} from './design-certificado';

export interface OpcoesRender {
  /** URL da pasta das fontes (sem a barra final). */
  urlFontes: string;
  /** Converte a referencia de um arquivo do design (ex.: "arquivo:uuid") em URL que o navegador consegue abrir. */
  recurso: (ref: string) => string;
  /** pdf: o fundo em PDF fica transparente (o backend coloca o PDF original por baixo, como vetor). */
  modo: 'editor' | 'previa' | 'pdf';
  documento?: Document;
}

const COR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** So cores em hexadecimal entram no estilo (o backend tambem recusa o resto). */
export function cor(v: string | undefined | null, padrao: string): string {
  return v && COR.test(v) ? v : padrao;
}

const ESTILO_FONTES = 'nx-cert-fontes';
const ESTILO_BASE = 'nx-cert-base';

export const CSS_BASE = `
.nx-cert-pagina{position:relative;overflow:hidden;box-sizing:border-box;break-after:page;page-break-after:always;
  -webkit-print-color-adjust:exact;print-color-adjust:exact;background:transparent}
.nx-cert-pagina:last-child{break-after:auto;page-break-after:auto}
.nx-cert-fundo{position:absolute;inset:0}
.nx-cert-el{position:absolute;box-sizing:border-box;transform-origin:50% 50%}
.nx-cert-texto{display:flex;flex-direction:column;overflow:hidden}
.nx-cert-texto>div{overflow-wrap:break-word;font-kerning:normal;font-variant-ligatures:common-ligatures}
.nx-cert-el img{display:block;width:100%;height:100%}
`;

/** "Playfair Display", serif (fonte fora do catalogo cai na Inter). */
export function familiaCss(fonte: string): string {
  const f =
    FONTES_CERTIFICADO.find((x) => x.familia === fonte) ??
    FONTES_CERTIFICADO.find((x) => x.familia === 'Inter')!;
  return `"${f.familia}", ${f.generica}`;
}

export function cssFontes(urlFontes: string): string {
  return FONTES_CERTIFICADO.flatMap((f) =>
    f.arquivos.map(
      (a) =>
        `@font-face{font-family:"${f.familia}";src:url("${urlFontes}/${a.arquivo}") format("woff2");` +
        `font-weight:${a.peso};font-style:${a.estilo};font-display:block}`,
    ),
  ).join('\n');
}

function garantirEstilos(doc: Document, urlFontes: string): void {
  let fontes = doc.getElementById(ESTILO_FONTES) as HTMLStyleElement | null;
  const css = cssFontes(urlFontes);
  if (!fontes) {
    fontes = doc.createElement('style');
    fontes.id = ESTILO_FONTES;
    doc.head.appendChild(fontes);
  }
  if (fontes.textContent !== css) {
    fontes.textContent = css;
  }
  if (!doc.getElementById(ESTILO_BASE)) {
    const base = doc.createElement('style');
    base.id = ESTILO_BASE;
    base.textContent = CSS_BASE;
    doc.head.appendChild(base);
  }
}

/**
 * Desenha todas as paginas dentro de `alvo` (o conteudo anterior e trocado). A promessa termina quando fontes e
 * imagens carregaram e os textos com ajuste ja foram reduzidos: so entao a pagina esta pronta para o PDF.
 */
export async function renderizarCertificado(
  design: DesignCertificado,
  alvo: HTMLElement,
  opcoes: OpcoesRender,
): Promise<HTMLElement[]> {
  const doc = opcoes.documento ?? alvo.ownerDocument;
  garantirEstilos(doc, opcoes.urlFontes);
  const paginas = design.paginas.map((p) => pagina(doc, design, p, opcoes));
  alvo.replaceChildren(...paginas);
  await carregarFontes(doc, design);
  await Promise.all(Array.from(alvo.querySelectorAll('img')).map(carregarImagem));
  ajustarTextos(alvo);
  return paginas;
}

function pagina(
  doc: Document,
  design: DesignCertificado,
  p: PaginaCertificado,
  o: OpcoesRender,
): HTMLElement {
  const el = doc.createElement('div');
  el.className = 'nx-cert-pagina';
  el.dataset['pagina'] = p.id;
  el.style.width = `${design.pagina.largura}mm`;
  el.style.height = `${design.pagina.altura}mm`;
  const fundo = desenharFundo(doc, p.fundo, o);
  if (fundo) {
    el.appendChild(fundo);
  }
  for (const e of p.elementos) {
    if (!e.oculto) {
      el.appendChild(elemento(doc, e, o));
    }
  }
  return el;
}

function desenharFundo(
  doc: Document,
  f: FundoPagina | undefined,
  o: OpcoesRender,
): HTMLElement | null {
  if (!f) {
    return null;
  }
  const el = doc.createElement('div');
  el.className = 'nx-cert-fundo';
  switch (f.tipo) {
    case 'cor':
      el.style.backgroundColor = cor(f.cor, '#ffffff');
      break;
    case 'degrade':
      el.style.backgroundImage = `linear-gradient(${Number(f.angulo) || 0}deg, ${cor(f.de, '#ffffff')}, ${cor(f.para, '#ffffff')})`;
      break;
    case 'imagem': {
      const img = doc.createElement('img');
      img.src = o.recurso(f.arquivo);
      img.alt = '';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = f.ajuste === 'conter' ? 'contain' : 'cover';
      if (f.opacidade != null) {
        img.style.opacity = String(f.opacidade);
      }
      el.appendChild(img);
      break;
    }
    case 'pdf':
      // no editor aparece a imagem da 1a pagina do PDF (o backend serve o PNG pelo mesmo arquivo)
      if (o.modo === 'pdf') {
        return null;
      }
      {
        const img = doc.createElement('img');
        img.src = o.recurso(f.previa ?? f.arquivo);
        img.alt = '';
        img.style.width = '100%';
        img.style.height = '100%';
        el.appendChild(img);
      }
      break;
  }
  return el;
}

function elemento(doc: Document, e: ElementoCertificado, o: OpcoesRender): HTMLElement {
  const el = doc.createElement('div');
  el.className = `nx-cert-el nx-cert-${e.tipo}`;
  el.dataset['elemento'] = e.id;
  el.style.left = `${e.x}mm`;
  el.style.top = `${e.y}mm`;
  el.style.width = `${e.largura}mm`;
  el.style.height = `${e.altura}mm`;
  if (e.rotacao) {
    el.style.transform = `rotate(${e.rotacao}deg)`;
  }
  if (e.opacidade != null && e.opacidade < 1) {
    el.style.opacity = String(e.opacidade);
  }
  switch (e.tipo) {
    case 'texto':
      texto(doc, el, e.props);
      break;
    case 'imagem': {
      const img = doc.createElement('img');
      img.src = o.recurso(e.props.arquivo);
      img.alt = '';
      img.style.objectFit = e.props.ajuste === 'cobrir' ? 'cover' : 'contain';
      if (e.props.raio) {
        img.style.borderRadius = `${e.props.raio}mm`;
      }
      el.appendChild(img);
      break;
    }
    case 'forma': {
      const p = e.props;
      if (p.forma === 'linha') {
        el.style.borderTop = `${Number(p.espessura ?? 0.3)}mm solid ${cor(p.borda ?? p.preenchimento, '#000000')}`;
        el.style.height = '0';
        el.style.top = `${e.y + e.altura / 2}mm`;
      } else {
        if (p.preenchimento) {
          el.style.backgroundColor = cor(p.preenchimento, 'transparent');
        }
        if (p.borda && (p.espessura ?? 0) > 0) {
          el.style.border = `${Number(p.espessura)}mm solid ${cor(p.borda, '#000000')}`;
        }
        el.style.borderRadius = p.forma === 'elipse' ? '50%' : `${p.raio ?? 0}mm`;
      }
      break;
    }
    case 'qrcode': {
      if (e.props.imagem) {
        const img = doc.createElement('img');
        img.src = e.props.imagem.startsWith('data:image/')
          ? e.props.imagem
          : o.recurso(e.props.imagem);
        img.alt = 'QR code de validação';
        el.appendChild(img);
      } else {
        el.style.border = '0.4mm dashed #94a3b8';
      }
      break;
    }
  }
  return el;
}

const ALINHAMENTO: Record<string, string> = {
  esquerda: 'left',
  centro: 'center',
  direita: 'right',
  justificado: 'justify',
};
const VERTICAL: Record<string, string> = { topo: 'flex-start', meio: 'center', base: 'flex-end' };

function texto(doc: Document, el: HTMLElement, p: PropsTexto): void {
  el.style.justifyContent = VERTICAL[p.vertical ?? 'topo'] ?? 'flex-start';
  const t = doc.createElement('div');
  t.textContent = p.texto ?? '';
  t.style.fontFamily = familiaCss(p.fonte);
  t.style.fontSize = `${p.tamanho}pt`;
  t.style.fontWeight = String(p.peso ?? 400);
  t.style.fontStyle = p.italico ? 'italic' : 'normal';
  t.style.color = cor(p.cor, '#111827');
  t.style.textAlign = ALINHAMENTO[p.alinhamento ?? 'esquerda'] ?? 'left';
  t.style.lineHeight = String(p.entrelinha ?? 1.25);
  t.style.whiteSpace = p.quebrar === false ? 'pre' : 'pre-wrap';
  if (p.espacamento) {
    t.style.letterSpacing = `${p.espacamento}em`;
  }
  if (p.espacoPalavras) {
    t.style.wordSpacing = `${Number(p.espacoPalavras)}em`;
  }
  if (p.maiusculas) {
    t.style.textTransform = 'uppercase';
  }
  if (p.ajuste === 'reduzir') {
    el.dataset['ajuste'] = 'reduzir';
    el.dataset['tamanho'] = String(p.tamanho);
    el.dataset['minimo'] = String(
      Math.min(p.tamanhoMinimo ?? Math.max(6, p.tamanho * 0.4), p.tamanho),
    );
  }
  el.appendChild(t);
}

/** Espera a imagem carregar (falha nao trava o render: a imagem so fica de fora). */
function carregarImagem(img: HTMLImageElement): Promise<unknown> {
  if (typeof img.decode === 'function') {
    return img.decode().catch(() => undefined);
  }
  return Promise.resolve();
}

async function carregarFontes(doc: Document, design: DesignCertificado): Promise<void> {
  const fontes = doc.fonts;
  if (!fontes?.load) {
    return;
  }
  const pedidos = new Set<string>();
  for (const p of design.paginas) {
    for (const e of p.elementos) {
      if (e.tipo === 'texto' && !e.oculto) {
        const familia = familiaCss(e.props.fonte).split(',')[0];
        pedidos.add(
          `${e.props.italico ? 'italic' : 'normal'} ${e.props.peso ?? 400} 16px ${familia}`,
        );
      }
    }
  }
  await Promise.all([...pedidos].map((f) => fontes.load(f).catch(() => [])));
  await fontes.ready;
}

/** Cabe na caixa? (sem rolagem na largura nem na altura; 0,5px de folga para arredondamentos). */
function cabe(caixa: HTMLElement, t: HTMLElement): boolean {
  return t.scrollWidth <= caixa.clientWidth + 0.5 && t.offsetHeight <= caixa.clientHeight + 0.5;
}

/** Busca binaria do maior tamanho (passo de 0,25pt) em que o texto cabe na caixa. */
export function ajustarTextos(raiz: HTMLElement): void {
  for (const caixa of Array.from(raiz.querySelectorAll<HTMLElement>('[data-ajuste="reduzir"]'))) {
    const t = caixa.firstElementChild as HTMLElement | null;
    if (!t) {
      continue;
    }
    const max = Number(caixa.dataset['tamanho']);
    const min = Number(caixa.dataset['minimo']);
    t.style.fontSize = `${max}pt`;
    if (cabe(caixa, t)) {
      continue;
    }
    let lo = Math.round(min * 4);
    let hi = Math.round(max * 4);
    while (lo < hi) {
      const meio = Math.ceil((lo + hi) / 2);
      t.style.fontSize = `${meio / 4}pt`;
      if (cabe(caixa, t)) {
        lo = meio;
      } else {
        hi = meio - 1;
      }
    }
    t.style.fontSize = `${lo / 4}pt`;
    caixa.dataset['tamanhoFinal'] = String(lo / 4);
  }
}
