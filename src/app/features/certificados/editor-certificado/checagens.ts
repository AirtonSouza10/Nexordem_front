/**
 * Checagens do editor: avisos antes de salvar (nada aqui impede salvar; o backend recusa o que for invalido).
 */
import { problemasVariaveis } from '../../../core/variaveis/variaveis';
import { DesignCertificado } from '../render/design-certificado';
import { rotulo } from './estado-editor';
import { cobrePagina, contraste, foraDaMargem } from './geometria';

export interface Checagem {
  nivel: 'erro' | 'aviso' | 'info';
  mensagem: string;
  pagina: number;
  elementoId?: string;
}

/** O que so o desenho sabe (medido no DOM desenhado com os dados de exemplo). */
export interface MedidasDesenho {
  /** Textos que nao couberam na caixa. */
  naoCabem: Set<string>;
  /** Textos que nao cabem com o nome longo de teste. */
  nomeLongoNaoCabe: Set<string>;
  /** Imagens com menos de 150 dpi no tamanho impresso: id -> dpi. */
  baixaResolucao: Map<string, number>;
}

const DPI_MINIMO = 150;
const VALIDACAO = /certificado\.(codigo|urlValidacao)/;

export function checar(
  d: DesignCertificado,
  conhecidas: Set<string> | null,
  medidas: MedidasDesenho | null,
): Checagem[] {
  const r: Checagem[] = [];
  const pag = d.pagina;
  let temValidacao = false;
  d.paginas.forEach((p, i) => {
    const nomePagina = d.paginas.length > 1 ? ` (${p.nome ?? (i === 0 ? 'Frente' : 'Verso')})` : '';
    const fundoCor = p.fundo.tipo === 'cor' ? p.fundo.cor : null;
    for (const e of p.elementos) {
      if (e.oculto) continue;
      const nome = `"${rotulo(e)}"${nomePagina}`;
      if (!cobrePagina(e, pag)) {
        const fora = foraDaMargem(e, pag);
        if (fora === 'pagina') {
          r.push({
            nivel: 'erro',
            mensagem: `${nome} passa da borda da página.`,
            pagina: i,
            elementoId: e.id,
          });
        } else if (fora === 'margem' && e.tipo !== 'forma') {
          r.push({
            nivel: 'aviso',
            mensagem: `${nome} está fora da margem de segurança de 10 mm (a gráfica pode cortar).`,
            pagina: i,
            elementoId: e.id,
          });
        }
      }
      if (e.tipo === 'qrcode') temValidacao = true;
      if (e.tipo === 'texto') {
        if (VALIDACAO.test(e.props.texto)) temValidacao = true;
        if (!e.props.texto.replace(/<[^>]*>/g, '').trim()) {
          r.push({ nivel: 'aviso', mensagem: `${nome} está vazio.`, pagina: i, elementoId: e.id });
        }
        if (medidas?.naoCabem.has(e.id)) {
          r.push({
            nivel: 'erro',
            mensagem: `${nome}: o texto não cabe na caixa. Aumente a caixa ou ligue "reduzir para caber".`,
            pagina: i,
            elementoId: e.id,
          });
        } else if (medidas?.nomeLongoNaoCabe.has(e.id)) {
          r.push({
            nivel: 'aviso',
            mensagem: `${nome}: um nome muito longo não cabe. Ligue "reduzir para caber" ou aumente a caixa.`,
            pagina: i,
            elementoId: e.id,
          });
        }
        if (fundoCor && e.props.cor && contraste(e.props.cor, fundoCor) < 3) {
          r.push({
            nivel: 'aviso',
            mensagem: `${nome}: pouco contraste entre o texto e o fundo.`,
            pagina: i,
            elementoId: e.id,
          });
        }
      }
      const dpi = medidas?.baixaResolucao.get(e.id);
      if (dpi !== undefined) {
        r.push({
          nivel: 'aviso',
          mensagem: `${nome}: imagem com baixa resolução para impressão (${dpi} dpi; o ideal é 150 ou mais).`,
          pagina: i,
          elementoId: e.id,
        });
      }
    }
    const dpiFundo = medidas?.baixaResolucao.get(`fundo:${p.id}`);
    if (dpiFundo !== undefined) {
      r.push({
        nivel: 'aviso',
        mensagem: `Imagem de fundo${nomePagina} com baixa resolução (${dpiFundo} dpi; o ideal é 150 ou mais).`,
        pagina: i,
      });
    }
  });
  if (!temValidacao) {
    r.push({
      nivel: 'aviso',
      mensagem:
        'O certificado não tem QR code nem o código de validação: quem receber não consegue conferir.',
      pagina: 0,
    });
  }
  if (conhecidas) {
    const textos = d.paginas.flatMap((p) =>
      p.elementos.flatMap((e) =>
        e.tipo === 'texto' ? [e.props.texto] : e.tipo === 'qrcode' ? [e.props.conteudo] : [],
      ),
    );
    const prob = problemasVariaveis(textos, conhecidas);
    for (const v of prob.desconhecidas) {
      r.push({ nivel: 'erro', mensagem: `Variável desconhecida: ${v}.`, pagina: 0 });
    }
    for (const v of prob.formatacoes) {
      r.push({ nivel: 'erro', mensagem: `Formatação inválida em ${v}.`, pagina: 0 });
    }
  }
  const ordem = { erro: 0, aviso: 1, info: 2 };
  return r.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
}

/** Resolucao das imagens desenhadas (dpi no tamanho impresso). */
export function medirResolucao(raiz: HTMLElement): Map<string, number> {
  const r = new Map<string, number>();
  const pxPorMm = 96 / 25.4;
  const medir = (img: HTMLImageElement, chave: string, larguraMm: number) => {
    if (!img.naturalWidth || larguraMm <= 0 || img.src.startsWith('data:image/svg')) return;
    const dpi = Math.round(img.naturalWidth / (larguraMm / 25.4));
    if (dpi < DPI_MINIMO) r.set(chave, dpi);
  };
  raiz.querySelectorAll<HTMLElement>('.nx-cert-imagem').forEach((el) => {
    const img = el.querySelector('img');
    if (img) medir(img, el.dataset['elemento'] ?? '', el.offsetWidth / pxPorMm);
  });
  raiz.querySelectorAll<HTMLElement>('.nx-cert-pagina').forEach((p) => {
    const img = p.querySelector<HTMLImageElement>(':scope > .nx-cert-fundo img');
    if (img && !img.closest('[data-fundo-pdf]'))
      medir(img, `fundo:${p.dataset['pagina']}`, p.offsetWidth / pxPorMm);
  });
  return r;
}
