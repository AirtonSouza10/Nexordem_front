import { MarcaUnidade } from '../../core/models/mailing.models';

/** Variavel do endereco do logotipo usada nos templates de fabrica (mj-image src). */
export const VARIAVEL_LOGO_URL = '{{unidade.logoUrl}}';

/** Valores de exemplo para a miniatura (o e-mail real usa os dados de cada contato). */
const EXEMPLOS: Record<string, string> = {
  'contato.nome': 'Maria Aparecida Souza',
  'contato.primeiroNome': 'Maria',
  'data.hoje': new Date().toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
};

/**
 * Prepara o MJML de um template para o editor: o logotipo entra com o endereco real da unidade (o canvas nao
 * entende variaveis no endereco da imagem).
 */
export function prepararMjml(mjml: string, marca: MarcaUnidade | null): string {
  if (!marca) return mjml;
  return mjml.split(VARIAVEL_LOGO_URL).join(escaparAtributo(marca.logoUrl));
}

/** Troca as variaveis por exemplos (ou pelo valor padrao) para desenhar a miniatura. */
export function preencherExemplo(html: string, marca: MarcaUnidade | null): string {
  return html.replace(
    /\{\{\s*([\w.]+)\s*(?:\|\s*(?:"|&quot;)([^"&]*)(?:"|&quot;))?\s*\}\}/g,
    (_m, nome: string, padrao?: string) => {
      if (nome === 'unidade.logoUrl') return marca ? escaparAtributo(marca.logoUrl) : '';
      if (nome === 'unidade.nome') return marca?.unidadeNome ?? 'Sua unidade';
      if (nome.startsWith('link.')) return '#';
      return EXEMPLOS[nome] ?? padrao ?? '';
    },
  );
}

/**
 * Desenha o topo do e-mail (600 x 800) numa imagem JPG para a galeria. Usa um iframe fora da tela com o HTML
 * compilado; imagens de outros enderecos sem CORS ficam de fora. Devolve null se nao conseguir.
 */
export async function gerarMiniatura(
  html: string,
  marca: MarcaUnidade | null,
): Promise<Blob | null> {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  Object.assign(iframe.style, {
    position: 'fixed',
    left: '-10000px',
    top: '0',
    width: '640px',
    height: '900px',
    border: '0',
  });
  document.body.appendChild(iframe);
  try {
    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(preencherExemplo(html, marca));
    doc.close();
    await imagensCarregadas(doc, 4000);
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(doc.body, {
      useCORS: true,
      backgroundColor: '#f4f6fa',
      x: 20,
      y: 0,
      width: 600,
      height: 800,
      windowWidth: 640,
      windowHeight: 900,
      scale: 0.6,
      logging: false,
    });
    return await new Promise<Blob | null>((ok) => canvas.toBlob((b) => ok(b), 'image/jpeg', 0.82));
  } catch (e) {
    console.warn('Miniatura do template não gerada:', e);
    return null;
  } finally {
    iframe.remove();
  }
}

function imagensCarregadas(doc: Document, limiteMs: number): Promise<void> {
  const pendentes = Array.from(doc.images).filter((i) => !i.complete);
  if (!pendentes.length) return Promise.resolve();
  return new Promise((ok) => {
    let faltam = pendentes.length;
    const fim = setTimeout(ok, limiteMs);
    const um = () => {
      if (--faltam <= 0) {
        clearTimeout(fim);
        ok();
      }
    };
    pendentes.forEach((i) => {
      i.addEventListener('load', um, { once: true });
      i.addEventListener('error', um, { once: true });
    });
  });
}

function escaparAtributo(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
