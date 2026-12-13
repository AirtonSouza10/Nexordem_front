import { describe, expect, it } from 'vitest';
import { DesignCertificado, FONTES_CERTIFICADO } from './design-certificado';
import { cor, cssFontes, familiaCss, renderizarCertificado } from './render-certificado';

function design(): DesignCertificado {
  return {
    versao: 1,
    pagina: { largura: 297, altura: 210, orientacao: 'PAISAGEM' },
    paginas: [
      {
        id: 'frente',
        fundo: { tipo: 'pdf', arquivo: 'arquivo:abc' },
        elementos: [
          {
            id: 'nome',
            tipo: 'texto',
            x: 10,
            y: 20,
            largura: 200,
            altura: 20,
            rotacao: 5,
            props: {
              texto:
                '<img src=x onerror=alert(1)><b onclick="x()">João</b> <i>da</i> <script>alert(1)</script>Silva',
              fonte: 'Great Vibes',
              tamanho: 40,
              cor: 'red;background:url(https://x)',
              alinhamento: 'centro',
              ajuste: 'reduzir',
              tamanhoMinimo: 20,
              quebrar: false,
            },
          },
          {
            id: 'oculto',
            tipo: 'forma',
            x: 0,
            y: 0,
            largura: 10,
            altura: 10,
            oculto: true,
            props: { forma: 'retangulo', preenchimento: '#ff0000' },
          },
          {
            id: 'moldura',
            tipo: 'forma',
            x: 5,
            y: 5,
            largura: 287,
            altura: 200,
            props: { forma: 'retangulo', borda: '#b08d57', espessura: 1 },
          },
        ],
      },
    ],
  };
}

const opcoes = (modo: 'previa' | 'pdf') => ({
  urlFontes: 'https://api/fontes',
  recurso: (r: string) => `blob:${r}`,
  modo,
});

describe('renderizarCertificado', () => {
  it('desenha as paginas em mm, sem interpretar HTML do texto e sem cor fora do padrao', async () => {
    const alvo = document.createElement('div');
    document.body.appendChild(alvo);
    const { paginas } = await renderizarCertificado(design(), alvo, opcoes('previa'));
    expect(paginas).toHaveLength(1);
    const p = paginas[0];
    expect(p.style.width).toBe('297mm');
    expect(p.style.height).toBe('210mm');
    const nome = p.querySelector<HTMLElement>('[data-elemento="nome"]')!;
    expect(nome.style.left).toBe('10mm');
    expect(nome.style.transform).toBe('rotate(5deg)');
    expect(nome.querySelector('img')).toBeNull();
    expect(nome.textContent).toBe('João da Silva');
    const b = nome.querySelector('b')!;
    expect(b.textContent).toBe('João');
    expect(b.getAttribute('onclick')).toBeNull();
    expect(nome.querySelector('i')!.textContent).toBe('da');
    expect(nome.querySelector('script')).toBeNull();
    const t = nome.firstElementChild as HTMLElement;
    expect(t.style.whiteSpace).toBe('pre');
    expect(t.style.fontFamily).toContain('Great Vibes');
    expect(t.style.color).not.toContain('url');
    expect(nome.dataset['ajuste']).toBe('reduzir');
    expect(p.querySelector('[data-elemento="oculto"]')).toBeNull();
    // fundo em PDF: no navegador aparece a imagem da 1a pagina
    expect(p.querySelector<HTMLImageElement>('.nx-cert-fundo img')!.src).toBe('blob:arquivo:abc');
    expect(document.getElementById('nx-cert-fontes')!.textContent).toContain(
      'https://api/fontes/GreatVibes-400-normal.woff2',
    );
  });

  it('recuo da primeira linha vira text-indent; sem o campo, nada muda', async () => {
    const d = design();
    const el = d.paginas[0].elementos[0];
    if (el.tipo !== 'texto') throw new Error('esperava texto');
    const alvo = document.createElement('div');
    let t = (await renderizarCertificado(d, alvo, opcoes('previa'))).paginas[0].querySelector<HTMLElement>(
      '[data-elemento="nome"] > div',
    )!;
    expect(t.style.textIndent).toBe('');
    el.props.recuoPrimeiraLinha = 12.7;
    t = (await renderizarCertificado(d, alvo, opcoes('previa'))).paginas[0].querySelector<HTMLElement>(
      '[data-elemento="nome"] > div',
    )!;
    expect(t.style.textIndent).toBe('12.7mm');
  });

  it('no PDF o fundo em PDF fica transparente (o backend poe o original por baixo)', async () => {
    const alvo = document.createElement('div');
    const {
      paginas: [p],
    } = await renderizarCertificado(design(), alvo, opcoes('pdf'));
    expect(p.querySelector('.nx-cert-fundo')).toBeNull();
  });

  it('cores so em hexadecimal; fonte fora do catalogo cai na Inter', () => {
    expect(cor('#1f2a44', '#000')).toBe('#1f2a44');
    expect(cor('url(x)', '#000')).toBe('#000');
    expect(cor(undefined, '#fff')).toBe('#fff');
    expect(familiaCss('Comic Sans')).toBe('"Inter", sans-serif');
    expect(familiaCss('EB Garamond')).toBe('"EB Garamond", serif');
  });

  it('gera um @font-face por arquivo do catalogo', () => {
    const css = cssFontes('/f');
    const total = FONTES_CERTIFICADO.reduce((n, f) => n + f.arquivos.length, 0);
    expect(css.match(/@font-face/g)).toHaveLength(total);
  });
});
