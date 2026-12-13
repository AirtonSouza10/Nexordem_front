import { VariavelEmail } from '../models/emails.models';
import { VariaveisContexto } from './variaveis.models';

/** Formatacoes aceitas (iguais as do backend: Formatadores.NOMES). */
export const FORMATACOES = ['data', 'horas', 'maiusculas', 'minusculas', 'capitalizar', 'extenso'];

const ARG = '(?:"[^"]*"|&quot;.*?&quot;)';
const FILTRO = `\\|\\s*(?:[A-Za-z]+(?:\\s*:\\s*${ARG})?|${ARG})\\s*`;
/** Mesma expressao da engine do backend (MotorVariaveis.VARIAVEL). */
const VARIAVEL = new RegExp(`\\{\\{\\s*([A-Za-z][\\w.]*)\\s*((?:${FILTRO})*)\\}\\}`, 'g');
const UM_FILTRO = new RegExp(
  `\\|\\s*(?:([A-Za-z]+)(?:\\s*:\\s*(?:"([^"]*)"|&quot;(.*?)&quot;))?|"([^"]*)"|&quot;(.*?)&quot;)`,
  'g',
);
const SECAO = /\{\{\s*[#^/]\s*([A-Za-z][\w.]*)\s*\}\}/g;
const CODIFICADA = /%7B%7B(.{1,120}?)%7D%7D/gi;

export interface ExpressaoVariavel {
  nome: string;
  /** Formatacoes; nome nulo = valor padrao. */
  filtros: { nome: string | null; argumento: string | null }[];
  original: string;
}

/** Lista plana (formato antigo dos editores), com o rotulo do grupo. */
export function paraLista(c: VariaveisContexto): VariavelEmail[] {
  return c.grupos.flatMap((g) =>
    g.variaveis.map((v) => ({
      nome: v.chave,
      descricao: v.rotulo,
      exemplo: v.exemplo,
      grupo: g.rotulo,
      tipo: v.tipo,
      bruta: v.bruta,
      formatacoes: v.formatacoes,
    })),
  );
}

/** Variaveis usadas num texto (as codificadas em enderecos tambem). */
export function expressoes(texto: string | null | undefined): ExpressaoVariavel[] {
  if (!texto) return [];
  const t = texto.replace(CODIFICADA, (_m, dentro: string) => {
    try {
      return `{{${decodeURIComponent(dentro)}}}`;
    } catch {
      return `{{${dentro}}}`;
    }
  });
  const r: ExpressaoVariavel[] = [];
  for (const m of t.matchAll(VARIAVEL)) {
    const filtros: ExpressaoVariavel['filtros'] = [];
    for (const f of (m[2] ?? '').matchAll(UM_FILTRO)) {
      if (f[1]) filtros.push({ nome: f[1], argumento: f[2] ?? f[3] ?? null });
      else filtros.push({ nome: null, argumento: f[4] ?? f[5] ?? '' });
    }
    r.push({ nome: m[1], filtros, original: m[0] });
  }
  return r;
}

/**
 * Problemas das variaveis nos textos (iguais aos que o backend recusa ao salvar): variaveis desconhecidas e
 * formatacoes que nao existem. Vazio = tudo certo.
 */
export function problemasVariaveis(
  textos: (string | null | undefined)[],
  conhecidas: Iterable<string>,
): { desconhecidas: string[]; formatacoes: string[] } {
  const aceitas = new Set(conhecidas);
  const desconhecidas = new Set<string>();
  const formatacoes = new Set<string>();
  for (const texto of textos) {
    for (const e of expressoes(texto)) {
      if (!aceitas.has(e.nome)) desconhecidas.add(`{{${e.nome}}}`);
      for (const f of e.filtros) {
        if (f.nome === null) continue;
        if (!FORMATACOES.includes(f.nome)) formatacoes.add(e.original);
        else if (f.nome === 'data' && !f.argumento) formatacoes.add(e.original);
      }
    }
    for (const m of (texto ?? '').matchAll(SECAO)) {
      if (!aceitas.has(m[1])) desconhecidas.add(`{{#${m[1]}}}`);
    }
  }
  return { desconhecidas: [...desconhecidas], formatacoes: [...formatacoes] };
}

/** Mensagem unica para avisos e erros de salvamento; null = sem problemas. */
export function mensagemProblemas(p: {
  desconhecidas: string[];
  formatacoes: string[];
}): string | null {
  const partes: string[] = [];
  if (p.desconhecidas.length) {
    partes.push(
      (p.desconhecidas.length === 1 ? 'Variável desconhecida: ' : 'Variáveis desconhecidas: ') +
        p.desconhecidas.join(', '),
    );
  }
  if (p.formatacoes.length) {
    partes.push('Formatação inválida em ' + p.formatacoes.join(', '));
  }
  return partes.length ? partes.join('. ') + '.' : null;
}

/** Nomes aceitos: os da lista mais os tolerados do contexto. */
export function nomesAceitos(lista: VariavelEmail[], toleradas: string[] = []): Set<string> {
  return new Set([...lista.map((v) => v.nome), ...toleradas]);
}

/** Monta a variavel com formatacao e valor padrao opcionais: {{x | data:"dd/MM" | "padrao"}}. */
export function montarExpressao(
  nome: string,
  formatacao?: string | null,
  padrao?: string | null,
): string {
  const p = (padrao ?? '').replace(/"/g, '').trim();
  const f = (formatacao ?? '').trim();
  return `{{${nome}${f ? ` | ${f}` : ''}${p ? ` | "${p}"` : ''}}}`;
}

/** Posicoes das variaveis num texto (para destacar no editor). */
export function ocorrencias(texto: string): { nome: string; inicio: number; fim: number }[] {
  const r: { nome: string; inicio: number; fim: number }[] = [];
  for (const m of texto.matchAll(VARIAVEL)) {
    r.push({ nome: m[1], inicio: m.index ?? 0, fim: (m.index ?? 0) + m[0].length });
  }
  return r;
}
