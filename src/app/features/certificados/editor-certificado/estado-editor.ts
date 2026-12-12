/**
 * Estado do editor de certificados: design, pagina atual, selecao e historico (desfazer/refazer). Sem Angular alem
 * de signals; toda alteracao passa por `alterar`, que guarda o estado anterior.
 */
import { computed, signal } from '@angular/core';
import {
  DesignCertificado,
  ElementoCertificado,
  PaginaCertificado,
  TipoElemento,
} from '../render/design-certificado';
import { Alinhamento, alinhar, arredondar, distribuir } from './geometria';

const MAX_HISTORICO = 100;
const CHAVE_COPIA = 'nexordem.certificado.copia';

let contador = 0;
export function novoId(prefixo: string): string {
  contador = (contador + 1) % 1000;
  return `${prefixo}-${Date.now().toString(36)}${contador.toString(36)}`.slice(0, 40);
}

export function copiar<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export class EstadoEditor {
  readonly design = signal<DesignCertificado>({
    versao: 1,
    pagina: { largura: 297, altura: 210, orientacao: 'PAISAGEM' },
    paginas: [
      { id: 'frente', nome: 'Frente', fundo: { tipo: 'cor', cor: '#ffffff' }, elementos: [] },
    ],
  });
  readonly paginaAtual = signal(0);
  readonly selecao = signal<string[]>([]);
  /** Muda a cada alteracao (para saber se ha algo a salvar). */
  readonly revisao = signal(0);
  private readonly antes = signal<string[]>([]);
  private readonly depois = signal<string[]>([]);
  private ultimoGrupo: { chave: string; quando: number } | null = null;

  readonly podeDesfazer = computed(() => this.antes().length > 0);
  readonly podeRefazer = computed(() => this.depois().length > 0);
  readonly pagina = computed<PaginaCertificado>(() => {
    const d = this.design();
    return d.paginas[Math.min(this.paginaAtual(), d.paginas.length - 1)];
  });
  readonly selecionados = computed(() => {
    const ids = new Set(this.selecao());
    return this.pagina().elementos.filter((e) => ids.has(e.id));
  });

  carregar(d: DesignCertificado): void {
    const c = copiar(d);
    c.paginas.forEach((p, i) => (p.nome ??= i === 0 ? 'Frente' : 'Verso'));
    this.design.set(c);
    this.paginaAtual.set(0);
    this.selecao.set([]);
    this.antes.set([]);
    this.depois.set([]);
    this.revisao.set(0);
  }

  /**
   * Aplica uma alteracao numa copia do design. `agrupar`: alteracoes seguidas com a mesma chave em menos de 1 s
   * (digitar num campo, setas do teclado) viram um passo so no desfazer.
   */
  alterar(fn: (d: DesignCertificado) => void, agrupar?: string): void {
    const atual = this.design();
    const agora = Date.now();
    const junta =
      !!agrupar && this.ultimoGrupo?.chave === agrupar && agora - this.ultimoGrupo.quando < 1000;
    if (!junta) {
      this.antes.update((h) => [...h.slice(-(MAX_HISTORICO - 1)), JSON.stringify(atual)]);
    }
    this.ultimoGrupo = agrupar ? { chave: agrupar, quando: agora } : null;
    this.depois.set([]);
    const novo = copiar(atual);
    fn(novo);
    this.design.set(novo);
    this.revisao.update((r) => r + 1);
  }

  desfazer(): void {
    const h = this.antes();
    if (!h.length) return;
    this.depois.update((d) => [...d, JSON.stringify(this.design())]);
    this.antes.set(h.slice(0, -1));
    this.restaurar(h[h.length - 1]);
  }

  refazer(): void {
    const d = this.depois();
    if (!d.length) return;
    this.antes.update((h) => [...h, JSON.stringify(this.design())]);
    this.depois.set(d.slice(0, -1));
    this.restaurar(d[d.length - 1]);
  }

  private restaurar(json: string): void {
    const d = JSON.parse(json) as DesignCertificado;
    this.design.set(d);
    this.ultimoGrupo = null;
    if (this.paginaAtual() >= d.paginas.length) this.paginaAtual.set(d.paginas.length - 1);
    const ids = new Set(d.paginas[this.paginaAtual()].elementos.map((e) => e.id));
    this.selecao.update((s) => s.filter((id) => ids.has(id)));
    this.revisao.update((r) => r + 1);
  }

  /** Elementos da pagina atual dentro de uma alteracao. */
  private elementos(d: DesignCertificado): ElementoCertificado[] {
    return d.paginas[this.paginaAtual()].elementos;
  }

  selecionar(id: string | null, somar = false): void {
    if (!id) {
      this.selecao.set([]);
      return;
    }
    if (somar) {
      this.selecao.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    } else {
      this.selecao.set([id]);
    }
  }

  selecionarTodos(): void {
    this.selecao.set(
      this.pagina()
        .elementos.filter((e) => !e.oculto && !e.travado)
        .map((e) => e.id),
    );
  }

  irParaPagina(i: number): void {
    this.paginaAtual.set(Math.max(0, Math.min(i, this.design().paginas.length - 1)));
    this.selecao.set([]);
  }

  adicionar(e: ElementoCertificado): void {
    this.alterar((d) => this.elementos(d).push(e));
    this.selecao.set([e.id]);
  }

  atualizarElemento(id: string, fn: (e: ElementoCertificado) => void, agrupar?: string): void {
    this.alterar((d) => {
      const e = this.elementos(d).find((x) => x.id === id);
      if (e) fn(e);
    }, agrupar);
  }

  /** Mesma alteracao em todos os selecionados (painel de propriedades com varios). */
  atualizarSelecionados(fn: (e: ElementoCertificado) => void, agrupar?: string): void {
    const ids = new Set(this.selecao());
    this.alterar(
      (d) =>
        this.elementos(d)
          .filter((e) => ids.has(e.id))
          .forEach(fn),
      agrupar,
    );
  }

  /** Move os selecionados (nao travados) em mm. */
  mover(dx: number, dy: number, agrupar = 'setas'): void {
    const ids = new Set(this.selecao());
    this.alterar((d) => {
      for (const e of this.elementos(d)) {
        if (ids.has(e.id) && !e.travado) {
          e.x = arredondar(e.x + dx, 2);
          e.y = arredondar(e.y + dy, 2);
        }
      }
    }, agrupar);
  }

  /** Posicoes e tamanhos finais de um arraste (um passo no historico). */
  aplicarCaixas(
    caixas: Record<
      string,
      { x: number; y: number; largura: number; altura: number; rotacao?: number }
    >,
  ): void {
    this.alterar((d) => {
      for (const e of this.elementos(d)) {
        const c = caixas[e.id];
        if (c) {
          e.x = arredondar(c.x, 2);
          e.y = arredondar(c.y, 2);
          e.largura = arredondar(Math.max(1, c.largura), 2);
          e.altura = arredondar(
            Math.max(e.tipo === 'forma' && e.props.forma === 'linha' ? 0 : 1, c.altura),
            2,
          );
          if (c.rotacao !== undefined) e.rotacao = arredondar(c.rotacao, 1);
        }
      }
    });
  }

  excluirSelecionados(): void {
    const ids = new Set(this.selecao());
    if (!ids.size) return;
    this.alterar((d) => {
      const p = d.paginas[this.paginaAtual()];
      p.elementos = p.elementos.filter((e) => !ids.has(e.id) || e.travado);
    });
    this.selecao.set([]);
  }

  duplicarSelecionados(): void {
    const sel = this.selecionados();
    if (!sel.length) return;
    const novos = sel.map((e) => ({
      ...copiar(e),
      id: novoId(e.tipo),
      x: e.x + 5,
      y: e.y + 5,
      travado: false,
    }));
    this.alterar((d) => this.elementos(d).push(...novos));
    this.selecao.set(novos.map((e) => e.id));
  }

  copiarSelecionados(): void {
    const sel = this.selecionados();
    if (sel.length) localStorage.setItem(CHAVE_COPIA, JSON.stringify(sel));
  }

  /** Cola o que foi copiado (inclusive de outro template ou da outra pagina), deslocado 5 mm. */
  colar(): void {
    let lista: ElementoCertificado[];
    try {
      lista = JSON.parse(localStorage.getItem(CHAVE_COPIA) ?? '[]') as ElementoCertificado[];
    } catch {
      return;
    }
    if (!Array.isArray(lista) || !lista.length) return;
    const ids = new Set(this.pagina().elementos.map((e) => e.id));
    const novos = lista.map((e) => {
      const repetido = ids.has(e.id);
      return {
        ...e,
        id: novoId(e.tipo),
        x: e.x + (repetido ? 5 : 0),
        y: e.y + (repetido ? 5 : 0),
        travado: false,
      };
    });
    this.alterar((d) => this.elementos(d).push(...novos));
    this.selecao.set(novos.map((e) => e.id));
  }

  /** Ordem das camadas: o ultimo do array fica por cima. */
  ordenar(como: 'frente' | 'tras' | 'subir' | 'descer'): void {
    const ids = new Set(this.selecao());
    this.alterar((d) => {
      const p = d.paginas[this.paginaAtual()];
      const sel = p.elementos.filter((e) => ids.has(e.id));
      const resto = p.elementos.filter((e) => !ids.has(e.id));
      if (como === 'frente') p.elementos = [...resto, ...sel];
      else if (como === 'tras') p.elementos = [...sel, ...resto];
      else {
        const els = [...p.elementos];
        const passo = como === 'subir' ? 1 : -1;
        const ordem = els.map((e, i) => i).filter((i) => ids.has(els[i].id));
        if (passo === 1) ordem.reverse();
        for (const i of ordem) {
          const j = i + passo;
          if (j >= 0 && j < els.length && !ids.has(els[j].id)) [els[i], els[j]] = [els[j], els[i]];
        }
        p.elementos = els;
      }
    });
  }

  /** Move uma camada para a posicao `para` na lista (arrastar no painel de camadas). */
  moverCamada(de: number, para: number): void {
    this.alterar((d) => {
      const els = d.paginas[this.paginaAtual()].elementos;
      const [e] = els.splice(de, 1);
      els.splice(para, 0, e);
    });
  }

  alinhar(como: Alinhamento): void {
    const sel = this.selecionados().filter((e) => !e.travado);
    if (!sel.length) return;
    const pos = alinhar(sel, como, this.design().pagina);
    const mapa = new Map(sel.map((e, i) => [e.id, pos[i]]));
    this.alterar((d) => {
      for (const e of this.elementos(d)) {
        const p = mapa.get(e.id);
        if (p) {
          e.x = arredondar(p.x, 2);
          e.y = arredondar(p.y, 2);
        }
      }
    });
  }

  distribuir(eixo: 'h' | 'v'): void {
    const sel = this.selecionados().filter((e) => !e.travado);
    if (sel.length < 3) return;
    const pos = distribuir(sel, eixo);
    const mapa = new Map(sel.map((e, i) => [e.id, pos[i]]));
    this.alterar((d) => {
      for (const e of this.elementos(d)) {
        const p = mapa.get(e.id);
        if (p) {
          e.x = arredondar(p.x, 2);
          e.y = arredondar(p.y, 2);
        }
      }
    });
  }

  /** Troca paisagem/retrato: gira a pagina e reposiciona os elementos proporcionalmente. */
  trocarOrientacao(): void {
    this.alterar((d) => {
      const { largura: w, altura: h } = d.pagina;
      d.pagina = {
        largura: h,
        altura: w,
        orientacao: d.pagina.orientacao === 'PAISAGEM' ? 'RETRATO' : 'PAISAGEM',
      };
      for (const p of d.paginas) {
        for (const e of p.elementos) {
          if (e.tipo === 'moldura' || (e.largura >= w - 1 && e.altura >= h - 1)) {
            e.x = (e.x / w) * h;
            e.y = (e.y / h) * w;
            e.largura = (e.largura / w) * h;
            e.altura = (e.altura / h) * w;
          } else {
            const cx = ((e.x + e.largura / 2) / w) * h;
            const cy = ((e.y + e.altura / 2) / h) * w;
            e.largura = Math.min(e.largura, h - 4);
            e.x = arredondar(Math.max(0, cx - e.largura / 2), 2);
            e.y = arredondar(Math.max(0, cy - e.altura / 2), 2);
          }
          e.x = arredondar(e.x, 2);
          e.y = arredondar(e.y, 2);
          e.largura = arredondar(e.largura, 2);
          e.altura = arredondar(e.altura, 2);
        }
      }
    });
  }

  adicionarVerso(): void {
    if (this.design().paginas.length >= 2) return;
    this.alterar((d) =>
      d.paginas.push({
        id: 'verso',
        nome: 'Verso',
        fundo: copiar(
          d.paginas[0].fundo.tipo === 'pdf' ? { tipo: 'cor', cor: '#ffffff' } : d.paginas[0].fundo,
        ),
        elementos: [],
      }),
    );
    this.irParaPagina(1);
  }

  removerVerso(): void {
    if (this.design().paginas.length < 2) return;
    this.alterar((d) => d.paginas.splice(1, 1));
    this.irParaPagina(0);
  }
}

/** Nome padrao de cada tipo na lista de camadas. */
export const ROTULO_TIPO: Record<TipoElemento, string> = {
  texto: 'Texto',
  imagem: 'Imagem',
  forma: 'Forma',
  qrcode: 'QR code',
  assinatura: 'Assinatura',
  assinaturas: 'Assinaturas',
  logotipo: 'Logotipo',
  moldura: 'Moldura',
  programacao: 'Programação',
};

export function rotulo(e: ElementoCertificado): string {
  if (e.nome) return e.nome;
  if (e.tipo === 'texto') {
    const t = e.props.texto.replace(/<[^>]*>/g, '').trim();
    return t ? (t.length > 28 ? t.slice(0, 28) + '…' : t) : 'Texto';
  }
  if (e.tipo === 'forma')
    return { retangulo: 'Retângulo', elipse: 'Círculo', linha: 'Linha' }[e.props.forma];
  if (e.tipo === 'assinatura') return `Assinatura ${e.props.indice}`;
  return ROTULO_TIPO[e.tipo];
}
