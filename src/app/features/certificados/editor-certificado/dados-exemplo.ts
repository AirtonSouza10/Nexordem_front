/**
 * Dados que o editor mostra no lugar das variaveis. Os textos sao preenchidos pelo backend (a mesma engine do PDF,
 * com formatacoes, secoes e valores padrao): o editor manda os textos que ainda nao conhece num "design sonda" para
 * a previa e guarda o resultado. Assim mover e redimensionar continua instantaneo (sem ida ao servidor).
 */
import {
  DesignCertificado,
  ElementoCertificado,
  FonteCertificado,
  ItemAssinatura,
  RegraElemento,
} from '../render/design-certificado';
import { copiar } from './estado-editor';

export interface DadosExemplo {
  /** Texto original (com variaveis) -> texto preenchido (ja escapado, com <b>/<i>/<u>). */
  textos: Map<string, string>;
  /** Conteudo do QR code -> imagem (data URI). */
  qr: Map<string, string>;
  assinaturas: ItemAssinatura[] | null;
  programacao: string[][] | null;
  /** Referencias dos logotipos de parceiros do evento (vazio = nenhum). */
  parceiros: string[] | null;
}

export function dadosVazios(): DadosExemplo {
  return {
    textos: new Map(),
    qr: new Map(),
    assinaturas: null,
    programacao: null,
    parceiros: null,
  };
}

const MAX_SONDA = 140;
const NOME = '{{participante.nome}}';
/** Mesmo nome do teste de nome longo do backend (DesignCertificadoService.NOME_LONGO). */
export const NOME_LONGO =
  'Maria Aparecida dos Santos Vasconcelos de Albuquerque Cavalcanti Figueiredo';
const ESTILO = { fonte: 'Inter', tamanho: 10 };

/** Variavel usada numa regra ou condicao, como texto a preencher. */
export function textoDaVariavel(v: string): string {
  return `{{${v}}}`;
}

function variavelDaRegra(e: ElementoCertificado): string[] {
  const r: string[] = [];
  if (e.condicao) r.push(e.condicao);
  if (e.regra?.variavel) r.push(e.regra.variavel);
  return r;
}

/** O que o design usa e ainda nao foi preenchido (textos, regras e QR codes). */
export function pendentes(
  d: DesignCertificado,
  dados: DadosExemplo,
): { textos: string[]; qr: string[]; base: boolean } {
  const textos = new Set<string>();
  const qr = new Set<string>();
  // o nome de exemplo serve para a checagem do nome longo
  if (!dados.textos.has(NOME)) textos.add(NOME);
  for (const p of d.paginas) {
    for (const e of p.elementos) {
      if (e.tipo === 'texto' && e.props.texto && !dados.textos.has(e.props.texto)) {
        if (e.props.texto.includes('{{')) textos.add(e.props.texto);
      }
      for (const v of variavelDaRegra(e)) {
        const t = textoDaVariavel(v);
        if (!dados.textos.has(t)) textos.add(t);
      }
      if (e.tipo === 'qrcode' && e.props.conteudo && !dados.qr.has(e.props.conteudo)) {
        qr.add(e.props.conteudo);
      }
    }
  }
  return { textos: [...textos], qr: [...qr], base: dados.assinaturas === null };
}

/**
 * Design so para a previa devolver os valores: um texto por item pendente, os QR codes e, na primeira vez,
 * assinaturas, programacao e parceiros. Ids: t0.., q0.., ass, prog, parc.
 */
export function designSonda(
  textos: string[],
  qr: string[],
  base: boolean,
  pagina: DesignCertificado['pagina'],
): DesignCertificado {
  const els: ElementoCertificado[] = [];
  const caixa = { x: 0, y: 0, largura: 10, altura: 10 };
  textos
    .slice(0, MAX_SONDA)
    .forEach((t, i) =>
      els.push({ id: `t${i}`, tipo: 'texto', ...caixa, props: { ...ESTILO, texto: t } }),
    );
  qr.slice(0, 5).forEach((c, i) =>
    els.push({ id: `q${i}`, tipo: 'qrcode', ...caixa, props: { conteudo: c } }),
  );
  if (base) {
    els.push({ id: 'ass', tipo: 'assinaturas', ...caixa, props: { ...ESTILO } });
    els.push({ id: 'prog', tipo: 'programacao', ...caixa, props: { ...ESTILO } });
    els.push({
      id: 'parc',
      tipo: 'logotipo',
      ...caixa,
      props: { chave: 'evento.parceiros' },
    });
  }
  return {
    versao: 1,
    pagina,
    paginas: [{ id: 'sonda', fundo: { tipo: 'cor', cor: '#ffffff' }, elementos: els }],
  };
}

/** Junta a resposta da previa aos dados (devolve um objeto novo). */
export function lerSonda(
  resposta: DesignCertificado,
  textos: string[],
  qr: string[],
  base: boolean,
  dados: DadosExemplo,
): DadosExemplo {
  const novo: DadosExemplo = {
    textos: new Map(dados.textos),
    qr: new Map(dados.qr),
    assinaturas: dados.assinaturas,
    programacao: dados.programacao,
    parceiros: dados.parceiros,
  };
  const porId = new Map(resposta.paginas[0]?.elementos.map((e) => [e.id, e]) ?? []);
  textos.slice(0, MAX_SONDA).forEach((t, i) => {
    const e = porId.get(`t${i}`);
    novo.textos.set(t, e?.tipo === 'texto' ? e.props.texto : '');
  });
  qr.slice(0, 5).forEach((c, i) => {
    const e = porId.get(`q${i}`);
    novo.qr.set(c, e?.tipo === 'qrcode' ? (e.props.imagem ?? '') : '');
  });
  if (base) {
    const ass = porId.get('ass');
    novo.assinaturas = ass?.tipo === 'assinaturas' ? (ass.props.itens ?? []) : [];
    const prog = porId.get('prog');
    novo.programacao = prog?.tipo === 'programacao' ? (prog.props.linhas ?? []) : [];
    const parc = porId.get('parc');
    novo.parceiros = parc?.tipo === 'logotipo' ? (parc.props.itens ?? []) : [];
  }
  return novo;
}

/** Texto preenchido sem marcacao (para comparar nas regras). */
export function textoPlano(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}

/** Mesma regra do backend (RenderDesignCertificado.visivel). */
export function regraAtende(
  e: { condicao?: string; regra?: RegraElemento },
  valor: (variavel: string) => string | undefined,
): boolean | null {
  if (e.condicao) {
    const v = valor(e.condicao);
    if (v === undefined) return null;
    if (!v.trim()) return false;
  }
  const r = e.regra;
  if (!r) return true;
  const v = valor(r.variavel);
  if (v === undefined) return null;
  const atual = v.trim().toLowerCase();
  const esperado = (r.valor ?? '').trim().toLowerCase();
  switch (r.operador) {
    case 'vazio':
      return !atual;
    case 'igual':
      return atual === esperado;
    case 'diferente':
      return atual !== esperado;
    case 'contem':
      return atual.includes(esperado);
    default:
      return !!atual;
  }
}

const PLACEHOLDER_ASSINATURAS: ItemAssinatura[] = [
  { nome: 'Assinatura 1', cargo: 'Cadastre as assinaturas no evento' },
  { nome: 'Assinatura 2', cargo: 'Cargo' },
];

/**
 * Design pronto para desenhar no editor: variaveis, assinaturas, QR code, programacao e parceiros com os dados de
 * exemplo; fontes enviadas da unidade. Nada some (o editor precisa ver tudo): elementos que a regra esconderia vao
 * em `ocultosPelaRegra`.
 */
export function resolverLocal(
  d: DesignCertificado,
  dados: DadosExemplo,
  fontes: FonteCertificado[],
): { design: DesignCertificado; ocultosPelaRegra: Set<string> } {
  const c = copiar(d);
  c.fontes = fontes;
  const ocultos = new Set<string>();
  const valor = (v: string) => {
    const t = dados.textos.get(textoDaVariavel(v));
    return t === undefined ? undefined : textoPlano(t);
  };
  for (const p of c.paginas) {
    for (const e of p.elementos) {
      if (regraAtende(e, valor) === false) ocultos.add(e.id);
      switch (e.tipo) {
        case 'texto': {
          const t = dados.textos.get(e.props.texto);
          if (t !== undefined) e.props.texto = t;
          break;
        }
        case 'qrcode': {
          const img = dados.qr.get(e.props.conteudo);
          if (img) e.props.imagem = img;
          break;
        }
        case 'assinatura': {
          const lista = dados.assinaturas ?? [];
          const a = lista[e.props.indice - 1];
          e.props.nome = a?.nome ?? `Assinatura ${e.props.indice}`;
          e.props.cargo = a ? a.cargo : 'Não cadastrada no evento de exemplo';
          e.props.imagem = a?.imagem;
          break;
        }
        case 'assinaturas':
          e.props.itens = dados.assinaturas?.length ? dados.assinaturas : PLACEHOLDER_ASSINATURAS;
          break;
        case 'programacao':
          e.props.linhas = dados.programacao ?? [];
          break;
        case 'logotipo':
          if (e.props.chave === 'evento.parceiros') e.props.itens = dados.parceiros ?? [];
          break;
      }
    }
  }
  return { design: c, ocultosPelaRegra: ocultos };
}

/** Fontes enviadas pela unidade no formato do render (referencias "fonte:id"). */
export function fontesDoRender(
  lista: {
    familia: string;
    peso: number;
    estilo: 'normal' | 'italic';
    arquivo: string | null;
    sistema: boolean;
  }[],
): FonteCertificado[] {
  const porFamilia = new Map<string, FonteCertificado>();
  for (const f of lista) {
    if (f.sistema || !f.arquivo) continue;
    let fam = porFamilia.get(f.familia);
    if (!fam) {
      fam = { familia: f.familia, generica: 'sans-serif', arquivos: [] };
      porFamilia.set(f.familia, fam);
    }
    fam.arquivos.push({ arquivo: f.arquivo, peso: String(f.peso), estilo: f.estilo });
  }
  return [...porFamilia.values()];
}

/** Os mesmos dados com o nome longo de teste no lugar do nome de exemplo (checagem de textos que nao cabem). */
export function comNomeLongo(dados: DadosExemplo): DadosExemplo {
  const nome = dados.textos.get(NOME);
  const textos = new Map<string, string>();
  for (const [k, v] of dados.textos) {
    textos.set(k, k.includes('participante.nome') && nome ? v.split(nome).join(NOME_LONGO) : v);
  }
  return { ...dados, textos };
}
