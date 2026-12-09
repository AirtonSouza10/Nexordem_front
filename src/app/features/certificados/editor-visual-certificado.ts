import { CdkDrag, CdkDragEnd } from '@angular/cdk/drag-drop';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { NgStyle } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  CampoPosicionado,
  OrientacaoCertificado,
  TipoCampo,
} from '../../core/models/certificados.models';
import { VariavelEmail } from '../../core/models/emails.models';
import { LogotiposEfetivos } from '../../core/models/logotipos.models';
import {
  alturaDoLogotipo,
  alturaEmPercentual,
  comExemplos,
  emPercentual,
  larguraEmPontos,
  NOME_TIPO_CAMPO,
  novoCampo,
  OpcaoLogotipo,
  opcoesLogotipo,
  proporcao,
} from './campos-certificado';

const FAMILIA: Record<CampoPosicionado['fonte'], string> = {
  SERIF: "'Times New Roman', Times, serif",
  SANS: 'Helvetica, Arial, sans-serif',
  MONO: "'Courier New', Courier, monospace",
};

/** Blocos que nao cabem num campo de texto (tem campo proprio ou sao do verso). */
const FORA_DO_TEXTO = [
  'certificado.qrcode',
  'assinaturas',
  'evento.programacao',
  'unidade.logo',
  'unidade.logoFundoEscuro',
  'unidade.simbolo',
  'unidade.logoMonocromatico',
  'sistema.logo',
  'evento.parceiros',
];

/**
 * Pagina com o fundo e os campos posicionados: arrasta para mover, puxa o canto para redimensionar e
 * ajusta fonte, tamanho, cor e alinhamento no painel ao lado.
 */
@Component({
  selector: 'app-editor-visual-certificado',
  imports: [
    CdkDrag,
    NgStyle,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  templateUrl: './editor-visual-certificado.html',
  styleUrl: './editor-visual-certificado.scss',
})
export class EditorVisualCertificado {
  readonly orientacao = input.required<OrientacaoCertificado>();
  readonly fundoUrl = input<string | null>(null);
  readonly variaveis = input<VariavelEmail[]>([]);
  /** Logotipos da unidade do modelo (para mostrar e escolher no campo Logotipo). */
  readonly logotipos = input<LogotiposEfetivos | null>(null);
  readonly desabilitado = input(false);
  readonly campos = model<CampoPosicionado[]>([]);

  protected readonly nomeTipo = NOME_TIPO_CAMPO;
  protected readonly selecionado = signal<number | null>(null);
  protected readonly larguraPagina = signal(0);
  private readonly pagina = viewChild.required<ElementRef<HTMLElement>>('pagina');

  protected readonly variaveisDeTexto = computed(() =>
    this.variaveis().filter((v) => !FORA_DO_TEXTO.includes(v.nome)),
  );
  private readonly exemplos = computed(() => {
    const r: Record<string, string> = {};
    for (const v of this.variaveis()) r[v.nome] = v.exemplo ?? '';
    r['certificado.texto'] =
      'participou do evento “Seminário de Direito Digital”, promovido pela Subseção de Ceilândia, realizado de 7 a 9 de dezembro de 2026, com carga horária de 12 horas.';
    return r;
  });
  protected readonly opcoesLogotipo = computed(() => opcoesLogotipo(this.logotipos()));
  protected readonly proporcaoPagina = computed(() => proporcao(this.orientacao()));
  /** Pixels por ponto na pagina como esta na tela. */
  private readonly escala = computed(
    () => this.larguraPagina() / larguraEmPontos(this.orientacao()),
  );
  protected readonly campo = computed(() => {
    const i = this.selecionado();
    return i == null ? null : (this.campos()[i] ?? null);
  });

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.pagina().nativeElement;
      const obs = new ResizeObserver(() => this.larguraPagina.set(el.clientWidth));
      obs.observe(el);
      this.larguraPagina.set(el.clientWidth);
      destroy.onDestroy(() => obs.disconnect());
    });
  }

  protected texto(c: CampoPosicionado): string {
    return comExemplos(c.conteudo, this.exemplos());
  }

  /** Opcao do campo Logotipo (chave desconhecida, ex.: parceiro removido: sem imagens). */
  protected opcao(c: CampoPosicionado): OpcaoLogotipo {
    return (
      this.opcoesLogotipo().find((o) => o.chave === c.conteudo) ?? {
        chave: c.conteudo ?? '',
        rotulo: 'Logotipo não encontrado',
        imagens: [],
      }
    );
  }

  /** Proporcao (largura/altura) da imagem do campo, se conhecida e unica. */
  private proporcaoLogo(c: CampoPosicionado): number | null {
    const imgs = this.opcao(c).imagens;
    return imgs.length === 1 ? imgs[0].proporcao : null;
  }

  /** Deixa a caixa com a proporcao do logotipo (ele passa a ocupar a caixa toda). */
  protected ajustarProporcao(): void {
    const c = this.campo();
    const p = c && this.proporcaoLogo(c);
    if (c && p)
      this.alterarSelecionado({ altura: alturaDoLogotipo(c.largura, p, this.orientacao()) });
  }

  protected trocarLogotipo(chave: string): void {
    const c = this.campo();
    if (!c) return;
    this.alterarSelecionado({ conteudo: chave });
    const p = this.proporcaoLogo({ ...c, conteudo: chave });
    if (p) this.alterarSelecionado({ altura: alturaDoLogotipo(c.largura, p, this.orientacao()) });
  }

  protected estilo(c: CampoPosicionado): Record<string, string> {
    const e: Record<string, string> = {
      left: `${c.x}%`,
      top: `${c.y}%`,
      width: `${c.largura}%`,
    };
    if (c.tipo !== 'TEXTO') e['height'] = `${alturaEmPercentual(c, this.orientacao())}%`;
    if (c.tipo === 'TEXTO' || c.tipo === 'ASSINATURAS') {
      e['font-family'] = FAMILIA[c.fonte];
      e['font-size'] = `${c.tamanho * this.escala()}px`;
      e['color'] = c.cor;
      e['font-weight'] = c.negrito ? '700' : '400';
      e['font-style'] = c.italico ? 'italic' : 'normal';
      e['text-align'] =
        c.alinhamento === 'CENTRO' ? 'center' : c.alinhamento === 'DIREITA' ? 'right' : 'left';
    }
    if (c.tipo === 'LOGOTIPO') {
      e['justify-content'] =
        c.alinhamento === 'ESQUERDA'
          ? 'flex-start'
          : c.alinhamento === 'DIREITA'
            ? 'flex-end'
            : 'center';
    }
    return e;
  }

  protected selecionar(i: number | null, ev?: Event): void {
    ev?.stopPropagation();
    this.selecionado.set(i);
  }

  /** Ao soltar, guarda a nova posicao em % e devolve o elemento ao lugar (o left/top passa a valer). */
  protected soltou(i: number, ev: CdkDragEnd): void {
    const pagina = this.pagina().nativeElement.getBoundingClientRect();
    const caixa = ev.source.element.nativeElement.getBoundingClientRect();
    const c = this.campos()[i];
    const x = emPercentual(
      caixa.left - pagina.left,
      pagina.width,
      0,
      100 - Math.min(c.largura, 100),
    );
    const y = emPercentual(caixa.top - pagina.top, pagina.height);
    ev.source.reset();
    this.alterar(i, { x, y });
    this.selecionado.set(i);
  }

  /** Puxador do canto: muda a largura (e a altura das assinaturas). */
  protected redimensionar(i: number, ev: PointerEvent): void {
    if (this.desabilitado()) return;
    ev.preventDefault();
    ev.stopPropagation();
    const alca = ev.target as HTMLElement;
    alca.setPointerCapture(ev.pointerId);
    const pagina = this.pagina().nativeElement.getBoundingClientRect();
    const inicio = this.campos()[i];
    const x0 = ev.clientX;
    const y0 = ev.clientY;
    const mover = (m: PointerEvent) => {
      const largura = Math.max(
        0.5,
        Math.min(
          100 - inicio.x,
          inicio.largura + emPercentual(m.clientX - x0, pagina.width, -100, 100),
        ),
      );
      const parcial: Partial<CampoPosicionado> = { largura: Math.round(largura * 100) / 100 };
      const proporcaoLogo = inicio.tipo === 'LOGOTIPO' ? this.proporcaoLogo(inicio) : null;
      if (proporcaoLogo) {
        // logotipo: a caixa acompanha a proporcao da imagem
        parcial.altura = alturaDoLogotipo(parcial.largura!, proporcaoLogo, this.orientacao());
      } else if (inicio.tipo === 'ASSINATURAS' || inicio.tipo === 'LOGOTIPO') {
        const altura = inicio.altura + emPercentual(m.clientY - y0, pagina.height, -100, 100);
        parcial.altura = Math.round(Math.max(5, Math.min(100 - inicio.y, altura)) * 100) / 100;
      }
      this.alterar(i, parcial);
    };
    const parar = () => {
      alca.removeEventListener('pointermove', mover);
      alca.removeEventListener('pointerup', parar);
      alca.removeEventListener('pointercancel', parar);
    };
    alca.addEventListener('pointermove', mover);
    alca.addEventListener('pointerup', parar);
    alca.addEventListener('pointercancel', parar);
  }

  /** Impede que o CDK comece a arrastar quando o clique e no puxador. */
  protected naoArrastar(ev: Event): void {
    ev.stopPropagation();
  }

  protected alterar(i: number, parcial: Partial<CampoPosicionado>): void {
    this.campos.update((lista) => lista.map((c, j) => (j === i ? { ...c, ...parcial } : c)));
  }

  protected alterarSelecionado(parcial: Partial<CampoPosicionado>): void {
    const i = this.selecionado();
    if (i != null) this.alterar(i, parcial);
  }

  protected numero(valor: unknown, min: number, max: number): number {
    const n = Number(valor);
    if (!Number.isFinite(n)) return min;
    return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
  }

  protected adicionar(tipo: TipoCampo): void {
    const conteudo = tipo === 'TEXTO' ? 'Novo texto' : null;
    let novo = novoCampo(tipo, conteudo);
    const p = tipo === 'LOGOTIPO' ? this.proporcaoLogo(novo) : null;
    if (p) novo = { ...novo, altura: alturaDoLogotipo(novo.largura, p, this.orientacao()) };
    this.campos.update((l) => [...l, novo]);
    this.selecionado.set(this.campos().length - 1);
  }

  protected remover(): void {
    const i = this.selecionado();
    if (i == null) return;
    this.campos.update((l) => l.filter((_, j) => j !== i));
    this.selecionado.set(null);
  }

  protected duplicar(): void {
    const c = this.campo();
    if (!c) return;
    this.campos.update((l) => [...l, { ...c, y: Math.min(95, c.y + 5) }]);
    this.selecionado.set(this.campos().length - 1);
  }

  /** Acrescenta {{variavel}} ao fim do texto do campo selecionado. */
  protected inserirVariavel(nome: string, area: HTMLTextAreaElement): void {
    const c = this.campo();
    if (!c || c.tipo !== 'TEXTO') return;
    const atual = c.conteudo ?? '';
    const ini = area.selectionStart ?? atual.length;
    const fim = area.selectionEnd ?? ini;
    const trecho = `{{${nome}}}`;
    this.alterarSelecionado({ conteudo: atual.slice(0, ini) + trecho + atual.slice(fim) });
    queueMicrotask(() => {
      area.focus();
      area.setSelectionRange(ini + trecho.length, ini + trecho.length);
    });
  }

  /** Setas movem o campo selecionado (Shift: passo maior). */
  protected tecla(i: number, ev: KeyboardEvent): void {
    if (this.desabilitado()) return;
    const passo = ev.shiftKey ? 2 : 0.25;
    const c = this.campos()[i];
    const mapa: Record<string, Partial<CampoPosicionado>> = {
      ArrowLeft: { x: Math.max(0, c.x - passo) },
      ArrowRight: { x: Math.min(100, c.x + passo) },
      ArrowUp: { y: Math.max(0, c.y - passo) },
      ArrowDown: { y: Math.min(100, c.y + passo) },
    };
    const p = mapa[ev.key];
    if (p) {
      ev.preventDefault();
      this.alterar(i, p);
    } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && ev.target === ev.currentTarget) {
      ev.preventDefault();
      this.remover();
    }
  }
}
