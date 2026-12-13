/**
 * Funcao unica de desenho do certificado: monta o DOM de cada pagina a partir do design (JSON v1).
 * E usada no editor e na previa (Angular) e no PDF (o mesmo arquivo, empacotado com esbuild, roda no Chromium do
 * backend: scripts/gerar-render-certificado.mjs). Sem dependencia de Angular.
 *
 * Seguranca: textos entram por textContent (a marcacao <b>/<i>/<u> e reconstruida elemento a elemento, nada mais
 * passa), cores e medidas por propriedades de estilo, imagens so pelo `recurso` informado (o backend so serve
 * arquivos do proprio sistema).
 */
import {
  DesignCertificado,
  ElementoCertificado,
  EstiloTexto,
  FONTES_CERTIFICADO,
  FonteCertificado,
  FundoPagina,
  ItemAssinatura,
  PaginaCertificado,
  PropsProgramacao,
  PropsTexto,
} from './design-certificado';

export interface OpcoesRender {
  /** URL da pasta das fontes embutidas (sem a barra final). */
  urlFontes: string;
  /**
   * Converte a referencia de um arquivo do design em URL que o navegador consegue abrir: "arquivo:uuid",
   * "logotipo:chave", "moldura:chave:orientacao:cor", "assinatura:n", "fonte:id".
   */
  recurso: (ref: string) => string;
  /** pdf: o fundo em PDF fica transparente (o backend coloca o PDF original por baixo, como vetor). */
  modo: 'editor' | 'previa' | 'pdf';
  documento?: Document;
}

export interface ResultadoRender {
  paginas: HTMLElement[];
  /** Textos que nao couberam na caixa nem no tamanho minimo (para as checagens do editor). */
  naoCabem: string[];
}

const COR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** So cores em hexadecimal entram no estilo (o backend tambem recusa o resto). */
export function cor(v: string | undefined | null, padrao: string): string {
  return v && COR.test(v) ? v : padrao;
}

const ESTILO_FONTES = 'nx-cert-fontes';
const ESTILO_EXTRAS = 'nx-cert-fontes-extras';
const ESTILO_BASE = 'nx-cert-base';

export const CSS_BASE = `
.nx-cert-pagina{position:relative;overflow:hidden;box-sizing:border-box;break-after:page;page-break-after:always;
  -webkit-print-color-adjust:exact;print-color-adjust:exact;background:transparent}
.nx-cert-pagina:last-child{break-after:auto;page-break-after:auto}
.nx-cert-fundo{position:absolute;inset:0}
.nx-cert-fundo img{display:block;width:100%;height:100%}
.nx-cert-el{position:absolute;box-sizing:border-box;transform-origin:50% 50%}
.nx-cert-texto{display:flex;flex-direction:column;overflow:hidden}
.nx-cert-texto>div{overflow-wrap:break-word;font-kerning:normal;font-variant-ligatures:common-ligatures}
.nx-cert-el img{display:block;width:100%;height:100%}
.nx-cert-ass{display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;height:100%;min-width:0}
.nx-cert-ass .nx-img{flex:1 1 auto;min-height:0;display:flex;align-items:flex-end;justify-content:center}
.nx-cert-ass .nx-img img{width:auto;max-width:100%;height:auto;max-height:100%}
.nx-cert-ass .nx-linha{border-top-style:solid;margin:0.6mm 8% 1mm}
.nx-cert-ass .nx-nome,.nx-cert-ass .nx-cargo{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nx-cert-assinaturas{display:flex;gap:6mm;align-items:stretch}
.nx-cert-assinaturas>.nx-cert-ass{flex:1 1 0}
.nx-cert-logos{display:flex;gap:4mm;align-items:center;justify-content:center;height:100%}
.nx-cert-logos img{width:auto;height:100%;max-width:100%;object-fit:contain}
.nx-cert-programacao table{width:100%;border-collapse:collapse;table-layout:fixed}
.nx-cert-programacao th,.nx-cert-programacao td{padding:1.2mm 2mm;text-align:left;vertical-align:top;overflow-wrap:break-word}
.nx-cert-programacao th:first-child,.nx-cert-programacao td:first-child{width:22%}
.nx-cert-programacao th:last-child,.nx-cert-programacao td:last-child{width:18%;text-align:right}
`;

function catalogo(extras: FonteCertificado[] = []): FonteCertificado[] {
  return [...FONTES_CERTIFICADO, ...extras];
}

/** "Playfair Display", serif (fonte fora do catalogo e das enviadas cai na Inter). */
export function familiaCss(fonte: string, extras: FonteCertificado[] = []): string {
  const todas = catalogo(extras);
  const f = todas.find((x) => x.familia === fonte) ?? todas.find((x) => x.familia === 'Inter')!;
  return `"${f.familia.replace(/["\\]/g, '')}", ${f.generica}`;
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

const PESO = /^\d{3}( \d{3})?$/;

/** @font-face das fontes enviadas pela unidade (arquivos pelo `recurso`). */
export function cssFontesExtras(
  extras: FonteCertificado[],
  recurso: (ref: string) => string,
): string {
  return extras
    .flatMap((f) =>
      f.arquivos
        .filter((a) => a.arquivo.startsWith('fonte:'))
        .map((a) => {
          const url = recurso(a.arquivo).replace(/["\\\n]/g, '');
          const peso = PESO.test(a.peso) ? a.peso : '400';
          const estilo = a.estilo === 'italic' ? 'italic' : 'normal';
          return (
            `@font-face{font-family:"${f.familia.replace(/["\\]/g, '')}";src:url("${url}");` +
            `font-weight:${peso};font-style:${estilo};font-display:block}`
          );
        }),
    )
    .join('\n');
}

function estilo(doc: Document, id: string, css: string): void {
  let el = doc.getElementById(id) as HTMLStyleElement | null;
  if (!el) {
    el = doc.createElement('style');
    el.id = id;
    doc.head.appendChild(el);
  }
  if (el.textContent !== css) {
    el.textContent = css;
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
): Promise<ResultadoRender> {
  const doc = opcoes.documento ?? alvo.ownerDocument;
  const extras = design.fontes ?? [];
  estilo(doc, ESTILO_FONTES, cssFontes(opcoes.urlFontes));
  estilo(doc, ESTILO_EXTRAS, cssFontesExtras(extras, opcoes.recurso));
  estilo(doc, ESTILO_BASE, CSS_BASE);
  // Imagens ja resolvidas pelo backend (QR code, assinaturas na previa) vem em data URI e passam direto.
  const o: OpcoesRender = {
    ...opcoes,
    recurso: (ref) =>
      /^data:image\/(png|jpeg|webp|gif|svg\+xml);/.test(ref) ? ref : opcoes.recurso(ref),
  };
  const ctx: Contexto = { doc, o, extras };
  const paginas = design.paginas.map((p) => pagina(ctx, design, p));
  alvo.replaceChildren(...paginas);
  await carregarFontes(doc, design, extras);
  await Promise.all(Array.from(alvo.querySelectorAll('img')).map(carregarImagem));
  return { paginas, naoCabem: ajustarTextos(alvo) };
}

interface Contexto {
  doc: Document;
  o: OpcoesRender;
  extras: FonteCertificado[];
}

function pagina(ctx: Contexto, design: DesignCertificado, p: PaginaCertificado): HTMLElement {
  const el = ctx.doc.createElement('div');
  el.className = 'nx-cert-pagina';
  el.dataset['pagina'] = p.id;
  el.style.width = `${design.pagina.largura}mm`;
  el.style.height = `${design.pagina.altura}mm`;
  const fundo = desenharFundo(ctx, p.fundo);
  if (fundo) {
    el.appendChild(fundo);
  }
  for (const e of p.elementos) {
    if (!e.oculto) {
      el.appendChild(elemento(ctx, e));
    }
  }
  return el;
}

function imagem(doc: Document, src: string, alt = ''): HTMLImageElement {
  const img = doc.createElement('img');
  img.src = src;
  img.alt = alt;
  return img;
}

function desenharFundo(ctx: Contexto, f: FundoPagina | undefined): HTMLElement | null {
  if (!f) {
    return null;
  }
  const { doc, o } = ctx;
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
      const img = imagem(doc, o.recurso(f.arquivo));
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
      el.dataset['fundoPdf'] = '1';
      el.appendChild(imagem(doc, o.recurso(f.previa ?? f.arquivo)));
      break;
  }
  return el;
}

function elemento(ctx: Contexto, e: ElementoCertificado): HTMLElement {
  const { doc, o } = ctx;
  const el = doc.createElement('div');
  el.className = `nx-cert-el nx-cert-${e.tipo}`;
  el.dataset['elemento'] = e.id;
  el.style.left = `${e.x}mm`;
  el.style.top = `${e.y}mm`;
  el.style.width = `${e.largura}mm`;
  el.style.height = `${e.altura}mm`;
  if (e.rotacao) {
    el.style.transform = `rotate(${Number(e.rotacao)}deg)`;
  }
  if (e.opacidade != null && e.opacidade < 1) {
    el.style.opacity = String(e.opacidade);
  }
  switch (e.tipo) {
    case 'texto':
      texto(ctx, el, e.props);
      break;
    case 'imagem': {
      const img = imagem(doc, o.recurso(e.props.arquivo));
      img.style.objectFit = e.props.ajuste === 'cobrir' ? 'cover' : 'contain';
      if (e.props.raio) {
        img.style.borderRadius = `${Number(e.props.raio)}mm`;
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
        el.style.borderRadius = p.forma === 'elipse' ? '50%' : `${Number(p.raio ?? 0)}mm`;
      }
      break;
    }
    case 'qrcode': {
      if (e.props.imagem) {
        el.appendChild(imagem(doc, o.recurso(e.props.imagem), 'QR code de validação'));
      } else {
        el.style.border = '0.4mm dashed #94a3b8';
      }
      break;
    }
    case 'assinatura': {
      const p = e.props;
      el.appendChild(
        assinatura(
          ctx,
          { nome: p.nome ?? `Assinatura ${p.indice}`, cargo: p.cargo, imagem: p.imagem },
          p,
        ),
      );
      break;
    }
    case 'assinaturas': {
      const p = e.props;
      el.classList.add('nx-cert-assinaturas');
      el.style.display = 'flex';
      for (const item of p.itens ?? []) {
        el.appendChild(assinatura(ctx, item, p));
      }
      break;
    }
    case 'logotipo': {
      const p = e.props;
      const refs = p.itens ?? (p.chave === 'evento.parceiros' ? [] : [`logotipo:${p.chave}`]);
      if (refs.length === 1 && !p.itens) {
        const img = imagem(doc, o.recurso(refs[0]), 'Logotipo');
        img.style.objectFit = p.ajuste === 'cobrir' ? 'cover' : 'contain';
        el.appendChild(img);
      } else {
        const linha = doc.createElement('div');
        linha.className = 'nx-cert-logos';
        refs.forEach((r) => linha.appendChild(imagem(doc, o.recurso(r), 'Logotipo de parceiro')));
        el.appendChild(linha);
      }
      break;
    }
    case 'moldura': {
      const orientacao = e.largura >= e.altura ? 'paisagem' : 'retrato';
      const ref = `moldura:${e.props.chave}:${orientacao}:${cor(e.props.cor, '#b08d57')}`;
      const img = imagem(doc, o.recurso(ref));
      img.style.objectFit = 'fill';
      el.appendChild(img);
      break;
    }
    case 'programacao':
      programacao(ctx, el, e.props);
      break;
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

function aplicarEstilo(ctx: Contexto, t: HTMLElement, p: EstiloTexto): void {
  t.style.fontFamily = familiaCss(p.fonte, ctx.extras);
  t.style.fontSize = `${Number(p.tamanho)}pt`;
  t.style.fontWeight = String(Number(p.peso ?? 400));
  t.style.fontStyle = p.italico ? 'italic' : 'normal';
  t.style.color = cor(p.cor, '#111827');
  t.style.textAlign = ALINHAMENTO[p.alinhamento ?? 'esquerda'] ?? 'left';
  t.style.lineHeight = String(Number(p.entrelinha ?? 1.25));
  if (p.espacamento) {
    t.style.letterSpacing = `${Number(p.espacamento)}em`;
  }
  if (p.espacoPalavras) {
    t.style.wordSpacing = `${Number(p.espacoPalavras)}em`;
  }
  if (p.maiusculas) {
    t.style.textTransform = 'uppercase';
  }
}

function texto(ctx: Contexto, el: HTMLElement, p: PropsTexto): void {
  el.style.justifyContent = VERTICAL[p.vertical ?? 'topo'] ?? 'flex-start';
  const t = ctx.doc.createElement('div');
  textoRico(ctx.doc, p.texto ?? '', t);
  aplicarEstilo(ctx, t, p);
  t.style.whiteSpace = p.quebrar === false ? 'pre' : 'pre-wrap';
  if (p.recuoPrimeiraLinha) {
    t.style.textIndent = `${Number(p.recuoPrimeiraLinha)}mm`;
  }
  if (p.ajuste === 'reduzir') {
    el.dataset['ajuste'] = 'reduzir';
    el.dataset['tamanho'] = String(p.tamanho);
    el.dataset['minimo'] = String(
      Math.min(p.tamanhoMinimo ?? Math.max(6, p.tamanho * 0.4), p.tamanho),
    );
  } else {
    el.dataset['ajuste'] = 'conferir';
  }
  el.appendChild(t);
}

const MARCAS: Record<string, string> = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u' };

/**
 * Texto com marcacao simples: reconstroi so <b>, <i>, <u> e <br> (sem atributos); o resto vira texto. O HTML e lido
 * por um DOMParser (documento inerte: nada carrega nem executa).
 */
export function textoRico(doc: Document, html: string, alvo: HTMLElement): void {
  if (!/[<&]/.test(html)) {
    alvo.textContent = html;
    return;
  }
  const lido = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
  copiar(doc, lido, alvo);
}

function copiar(doc: Document, origem: Node, destino: Node): void {
  origem.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      destino.appendChild(doc.createTextNode(n.textContent ?? ''));
    } else if (n.nodeType === 1) {
      const nome = (n as Element).tagName.toUpperCase();
      if (nome === 'BR') {
        destino.appendChild(doc.createTextNode('\n'));
      } else if (MARCAS[nome]) {
        const m = doc.createElement(MARCAS[nome]);
        copiar(doc, n, m);
        destino.appendChild(m);
      } else if (nome === 'DIV' || nome === 'P') {
        if (destino.childNodes.length > 0) {
          destino.appendChild(doc.createTextNode('\n'));
        }
        copiar(doc, n, destino);
      } else if (nome !== 'SCRIPT' && nome !== 'STYLE') {
        copiar(doc, n, destino);
      }
    }
  });
}

function assinatura(
  ctx: Contexto,
  a: ItemAssinatura,
  p: Omit<EstiloTexto, never> & {
    mostrarImagem?: boolean;
    mostrarCargo?: boolean;
    corLinha?: string;
  },
): HTMLElement {
  const { doc, o } = ctx;
  const bloco = doc.createElement('div');
  bloco.className = 'nx-cert-ass';
  const area = doc.createElement('div');
  area.className = 'nx-img';
  if (p.mostrarImagem !== false && a.imagem) {
    area.appendChild(imagem(doc, o.recurso(a.imagem), `Assinatura de ${a.nome}`));
  }
  bloco.appendChild(area);
  const linha = doc.createElement('div');
  linha.className = 'nx-linha';
  linha.style.borderTopWidth = '0.25mm';
  linha.style.borderTopColor = cor(p.corLinha ?? p.cor, '#111827');
  bloco.appendChild(linha);
  const nome = doc.createElement('div');
  nome.className = 'nx-nome';
  nome.textContent = a.nome;
  aplicarEstilo(ctx, nome, { ...p, alinhamento: p.alinhamento ?? 'centro' });
  nome.style.fontWeight = String(Math.max(600, Number(p.peso ?? 600)));
  bloco.appendChild(nome);
  if (p.mostrarCargo !== false && a.cargo) {
    const cargo = doc.createElement('div');
    cargo.className = 'nx-cargo';
    cargo.textContent = a.cargo;
    aplicarEstilo(ctx, cargo, {
      ...p,
      tamanho: Number(p.tamanho) * 0.85,
      alinhamento: p.alinhamento ?? 'centro',
    });
    cargo.style.opacity = '0.8';
    bloco.appendChild(cargo);
  }
  return bloco;
}

function programacao(ctx: Contexto, el: HTMLElement, p: PropsProgramacao): void {
  const { doc } = ctx;
  el.style.overflow = 'hidden';
  const tabela = doc.createElement('table');
  aplicarEstilo(ctx, tabela, p);
  const cab = doc.createElement('thead');
  const tr = doc.createElement('tr');
  for (const t of ['Data', 'Atividade', 'Carga']) {
    const th = doc.createElement('th');
    th.textContent = t;
    th.style.backgroundColor = cor(p.corCabecalho, '#1f2a44');
    th.style.color = cor(p.corTextoCabecalho, '#ffffff');
    th.style.fontWeight = '600';
    tr.appendChild(th);
  }
  cab.appendChild(tr);
  tabela.appendChild(cab);
  const corpo = doc.createElement('tbody');
  (p.linhas ?? []).forEach((l, i) => {
    const linha = doc.createElement('tr');
    if (i % 2 === 1) {
      linha.style.backgroundColor = cor(p.corLinhas, '#f3f4f6');
    }
    for (let c = 0; c < 3; c++) {
      const td = doc.createElement('td');
      td.textContent = l[c] ?? '';
      linha.appendChild(td);
    }
    corpo.appendChild(linha);
  });
  tabela.appendChild(corpo);
  el.appendChild(tabela);
}

/** Espera a imagem carregar (falha nao trava o render: a imagem so fica de fora). */
function carregarImagem(img: HTMLImageElement): Promise<unknown> {
  if (typeof img.decode === 'function') {
    return img.decode().catch(() => undefined);
  }
  return Promise.resolve();
}

async function carregarFontes(
  doc: Document,
  design: DesignCertificado,
  extras: FonteCertificado[],
): Promise<void> {
  const fontes = doc.fonts;
  if (!fontes?.load) {
    return;
  }
  const pedidos = new Set<string>();
  for (const p of design.paginas) {
    for (const e of p.elementos) {
      if (!e.oculto && 'fonte' in e.props) {
        const s = e.props as EstiloTexto;
        const familia = familiaCss(s.fonte, extras).split(',')[0];
        pedidos.add(`${s.italico ? 'italic' : 'normal'} ${s.peso ?? 400} 16px ${familia}`);
        pedidos.add(`normal 600 16px ${familia}`);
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

/**
 * Busca binaria do maior tamanho (passo de 0,25pt) em que o texto cabe na caixa. Devolve os ids dos textos que nao
 * couberam (nem no minimo, nos de ajuste; ou no tamanho escolhido, nos demais).
 */
export function ajustarTextos(raiz: HTMLElement): string[] {
  const naoCabem: string[] = [];
  for (const caixa of Array.from(raiz.querySelectorAll<HTMLElement>('[data-ajuste]'))) {
    const t = caixa.firstElementChild as HTMLElement | null;
    if (!t || caixa.clientHeight === 0) {
      continue;
    }
    if (caixa.dataset['ajuste'] === 'conferir') {
      if (!cabe(caixa, t)) {
        naoCabem.push(caixa.dataset['elemento'] ?? '');
      }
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
    if (!cabe(caixa, t)) {
      naoCabem.push(caixa.dataset['elemento'] ?? '');
    }
  }
  return naoCabem;
}
