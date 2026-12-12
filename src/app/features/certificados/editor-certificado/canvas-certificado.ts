import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DesignCertificado, ElementoCertificado } from '../render/design-certificado';
import { renderizarCertificado } from '../render/render-certificado';
import { EstadoEditor, rotulo } from './estado-editor';
import {
  Caixa,
  encaixar,
  envolvente,
  Guia,
  linhasDeReferencia,
  MARGEM_SEGURANCA,
} from './geometria';
import { RecursosEditor } from './recursos-editor';

/** px por mm a 100% (CSS: 96 px por polegada). */
export const MM = 96 / 25.4;
const PASSOS_ZOOM = [0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const PAD = 32;
const GRADE_MM = 5;

interface CaixaR extends Caixa {
  rotacao: number;
}

type Alca = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const SINAIS: Record<Alca, [number, number]> = {
  n: [0, -1],
  s: [0, 1],
  e: [1, 0],
  w: [-1, 0],
  ne: [1, -1],
  nw: [-1, -1],
  se: [1, 1],
  sw: [-1, 1],
};

interface Arraste {
  tipo: 'mover' | 'redimensionar' | 'girar' | 'selecionar';
  x0: number;
  y0: number;
  originais: Map<string, CaixaR>;
  alca?: Alca;
  moveu: boolean;
  somar?: boolean;
}

/**
 * Area de desenho do editor: a pagina desenhada pela funcao de render (a mesma do PDF) e, por cima, as caixas de
 * selecao, alcas, guias de encaixe, regua e grade. Arrastar mostra o resultado ao vivo e grava um passo so no
 * historico ao soltar.
 */
@Component({
  selector: 'app-canvas-certificado',
  imports: [MatIconModule],
  template: `
    <div class="viewport" #viewport (wheel)="roda($event)">
      <div
        class="palco"
        [style.width.px]="larguraPx() + 2 * pad"
        [style.height.px]="alturaPx() + 2 * pad"
      >
        @if (regua() && !somenteLeitura()) {
          <div
            class="regua h"
            aria-hidden="true"
            [style.left.px]="pad"
            [style.width.px]="larguraPx()"
            [style.background-size]="passoRegua() * k() + 'px 100%'"
          >
            @for (m of marcasH(); track m) {
              <span [style.left.px]="m * k()">{{ m }}</span>
            }
            @if (faixaSelecao(); as f) {
              <i class="faixa" [style.left.px]="f.x * k()" [style.width.px]="f.largura * k()"></i>
            }
          </div>
          <div
            class="regua v"
            aria-hidden="true"
            [style.top.px]="pad"
            [style.height.px]="alturaPx()"
            [style.background-size]="'100% ' + passoRegua() * k() + 'px'"
          >
            @for (m of marcasV(); track m) {
              <span [style.top.px]="m * k()">{{ m }}</span>
            }
            @if (faixaSelecao(); as f) {
              <i class="faixa" [style.top.px]="f.y * k()" [style.height.px]="f.altura * k()"></i>
            }
          </div>
        }
        <div
          class="folha"
          #folha
          [style.left.px]="pad"
          [style.top.px]="pad"
          [style.width.px]="larguraPx()"
          [style.height.px]="alturaPx()"
        >
          <div class="render" [style.transform]="'scale(' + zoomAtual() + ')'" aria-hidden="true">
            <div class="buffer" #bufA></div>
            <div class="buffer escondido" #bufB></div>
          </div>
          @if (!somenteLeitura()) {
            <div
              class="sobreposicao"
              [class.com-grade]="grade()"
              [style.background-size]="passoGrade() * k() + 'px ' + passoGrade() * k() + 'px'"
              (pointerdown)="inicioFundo($event)"
              (pointermove)="movendo($event)"
              (pointerup)="soltar($event)"
              (pointercancel)="soltar($event)"
              role="application"
              aria-label="Página do certificado. Use Tab para escolher um elemento e as setas para mover."
            >
              <div
                class="margem"
                [style.inset.px]="margem * k()"
                title="Margem de segurança (10 mm)"
              ></div>
              @for (c of caixas(); track c.id) {
                <div
                  class="caixa"
                  [class.selecionada]="selecionadosIds().has(c.id)"
                  [class.travada]="c.travado"
                  [class.regra]="ocultosPelaRegra().has(c.id)"
                  [style.left.px]="c.x * k()"
                  [style.top.px]="c.y * k()"
                  [style.width.px]="c.largura * k()"
                  [style.height.px]="Math.max(c.altura * k(), 6)"
                  [style.margin-top.px]="c.altura * k() < 6 ? -3 : 0"
                  [style.transform]="c.rotacao ? 'rotate(' + c.rotacao + 'deg)' : null"
                  role="button"
                  [attr.tabindex]="c.travado ? -1 : 0"
                  [attr.aria-label]="c.rotulo"
                  [attr.aria-pressed]="selecionadosIds().has(c.id)"
                  (pointerdown)="inicioElemento($event, c.id)"
                  (dblclick)="duploClique(c.id)"
                  (focus)="focou(c.id)"
                  (keydown.enter)="duploClique(c.id)"
                ></div>
              }
              @if (moldura(); as m) {
                <div
                  class="moldura-selecao"
                  [class.travada]="m.travado"
                  [style.left.px]="m.x * k()"
                  [style.top.px]="m.y * k()"
                  [style.width.px]="m.largura * k()"
                  [style.height.px]="m.altura * k()"
                  [style.transform]="m.rotacao ? 'rotate(' + m.rotacao + 'deg)' : null"
                >
                  @if (m.travado) {
                    <mat-icon class="cadeado" aria-hidden="true">lock</mat-icon>
                  } @else {
                    @for (a of m.alcas; track a) {
                      <span
                        class="alca"
                        [class]="'alca ' + a"
                        (pointerdown)="inicioAlca($event, a)"
                        aria-hidden="true"
                      ></span>
                    }
                    @if (m.girar) {
                      <span class="haste" aria-hidden="true"></span>
                      <span
                        class="girar"
                        (pointerdown)="inicioGirar($event)"
                        title="Girar (Shift: de 15 em 15 graus)"
                        aria-hidden="true"
                      ></span>
                    }
                  }
                </div>
              }
              @for (g of guias(); track $index) {
                <div
                  class="guia"
                  [class]="'guia ' + g.eixo"
                  [style.left.px]="g.eixo === 'v' ? g.pos * k() : null"
                  [style.top.px]="g.eixo === 'h' ? g.pos * k() : null"
                ></div>
              }
              @if (retangulo(); as r) {
                <div
                  class="retangulo"
                  [style.left.px]="r.x * k()"
                  [style.top.px]="r.y * k()"
                  [style.width.px]="r.largura * k()"
                  [style.height.px]="r.altura * k()"
                ></div>
              }
              @if (dica(); as d) {
                <div class="dica" [style.left.px]="d.x" [style.top.px]="d.y">{{ d.texto }}</div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-height: 0;
      min-width: 0;
      user-select: none;
      -webkit-user-select: none;
    }
    .viewport {
      position: relative;
      display: flex;
      width: 100%;
      height: 100%;
      overflow: auto;
      background: var(--nx-surface-muted, #f1f5f9);
      border-radius: 12px;
    }
    .palco {
      position: relative;
      margin: auto;
      flex-shrink: 0;
    }
    .folha {
      position: absolute;
      background: #fff;
      box-shadow:
        0 1px 3px rgb(15 23 42 / 0.12),
        0 8px 24px rgb(15 23 42 / 0.1);
    }
    .render {
      position: absolute;
      left: 0;
      top: 0;
      transform-origin: 0 0;
      pointer-events: none;
    }
    .buffer {
      position: absolute;
      left: 0;
      top: 0;
    }
    .buffer.escondido {
      visibility: hidden;
    }
    .sobreposicao {
      position: absolute;
      inset: 0;
      touch-action: none;
      outline: none;
    }
    .sobreposicao.com-grade {
      background-image:
        linear-gradient(to right, rgb(13 148 136 / 0.14) 1px, transparent 1px),
        linear-gradient(to bottom, rgb(13 148 136 / 0.14) 1px, transparent 1px);
    }
    .margem {
      position: absolute;
      border: 1px dashed rgb(148 163 184 / 0.55);
      pointer-events: none;
    }
    .caixa {
      position: absolute;
      box-sizing: border-box;
      cursor: move;
      transform-origin: 50% 50%;
      border: 1px solid transparent;
      outline: none;
    }
    .caixa:hover {
      border-color: rgb(13 148 136 / 0.55);
    }
    .caixa:focus-visible {
      border: 2px solid var(--nx-primary, #0d9488);
    }
    .caixa.travada {
      pointer-events: none;
    }
    .caixa.regra {
      background: repeating-linear-gradient(
        45deg,
        rgb(148 163 184 / 0.12) 0 6px,
        transparent 6px 12px
      );
    }
    .moldura-selecao {
      position: absolute;
      box-sizing: border-box;
      border: 1.5px solid var(--nx-primary, #0d9488);
      pointer-events: none;
      transform-origin: 50% 50%;
    }
    .moldura-selecao.travada {
      border-style: dashed;
      border-color: #64748b;
    }
    .cadeado {
      position: absolute;
      right: -10px;
      top: -10px;
      font-size: 16px;
      width: 20px;
      height: 20px;
      line-height: 20px;
      text-align: center;
      background: #fff;
      border-radius: 50%;
      color: #475569;
      box-shadow: 0 1px 3px rgb(0 0 0 / 0.2);
    }
    .alca {
      position: absolute;
      width: 10px;
      height: 10px;
      background: #fff;
      border: 1.5px solid var(--nx-primary, #0d9488);
      border-radius: 2px;
      pointer-events: auto;
      touch-action: none;
    }
    @media (pointer: coarse) {
      .alca {
        width: 18px;
        height: 18px;
      }
    }
    .alca.nw,
    .alca.w,
    .alca.sw {
      left: 0;
      translate: -50% 0;
    }
    .alca.ne,
    .alca.e,
    .alca.se {
      right: 0;
      translate: 50% 0;
    }
    .alca.n,
    .alca.s {
      left: 50%;
      translate: -50% 0;
    }
    .alca.nw,
    .alca.n,
    .alca.ne {
      top: 0;
      margin-top: -5px;
    }
    .alca.sw,
    .alca.s,
    .alca.se {
      bottom: 0;
      margin-bottom: -5px;
    }
    .alca.w,
    .alca.e {
      top: 50%;
      margin-top: -5px;
    }
    .alca.n,
    .alca.s {
      cursor: ns-resize;
    }
    .alca.e,
    .alca.w {
      cursor: ew-resize;
    }
    .alca.nw,
    .alca.se {
      cursor: nwse-resize;
    }
    .alca.ne,
    .alca.sw {
      cursor: nesw-resize;
    }
    .haste {
      position: absolute;
      left: 50%;
      top: -22px;
      height: 22px;
      border-left: 1.5px solid var(--nx-primary, #0d9488);
    }
    .girar {
      position: absolute;
      left: 50%;
      top: -32px;
      width: 12px;
      height: 12px;
      translate: -50% 0;
      border-radius: 50%;
      background: var(--nx-primary, #0d9488);
      border: 2px solid #fff;
      box-shadow: 0 0 0 1px var(--nx-primary, #0d9488);
      cursor: grab;
      pointer-events: auto;
      touch-action: none;
    }
    .guia {
      position: absolute;
      pointer-events: none;
      background: #e11d48;
    }
    .guia.v {
      top: 0;
      bottom: 0;
      width: 1px;
    }
    .guia.h {
      left: 0;
      right: 0;
      height: 1px;
    }
    .retangulo {
      position: absolute;
      border: 1px solid var(--nx-primary, #0d9488);
      background: rgb(13 148 136 / 0.08);
      pointer-events: none;
    }
    .dica {
      position: absolute;
      transform: translate(8px, 14px);
      background: #0f172a;
      color: #fff;
      font-size: 11px;
      padding: 2px 6px;
      border-radius: 4px;
      pointer-events: none;
      white-space: nowrap;
    }
    .regua {
      position: absolute;
      font-size: 9px;
      color: #64748b;
      user-select: none;
      overflow: hidden;
    }
    .regua.h {
      top: 10px;
      height: 18px;
      background-image: linear-gradient(to right, #94a3b8 1px, transparent 1px);
      background-repeat: repeat-x;
      background-position: 0 100%;
      background-size: 10px 6px;
      border-bottom: 1px solid #cbd5e1;
    }
    .regua.v {
      left: 10px;
      width: 18px;
      background-image: linear-gradient(to bottom, #94a3b8 1px, transparent 1px);
      background-repeat: repeat-y;
      background-position: 100% 0;
      border-right: 1px solid #cbd5e1;
    }
    .regua span {
      position: absolute;
    }
    .regua.h span {
      top: 0;
      transform: translateX(2px);
    }
    .regua.v span {
      left: 0;
      transform: translateY(2px);
      writing-mode: vertical-rl;
      rotate: 180deg;
    }
    .regua .faixa {
      position: absolute;
      background: rgb(13 148 136 / 0.22);
    }
    .regua.h .faixa {
      top: 0;
      bottom: 0;
    }
    .regua.v .faixa {
      left: 0;
      right: 0;
    }
  `,
})
export class CanvasCertificado {
  readonly estado = input.required<EstadoEditor>();
  /** Design ja com os dados de exemplo (o que se ve). */
  readonly desenho = input.required<DesignCertificado>();
  readonly ocultosPelaRegra = input<Set<string>>(new Set());
  readonly recursos = input.required<RecursosEditor>();
  readonly urlFontes = input.required<string>();
  readonly grade = input(false);
  readonly regua = input(true);
  readonly encaixe = input(true);
  /** Celular: so mostra (sem caixas nem alcas). */
  readonly somenteLeitura = input(false);

  readonly editarTexto = output<string>();
  /** Textos que nao couberam na pagina desenhada. */
  readonly naoCabem = output<string[]>();
  /** Zoom atual (1 = tamanho real), para a barra de ferramentas. */
  readonly zoomMudou = output<number>();

  protected readonly Math = Math;
  protected readonly pad = PAD;
  protected readonly margem = MARGEM_SEGURANCA;

  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly folha = viewChild<ElementRef<HTMLElement>>('folha');
  private readonly bufA = viewChild.required<ElementRef<HTMLElement>>('bufA');
  private readonly bufB = viewChild.required<ElementRef<HTMLElement>>('bufB');

  private readonly tamanhoViewport = signal({ w: 900, h: 600 });
  readonly zoomManual = signal<number | null>(null);
  readonly zoomAjuste = computed(() => {
    const { largura, altura } = this.desenho().pagina;
    const { w, h } = this.tamanhoViewport();
    return Math.max(0.1, Math.min((w - 2 * PAD) / (largura * MM), (h - 2 * PAD) / (altura * MM)));
  });
  readonly zoomAtual = computed(() => this.zoomManual() ?? this.zoomAjuste());
  /** px por mm na tela. */
  protected readonly k = computed(() => this.zoomAtual() * MM);
  protected readonly larguraPx = computed(() => this.desenho().pagina.largura * this.k());
  protected readonly alturaPx = computed(() => this.desenho().pagina.altura * this.k());

  private readonly rascunho = signal<Record<string, CaixaR> | null>(null);
  protected readonly guias = signal<Guia[]>([]);
  protected readonly retangulo = signal<Caixa | null>(null);
  protected readonly dica = signal<{ x: number; y: number; texto: string } | null>(null);
  private arraste: Arraste | null = null;

  protected readonly selecionadosIds = computed(() => new Set(this.estado().selecao()));

  protected readonly caixas = computed(() => {
    const r = this.rascunho();
    return this.estado()
      .pagina()
      .elementos.filter((e) => !e.oculto)
      .map((e) => {
        const c = r?.[e.id];
        return {
          id: e.id,
          x: c?.x ?? e.x,
          y: c?.y ?? e.y,
          largura: c?.largura ?? e.largura,
          altura: c?.altura ?? e.altura,
          rotacao: c?.rotacao ?? e.rotacao ?? 0,
          travado: !!e.travado,
          rotulo: `${rotulo(e)}${e.travado ? ' (travado)' : ''}`,
        };
      });
  });

  /** Moldura de selecao: um elemento (com rotacao) ou a caixa que envolve varios. */
  protected readonly moldura = computed(() => {
    const ids = this.selecionadosIds();
    const sel = this.caixas().filter((c) => ids.has(c.id));
    if (!sel.length) return null;
    if (sel.length === 1) {
      const c = sel[0];
      const e = this.estado()
        .pagina()
        .elementos.find((x) => x.id === c.id);
      const linha = e?.tipo === 'forma' && e.props.forma === 'linha';
      return {
        ...c,
        altura: linha ? 0 : c.altura,
        alcas: (linha ? ['e', 'w'] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) as Alca[],
        girar: !linha,
      };
    }
    const env = envolvente(sel);
    return {
      ...env,
      rotacao: 0,
      travado: sel.every((c) => c.travado),
      alcas: ['nw', 'ne', 'se', 'sw'] as Alca[],
      girar: false,
    };
  });

  protected readonly faixaSelecao = computed(() => {
    const m = this.moldura();
    return m ? { x: m.x, y: m.y, largura: m.largura, altura: Math.max(m.altura, 0.5) } : null;
  });

  protected readonly passoRegua = computed(() => (this.k() < 1.6 ? 10 : 5));
  protected readonly passoGrade = computed(() =>
    GRADE_MM * this.k() < 8 ? GRADE_MM * 2 : GRADE_MM,
  );
  private readonly passoRotulo = computed(() => {
    const k = this.k();
    return k < 1.2 ? 50 : k < 2.5 ? 20 : 10;
  });
  protected readonly marcasH = computed(() =>
    marcas(this.desenho().pagina.largura, this.passoRotulo()),
  );
  protected readonly marcasV = computed(() =>
    marcas(this.desenho().pagina.altura, this.passoRotulo()),
  );

  private seq = 0;
  private agendado = false;
  private visivel: 'A' | 'B' = 'A';

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const vp = this.viewport().nativeElement;
      const ro = new ResizeObserver(() =>
        this.tamanhoViewport.set({ w: vp.clientWidth, h: vp.clientHeight }),
      );
      ro.observe(vp);
      this.tamanhoViewport.set({ w: vp.clientWidth, h: vp.clientHeight });
      destroy.onDestroy(() => ro.disconnect());
    });
    effect(() => {
      const z = this.zoomAtual();
      untracked(() => this.zoomMudou.emit(z));
    });
    effect(() => {
      this.desenho();
      this.estado().paginaAtual();
      this.rascunho();
      this.ocultosPelaRegra();
      this.recursos().versao();
      untracked(() => this.agendar());
    });
  }

  // ---------- zoom ----------

  ajustar(): void {
    this.zoomManual.set(null);
  }

  definirZoom(z: number): void {
    this.zoomManual.set(Math.max(0.2, Math.min(4, z)));
  }

  zoomMais(): void {
    const z = this.zoomAtual();
    this.definirZoom(PASSOS_ZOOM.find((p) => p > z + 0.001) ?? 4);
  }

  zoomMenos(): void {
    const z = this.zoomAtual();
    this.definirZoom([...PASSOS_ZOOM].reverse().find((p) => p < z - 0.001) ?? 0.25);
  }

  protected roda(ev: WheelEvent): void {
    if (!ev.ctrlKey && !ev.metaKey) return;
    ev.preventDefault();
    if (ev.deltaY < 0) this.zoomMais();
    else this.zoomMenos();
  }

  // ---------- desenho ----------

  private agendar(): void {
    if (this.agendado) return;
    this.agendado = true;
    requestAnimationFrame(() => {
      this.agendado = false;
      void this.desenhar();
    });
  }

  private async desenhar(): Promise<void> {
    const seq = ++this.seq;
    const d = this.desenho();
    const i = Math.min(this.estado().paginaAtual(), d.paginas.length - 1);
    const r = this.rascunho();
    const ocultos = this.ocultosPelaRegra();
    const pagina = {
      ...d.paginas[i],
      elementos: d.paginas[i].elementos.map((e) => {
        const c = r?.[e.id];
        let n: ElementoCertificado = c ? { ...e, ...c } : e;
        if (ocultos.has(e.id)) n = { ...n, opacidade: (n.opacidade ?? 1) * 0.3 };
        return n;
      }),
    };
    const alvo = (this.visivel === 'A' ? this.bufB() : this.bufA()).nativeElement;
    try {
      const res = await renderizarCertificado({ ...d, paginas: [pagina] }, alvo, {
        urlFontes: this.urlFontes(),
        recurso: this.recursos().url,
        modo: 'editor',
      });
      if (seq !== this.seq) return;
      const atual = (this.visivel === 'A' ? this.bufA() : this.bufB()).nativeElement;
      alvo.classList.remove('escondido');
      atual.classList.add('escondido');
      this.visivel = this.visivel === 'A' ? 'B' : 'A';
      if (!r) this.naoCabem.emit(res.naoCabem);
    } catch (e) {
      console.error('Falha ao desenhar o certificado', e);
    }
  }

  // ---------- interacao ----------

  private pontoMm(ev: PointerEvent): { x: number; y: number } {
    const rect = this.folha()!.nativeElement.getBoundingClientRect();
    return { x: (ev.clientX - rect.left) / this.k(), y: (ev.clientY - rect.top) / this.k() };
  }

  private originaisSelecionados(): Map<string, CaixaR> {
    const ids = this.selecionadosIds();
    const m = new Map<string, CaixaR>();
    for (const e of this.estado().pagina().elementos) {
      if (ids.has(e.id) && !e.travado && !e.oculto) {
        m.set(e.id, {
          x: e.x,
          y: e.y,
          largura: e.largura,
          altura: e.altura,
          rotacao: e.rotacao ?? 0,
        });
      }
    }
    return m;
  }

  private capturar(ev: PointerEvent): void {
    // sem selecao de texto nem arrastar nativo do navegador (que cancela o ponteiro no meio do gesto)
    ev.preventDefault();
    (ev.currentTarget as HTMLElement).closest('.sobreposicao')?.setPointerCapture?.(ev.pointerId);
  }

  protected inicioFundo(ev: PointerEvent): void {
    if (ev.button !== 0 || ev.target !== ev.currentTarget) return;
    const p = this.pontoMm(ev);
    this.arraste = {
      tipo: 'selecionar',
      x0: p.x,
      y0: p.y,
      originais: new Map(),
      moveu: false,
      somar: ev.shiftKey || ev.ctrlKey || ev.metaKey,
    };
    this.capturar(ev);
  }

  protected inicioElemento(ev: PointerEvent, id: string): void {
    if (ev.button !== 0) return;
    ev.stopPropagation();
    const estado = this.estado();
    if (ev.shiftKey || ev.ctrlKey || ev.metaKey) {
      estado.selecionar(id, true);
      return;
    }
    if (!estado.selecao().includes(id)) estado.selecionar(id);
    const p = this.pontoMm(ev);
    this.arraste = {
      tipo: 'mover',
      x0: p.x,
      y0: p.y,
      originais: this.originaisSelecionados(),
      moveu: false,
    };
    this.capturar(ev);
  }

  protected inicioAlca(ev: PointerEvent, alca: Alca): void {
    if (ev.button !== 0) return;
    ev.stopPropagation();
    const p = this.pontoMm(ev);
    this.arraste = {
      tipo: 'redimensionar',
      x0: p.x,
      y0: p.y,
      originais: this.originaisSelecionados(),
      alca,
      moveu: false,
    };
    this.capturar(ev);
  }

  protected inicioGirar(ev: PointerEvent): void {
    if (ev.button !== 0) return;
    ev.stopPropagation();
    const p = this.pontoMm(ev);
    this.arraste = {
      tipo: 'girar',
      x0: p.x,
      y0: p.y,
      originais: this.originaisSelecionados(),
      moveu: false,
    };
    this.capturar(ev);
  }

  protected movendo(ev: PointerEvent): void {
    const a = this.arraste;
    if (!a) return;
    const p = this.pontoMm(ev);
    const dx = p.x - a.x0;
    const dy = p.y - a.y0;
    if (!a.moveu && Math.hypot(dx, dy) * this.k() < 3) return;
    a.moveu = true;
    const semEncaixe = ev.altKey || !this.encaixe();
    const ponto = this.pontoTela(ev);
    switch (a.tipo) {
      case 'selecionar':
        this.retangulo.set({
          x: Math.min(a.x0, p.x),
          y: Math.min(a.y0, p.y),
          largura: Math.abs(dx),
          altura: Math.abs(dy),
        });
        break;
      case 'mover':
        this.mover(a, dx, dy, semEncaixe, ponto);
        break;
      case 'redimensionar':
        this.redimensionar(a, dx, dy, ev.shiftKey, semEncaixe, ponto);
        break;
      case 'girar':
        this.girar(a, p, ev.shiftKey, ponto);
        break;
    }
  }

  private pontoTela(ev: PointerEvent): { x: number; y: number } {
    const rect = this.folha()!.nativeElement.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  private linhas(excluir: Set<string>) {
    const outros = this.estado()
      .pagina()
      .elementos.filter((e) => !excluir.has(e.id) && !e.oculto && e.tipo !== 'moldura');
    return linhasDeReferencia(this.desenho().pagina, outros);
  }

  private mover(
    a: Arraste,
    dx: number,
    dy: number,
    semEncaixe: boolean,
    tela: { x: number; y: number },
  ) {
    if (!a.originais.size) return;
    const env0 = envolvente([...a.originais.values()]);
    let movida = { ...env0, x: env0.x + dx, y: env0.y + dy };
    let guias: Guia[] = [];
    if (!semEncaixe) {
      const r = encaixar(movida, this.linhas(new Set(a.originais.keys())), 6 / this.k());
      guias = r.guias;
      movida = r.caixa;
      if (this.grade()) {
        if (!guias.some((g) => g.eixo === 'v'))
          movida.x = Math.round(movida.x / GRADE_MM) * GRADE_MM;
        if (!guias.some((g) => g.eixo === 'h'))
          movida.y = Math.round(movida.y / GRADE_MM) * GRADE_MM;
      }
    }
    const ddx = movida.x - env0.x;
    const ddy = movida.y - env0.y;
    const r: Record<string, CaixaR> = {};
    for (const [id, c] of a.originais) r[id] = { ...c, x: c.x + ddx, y: c.y + ddy };
    this.rascunho.set(r);
    this.guias.set(guias);
    this.dica.set({ ...tela, texto: `x ${fmt(movida.x)}  y ${fmt(movida.y)} mm` });
  }

  private redimensionar(
    a: Arraste,
    dx: number,
    dy: number,
    proporcional: boolean,
    semEncaixe: boolean,
    tela: { x: number; y: number },
  ) {
    const [sx, sy] = SINAIS[a.alca!];
    const r: Record<string, CaixaR> = {};
    if (a.originais.size === 1) {
      const [[id, c]] = [...a.originais];
      const rad = (c.rotacao * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      // deslocamento no eixo do proprio elemento (que pode estar girado)
      let lx = dx * cos + dy * sin;
      let ly = -dx * sin + dy * cos;
      if (!c.rotacao && !semEncaixe) {
        const lin = this.linhas(new Set([id]));
        const lim = 6 / this.k();
        const guias: Guia[] = [];
        if (sx) {
          const borda = sx > 0 ? c.x + c.largura + lx : c.x + lx;
          const alvo = maisProxima(borda, lin.v, lim);
          if (alvo !== null) {
            lx += alvo - borda;
            guias.push({ eixo: 'v', pos: alvo });
          }
        }
        if (sy) {
          const borda = sy > 0 ? c.y + c.altura + ly : c.y + ly;
          const alvo = maisProxima(borda, lin.h, lim);
          if (alvo !== null) {
            ly += alvo - borda;
            guias.push({ eixo: 'h', pos: alvo });
          }
        }
        this.guias.set(guias);
      }
      let w = Math.max(2, c.largura + sx * lx);
      let h = c.altura === 0 ? 0 : Math.max(2, c.altura + sy * ly);
      if (proporcional && sx && sy && c.altura > 0) {
        const f = Math.max(w / c.largura, h / c.altura);
        w = c.largura * f;
        h = c.altura * f;
      }
      // o lado oposto a alca fica parado: o centro anda metade da mudanca, no eixo do elemento
      const ux = (sx * (w - c.largura)) / 2;
      const uy = (sy * (h - c.altura)) / 2;
      const cx = c.x + c.largura / 2 + ux * cos - uy * sin;
      const cy = c.y + c.altura / 2 + ux * sin + uy * cos;
      r[id] = { ...c, largura: w, altura: h, x: cx - w / 2, y: cy - h / 2 };
      this.dica.set({ ...tela, texto: `${fmt(w)} × ${fmt(h)} mm` });
    } else {
      const env = envolvente([...a.originais.values()]);
      const ax = sx > 0 ? env.x : env.x + env.largura;
      const ay = sy > 0 ? env.y : env.y + env.altura;
      let fx = Math.max(0.05, (env.largura + sx * dx) / env.largura);
      let fy = Math.max(0.05, (env.altura + sy * dy) / env.altura);
      if (proporcional) fx = fy = Math.max(fx, fy);
      for (const [id, c] of a.originais) {
        r[id] = {
          ...c,
          x: ax + (c.x - ax) * fx,
          y: ay + (c.y - ay) * fy,
          largura: c.largura * fx,
          altura: c.altura * fy,
        };
      }
      this.dica.set({ ...tela, texto: `${fmt(env.largura * fx)} × ${fmt(env.altura * fy)} mm` });
    }
    this.rascunho.set(r);
  }

  private girar(
    a: Arraste,
    p: { x: number; y: number },
    passo15: boolean,
    tela: { x: number; y: number },
  ) {
    if (a.originais.size !== 1) return;
    const [[id, c]] = [...a.originais];
    const cx = c.x + c.largura / 2;
    const cy = c.y + c.altura / 2;
    let ang = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
    if (passo15) ang = Math.round(ang / 15) * 15;
    else if (Math.abs(((ang % 90) + 90) % 90) < 3 || Math.abs(((ang % 90) + 90) % 90) > 87) {
      ang = Math.round(ang / 90) * 90;
    }
    ang = ((((ang + 180) % 360) + 360) % 360) - 180;
    this.rascunho.set({ [id]: { ...c, rotacao: ang } });
    this.dica.set({ ...tela, texto: `${Math.round(ang)}°` });
  }

  protected soltar(ev: PointerEvent): void {
    const a = this.arraste;
    this.arraste = null;
    if (!a) return;
    const estado = this.estado();
    if (a.tipo === 'selecionar') {
      const r = this.retangulo();
      this.retangulo.set(null);
      if (!a.moveu || !r) {
        if (!a.somar) estado.selecionar(null);
        return;
      }
      const dentro = estado
        .pagina()
        .elementos.filter((e) => !e.oculto && !e.travado && intersecta(e, r))
        .map((e) => e.id);
      estado.selecao.set(a.somar ? [...new Set([...estado.selecao(), ...dentro])] : dentro);
      return;
    }
    const r = this.rascunho();
    this.guias.set([]);
    this.dica.set(null);
    if (a.moveu && r) {
      estado.aplicarCaixas(r);
    }
    this.rascunho.set(null);
    void ev;
  }

  protected duploClique(id: string): void {
    const e = this.estado()
      .pagina()
      .elementos.find((x) => x.id === id);
    if (e?.tipo === 'texto') this.editarTexto.emit(id);
  }

  protected focou(id: string): void {
    if (!this.selecionadosIds().has(id)) this.estado().selecionar(id);
  }
}

function marcas(total: number, passo: number): number[] {
  const r: number[] = [];
  for (let m = 0; m < total - passo / 3; m += passo) r.push(m);
  return r;
}

function maisProxima(v: number, linhas: number[], limite: number): number | null {
  let melhor: number | null = null;
  for (const l of linhas) {
    if (Math.abs(l - v) <= limite && (melhor === null || Math.abs(l - v) < Math.abs(melhor - v)))
      melhor = l;
  }
  return melhor;
}

function intersecta(a: Caixa, b: Caixa): boolean {
  return (
    a.x < b.x + b.largura &&
    a.x + a.largura > b.x &&
    a.y < b.y + b.altura &&
    a.y + Math.max(a.altura, 0.5) > b.y
  );
}

function fmt(v: number): string {
  return v.toFixed(1).replace('.', ',');
}
