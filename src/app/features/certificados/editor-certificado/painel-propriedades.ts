import { Component, computed, ElementRef, input, output, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { VariavelEmail } from '../../../core/models/emails.models';
import {
  ElementoCertificado,
  FONTES_CERTIFICADO,
  FundoPagina,
  RegraElemento,
} from '../render/design-certificado';
import { FonteDisponivel, MolduraDisponivel } from './editor-certificado.service';
import { EstadoEditor, ROTULO_TIPO, rotulo } from './estado-editor';
import { Alinhamento } from './geometria';
import { LOGOTIPOS } from './novos-elementos';
import { SeletorCor } from './seletor-cor';

type Props = Record<string, unknown>;

const OPERADORES: { valor: RegraElemento['operador']; rotulo: string }[] = [
  { valor: 'preenchido', rotulo: 'estiver preenchido' },
  { valor: 'vazio', rotulo: 'estiver vazio' },
  { valor: 'igual', rotulo: 'for igual a' },
  { valor: 'diferente', rotulo: 'for diferente de' },
  { valor: 'contem', rotulo: 'contiver' },
];

const PESOS: Record<string, string> = {
  '300': 'Leve',
  '400': 'Normal',
  '500': 'Médio',
  '600': 'Seminegrito',
  '700': 'Negrito',
  '800': 'Extranegrito',
};

/** Painel da direita: propriedades da pagina (nada selecionado) ou dos elementos selecionados. */
@Component({
  selector: 'app-painel-propriedades',
  imports: [
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatMenuModule,
    MatSlideToggleModule,
    MatTooltipModule,
    SeletorCor,
  ],
  templateUrl: './painel-propriedades.html',
  styleUrl: './painel-propriedades.scss',
})
export class PainelPropriedades {
  readonly estado = input.required<EstadoEditor>();
  readonly fontes = input<FonteDisponivel[]>([]);
  readonly paleta = input<string[]>([]);
  readonly variaveis = input<VariavelEmail[]>([]);
  readonly molduras = input<MolduraDisponivel[]>([]);
  /** Modo conteudo: so troca textos (celular ou template "so conteudo"). */
  readonly soConteudo = input(false);

  readonly escolherImagem = output<'elemento' | 'fundo'>();
  readonly enviarPdfFundo = output<void>();
  readonly enviarFonte = output<void>();

  protected readonly operadores = OPERADORES;
  protected readonly validacao = '{{certificado.urlValidacao}}';
  protected readonly exemploVariavel = '{{participante.nome}}';
  protected readonly logotipos = LOGOTIPOS;
  protected readonly rotuloTipo = ROTULO_TIPO;
  protected readonly rotulo = rotulo;
  private readonly areaTexto = viewChild<ElementRef<HTMLTextAreaElement>>('areaTexto');

  protected readonly sel = computed(() => this.estado().selecionados());
  protected readonly um = computed(() => (this.sel().length === 1 ? this.sel()[0] : null));
  /** Tipo comum dos selecionados (para editar o estilo de varios de uma vez). */
  protected readonly tipo = computed(() => {
    const s = this.sel();
    return s.length && s.every((e) => e.tipo === s[0].tipo) ? s[0].tipo : null;
  });
  /** Primeiro selecionado: de onde vem o valor mostrado nos campos. */
  protected readonly e = computed<ElementoCertificado | null>(() => this.sel()[0] ?? null);
  protected readonly p = computed<Props>(() => (this.e()?.props ?? {}) as unknown as Props);
  protected readonly comTexto = computed(() =>
    ['texto', 'assinatura', 'assinaturas', 'programacao'].includes(this.tipo() ?? ''),
  );
  protected readonly familias = computed(() => {
    const enviadas = [
      ...new Set(
        this.fontes()
          .filter((f) => !f.sistema)
          .map((f) => f.familia),
      ),
    ];
    return [
      ...FONTES_CERTIFICADO.map((f) => ({ familia: f.familia, enviada: false })),
      ...enviadas.map((familia) => ({ familia, enviada: true })),
    ];
  });
  protected readonly pesos = computed(() => {
    const fam = String(this.p()['fonte'] ?? '');
    const doCatalogo = FONTES_CERTIFICADO.find((f) => f.familia === fam);
    const lista = doCatalogo
      ? doCatalogo.arquivos.filter((a) => a.estilo === 'normal').map((a) => a.peso)
      : this.fontes()
          .filter((f) => f.familia === fam && f.estilo === 'normal')
          .map((f) => String(f.peso));
    return [...new Set(lista.length ? lista : ['400'])].map((v) => ({
      valor: Number(v),
      rotulo: PESOS[v] ?? v,
    }));
  });
  protected readonly grupos = computed(() => {
    const m = new Map<string, VariavelEmail[]>();
    for (const v of this.variaveis()) {
      if (v.bruta || v.tipo === 'IMAGEM') continue;
      const g = v.grupo ?? 'Outras';
      m.set(g, [...(m.get(g) ?? []), v]);
    }
    return [...m.entries()].map(([grupo, lista]) => ({ grupo, lista }));
  });
  protected readonly variaveisRegra = computed(() =>
    this.variaveis().filter((v) => !v.bruta && v.tipo !== 'IMAGEM'),
  );

  protected readonly fundo = computed<FundoPagina>(() => this.estado().pagina().fundo);
  protected readonly paginas = computed(() => this.estado().design().paginas.length);
  protected readonly orientacao = computed(() => this.estado().design().pagina.orientacao);

  /** Valor de `props` como texto (para os campos). */
  protected s(nome: string, padrao = ''): string {
    const v = this.p()[nome];
    return v === undefined || v === null ? padrao : String(v);
  }

  protected b(nome: string, padrao = false): boolean {
    const v = this.p()[nome];
    return v === undefined || v === null ? padrao : !!v;
  }

  // ---------- alteracoes ----------

  /** Muda um campo da raiz do elemento (x, y, nome...) em todos os selecionados. */
  protected campo(nome: string, valor: unknown, agrupar = true): void {
    this.estado().atualizarSelecionados(
      (e) => {
        const alvo = e as unknown as Props;
        if (valor === null || valor === undefined || valor === '') delete alvo[nome];
        else alvo[nome] = valor;
      },
      agrupar ? `campo:${nome}` : undefined,
    );
  }

  protected numero(nome: string, v: string, min: number, max: number): void {
    const n = Number(String(v).replace(',', '.'));
    if (!Number.isFinite(n)) return;
    this.campo(nome, Math.min(max, Math.max(min, Math.round(n * 100) / 100)));
  }

  /** Muda uma propriedade de `props` em todos os selecionados. */
  protected prop(nome: string, valor: unknown, agrupar = true): void {
    this.estado().atualizarSelecionados(
      (e) => {
        const p = e.props as unknown as Props;
        if (valor === null || valor === undefined || valor === '') delete p[nome];
        else p[nome] = valor;
      },
      agrupar ? `prop:${nome}` : undefined,
    );
  }

  protected propNumero(nome: string, v: string, min: number, max: number, vazio = false): void {
    if (vazio && String(v).trim() === '') {
      this.prop(nome, null);
      return;
    }
    const n = Number(String(v).replace(',', '.'));
    if (!Number.isFinite(n)) return;
    this.prop(nome, Math.min(max, Math.max(min, Math.round(n * 100) / 100)));
  }

  protected trocarFonte(familia: string): void {
    this.estado().atualizarSelecionados((e) => {
      const p = e.props as unknown as Props;
      p['fonte'] = familia;
      // peso que a fonte nova nao tem volta ao normal
      const doCatalogo = FONTES_CERTIFICADO.find((f) => f.familia === familia);
      const pesos = doCatalogo
        ? doCatalogo.arquivos.map((a) => Number(a.peso))
        : this.fontes()
            .filter((f) => f.familia === familia)
            .map((f) => f.peso);
      if (p['peso'] && pesos.length && !pesos.includes(Number(p['peso']))) delete p['peso'];
    });
  }

  protected texto(v: string): void {
    this.prop('texto', v);
  }

  /** Negrito, italico ou sublinhado na parte selecionada do texto (ou em tudo, sem selecao). */
  protected marcar(tag: 'b' | 'i' | 'u'): void {
    const ta = this.areaTexto()?.nativeElement;
    if (!ta) return;
    const v = ta.value;
    let ini = ta.selectionStart;
    let fim = ta.selectionEnd;
    if (ini === fim) {
      ini = 0;
      fim = v.length;
    }
    const trecho = v.slice(ini, fim);
    const aberta = `<${tag}>`;
    const fechada = `</${tag}>`;
    let novo: string;
    if (trecho.startsWith(aberta) && trecho.endsWith(fechada)) {
      novo = v.slice(0, ini) + trecho.slice(aberta.length, -fechada.length) + v.slice(fim);
    } else {
      novo = v.slice(0, ini) + aberta + trecho + fechada + v.slice(fim);
    }
    this.prop('texto', novo, false);
    queueMicrotask(() => {
      ta.focus();
      ta.setSelectionRange(ini, ini + (novo.length - v.length) + trecho.length);
    });
  }

  protected inserirVariavel(nome: string): void {
    const ta = this.areaTexto()?.nativeElement;
    const atual = String(this.p()['texto'] ?? '');
    const pos = ta ? ta.selectionStart : atual.length;
    const fim = ta ? ta.selectionEnd : atual.length;
    const ins = `{{${nome}}}`;
    this.prop('texto', atual.slice(0, pos) + ins + atual.slice(fim), false);
    queueMicrotask(() => {
      ta?.focus();
      ta?.setSelectionRange(pos + ins.length, pos + ins.length);
    });
  }

  /** Coloca o cursor no texto (duplo clique no elemento). */
  focarTexto(): void {
    queueMicrotask(() => {
      const ta = this.areaTexto()?.nativeElement;
      ta?.focus();
      ta?.select();
    });
  }

  protected regraLigada(ligar: boolean): void {
    this.estado().atualizarSelecionados((e) => {
      delete e.condicao;
      if (ligar) e.regra = { variavel: 'participante.oab', operador: 'preenchido' };
      else delete e.regra;
    });
  }

  protected regra(campo: keyof RegraElemento, valor: string): void {
    this.estado().atualizarSelecionados((e) => {
      const r: RegraElemento = e.regra ?? { variavel: e.condicao ?? '', operador: 'preenchido' };
      delete e.condicao;
      (r as unknown as Props)[campo] = valor;
      if (r.operador === 'preenchido' || r.operador === 'vazio') delete r.valor;
      e.regra = r;
    }, `regra:${campo}`);
  }

  protected readonly regraAtual = computed<RegraElemento | null>(() => {
    const e = this.e();
    if (!e) return null;
    return e.regra ?? (e.condicao ? { variavel: e.condicao, operador: 'preenchido' } : null);
  });

  protected alinhar(como: Alinhamento): void {
    this.estado().alinhar(como);
  }

  // ---------- pagina ----------

  protected tipoFundo(tipo: FundoPagina['tipo']): void {
    if (tipo === 'imagem') {
      this.escolherImagem.emit('fundo');
      return;
    }
    if (tipo === 'pdf') {
      this.enviarPdfFundo.emit();
      return;
    }
    this.estado().alterar((d) => {
      const p = d.paginas[this.estado().paginaAtual()];
      const atual = p.fundo;
      const base =
        atual.tipo === 'cor' ? atual.cor : atual.tipo === 'degrade' ? atual.de : '#ffffff';
      p.fundo =
        tipo === 'cor'
          ? { tipo: 'cor', cor: base }
          : { tipo: 'degrade', de: base, para: '#e2e8f0', angulo: 135 };
    });
  }

  protected campoFundo(nome: string, valor: unknown): void {
    this.estado().alterar((d) => {
      const f = d.paginas[this.estado().paginaAtual()].fundo as unknown as Props;
      f[nome] = valor;
    }, `fundo:${nome}`);
  }

  protected numeroFundo(nome: string, v: string, min: number, max: number): void {
    const n = Number(v);
    if (Number.isFinite(n)) this.campoFundo(nome, Math.min(max, Math.max(min, n)));
  }

  protected nomeArquivo(ref: string): string {
    return ref.replace(/^arquivo:/, '').slice(0, 8) + '…';
  }
}
