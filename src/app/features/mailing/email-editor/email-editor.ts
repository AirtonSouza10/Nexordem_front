import {
  AfterViewInit,
  Component,
  effect,
  ElementRef,
  OnDestroy,
  ViewEncapsulation,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import grapesjs, { Component as Bloco, Editor, ProjectData } from 'grapesjs';
import { VariavelEmail } from '../../../core/models/emails.models';
import { expressoes, nomesAceitos, ocorrencias } from '../../../core/variaveis/variaveis';
import { Assinatura, assinaturaPadrao, MarcaUnidade } from '../../../core/models/mailing.models';
import mjml from 'grapesjs-mjml';
import ptGrapes from 'grapesjs/locale/pt.mjs';
import {
  aspas,
  blocos,
  blocosEvento,
  classeCondicao,
  CONDICOES_EVENTO,
  condicaoDasClasses,
  cssCondicoes,
  PREFIXO_CONDICAO,
  rodapeDivulgacaoMjml,
  rodapeTransacionalMjml,
  CLASSE_ASSINATURA,
  CLASSE_EDITAVEL,
  CLASSE_RODAPE,
  ESTILO_PADRAO,
  EstiloGlobal,
  documentoInicial,
  FONTES,
  FONTES_WEB,
  I18N_PT,
  idAssinatura,
  MARCA,
  montarVariavel,
  validarLink,
} from './editor-config';

/** Imagem escolhida na biblioteca de midias. */
export interface ImagemEscolhida {
  url: string;
  alt?: string | null;
}

/** Resultado da compilacao MJML -> HTML. */
export interface HtmlCompilado {
  html: string;
  erros: string[];
}

export type DispositivoEditor = 'desktop' | 'celular';

/** Estado salvo do editor (o JSON do GrapesJS); para trocar de biblioteca basta mudar este componente. */
export type ConteudoEditor = ProjectData;

const ESTILO_ID = 'nx-editor-email-css';
/** Nome do destaque (CSS Custom Highlight API) das variaveis desconhecidas no canvas. */
const DESTAQUE = 'nx-variavel-desconhecida';

/** Orientacao mostrada no painel da direita conforme o elemento selecionado. */
const DICAS: Record<string, string> = {
  'mj-text':
    'Clique no texto para escrever. Selecione um trecho para formatar, criar link ou inserir uma variável.',
  'mj-section':
    'Seção: mude a cor de fundo e o espaçamento em Aparência. Arraste pelo ícone de mover para trocar a ordem.',
  'mj-column': 'Coluna: no celular as colunas ficam uma embaixo da outra.',
  'mj-body': 'Corpo do e-mail: largura, fundo e fonte ficam em "Estilo", na barra de cima.',
  'mj-spacer': 'Espaçador: ajuste a altura em Aparência > Espaçamento.',
  'mj-divider': 'Divisor: ajuste a cor e a espessura em Aparência > Fundo e borda.',
  'mj-image':
    'Arraste o canto da imagem para redimensionar (a proporção é mantida) ou digite a largura.',
  link: 'Link: digite o endereço abaixo ou escolha um link do sistema.',
  'nx-assinatura':
    'Assinatura: escolha qual usar. O conteúdo é copiado para este e-mail; para mudar os dados, edite a assinatura e escolha-a de novo aqui.',
};
/** Orientacao no modo conteudo (layout travado). */
const DICAS_CONTEUDO: Record<string, string> = {
  'mj-text':
    'Dê dois cliques no texto para escrever. Selecione um trecho para formatar ou criar link.',
  'mj-image': 'Troque a imagem e ajuste o texto alternativo e o link.',
  'mj-button': 'Dê dois cliques para mudar o texto do botão e ajuste o link abaixo.',
  link: 'Link: digite o endereço abaixo ou escolha um link do sistema.',
};
const icone = (nome: string) => `<span class="material-symbols-rounded">${nome}</span>`;

/**
 * Editor visual de e-mail (arrastar e soltar). Encapsula o GrapesJS + MJML atras de uma API propria
 * (load, getJson, getHtml) para que o resto do sistema nao dependa da biblioteca.
 *
 * As acoes que precisam de telas do sistema (biblioteca de imagens, variaveis, links) sao pedidas a quem usa
 * o componente por funcoes que devolvem Promise.
 */
@Component({
  selector: 'app-email-editor',
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="nx-ee" [class.conteudo]="modoConteudo()">
      <aside class="nx-ee-lado nx-ee-esq" aria-label="Blocos e camadas" [hidden]="modoConteudo()">
        <div class="nx-ee-abas" role="tablist">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="abaEsquerda() === 'blocos'"
            [class.ativa]="abaEsquerda() === 'blocos'"
            (click)="abaEsquerda.set('blocos')"
          >
            Blocos
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="abaEsquerda() === 'camadas'"
            [class.ativa]="abaEsquerda() === 'camadas'"
            (click)="abaEsquerda.set('camadas')"
          >
            Camadas
          </button>
        </div>
        <div #blocosEl class="nx-ee-painel" [hidden]="abaEsquerda() !== 'blocos'"></div>
        <div #camadasEl class="nx-ee-painel" [hidden]="abaEsquerda() !== 'camadas'"></div>
      </aside>
      <div class="nx-ee-centro">
        <div #canvasEl class="nx-ee-canvas"></div>
      </div>
      <aside class="nx-ee-lado nx-ee-dir" aria-label="Propriedades">
        @if (!selecionado()) {
          @if (modoConteudo()) {
            <p class="nx-ee-dica">
              <strong>Modo conteúdo:</strong> o layout está travado. Clique nas áreas com contorno
              tracejado para trocar textos, imagens e links.
            </p>
          } @else {
            <p class="nx-ee-dica">
              Clique num elemento do e-mail para editar. Dê dois cliques numa imagem para trocá-la.
            </p>
          }
        }
        <div [hidden]="!selecionado()">
          <h3 class="nx-ee-titulo">{{ selecionado() }}</h3>
          @if (dica()) {
            <p class="nx-ee-dica">{{ dica() }}</p>
          }
          <div #traitsEl></div>
          <h4 class="nx-ee-subtitulo" [hidden]="modoConteudo()">Aparência</h4>
          <div #estilosEl [hidden]="modoConteudo()"></div>
        </div>
      </aside>
    </div>
  `,
})
export class EmailEditorComponent implements AfterViewInit, OnDestroy {
  /** Libera o bloco de HTML livre (so SUPER_ADMIN). */
  readonly permitirHtml = input(false);
  /** Abre a biblioteca de midias; null = cancelado. */
  readonly escolherImagem = input<() => Promise<ImagemEscolhida | null>>(async () => null);
  /** Variaveis oferecidas na barra do texto (as padrao e os campos extras da unidade). */
  readonly variaveis = input<VariavelEmail[]>([]);
  /** Variaveis aceitas sem aparecer no menu (ex.: links do rodape do mailing nos e-mails de eventos). */
  readonly toleradas = input<string[]>([]);
  /** Assinaturas salvas (o bloco "Assinatura" vem com a padrao do usuario). */
  readonly assinaturas = input<Assinatura[]>([]);
  /** Logotipo da unidade para o bloco "Logo" (sem ele o bloco nao aparece). */
  readonly marca = input<MarcaUnidade | null>(null);
  /** E-mails dos eventos: blocos de evento, "Exibir só se..." e rodapé transacional (sem descadastro). */
  readonly modoEvento = input(false);
  /** Comunicado do evento (campanha): o rodapé leva o link de descadastro em vez do aviso transacional. */
  readonly rodapeDescadastro = input(false);

  /** O editor terminou de carregar (load ja pode ser chamado). */
  readonly pronto = output<void>();
  /** Qualquer alteracao no conteudo (para salvar o rascunho). */
  readonly alterado = output<void>();
  /** Variaveis que nao existem no contexto (destacadas no canvas); vazio = tudo certo. */
  readonly desconhecidas = output<string[]>();

  protected readonly abaEsquerda = signal<'blocos' | 'camadas'>('blocos');
  protected readonly selecionado = signal<string | null>(null);
  protected readonly dica = signal<string | null>(null);
  readonly podeDesfazer = signal(false);
  readonly podeRefazer = signal(false);
  readonly dispositivoAtual = signal<DispositivoEditor>('desktop');
  /** Modo conteudo: layout travado, so as areas marcadas como editaveis (nx-editavel). */
  readonly modoConteudo = signal(false);

  private readonly canvasEl = viewChild.required<ElementRef<HTMLElement>>('canvasEl');
  private readonly blocosEl = viewChild.required<ElementRef<HTMLElement>>('blocosEl');
  private readonly camadasEl = viewChild.required<ElementRef<HTMLElement>>('camadasEl');
  private readonly traitsEl = viewChild.required<ElementRef<HTMLElement>>('traitsEl');
  private readonly estilosEl = viewChild.required<ElementRef<HTMLElement>>('estilosEl');

  private editor?: Editor;
  private carregando = false;
  /** Ultima selecao de texto no canvas: os seletores da barra roubam o foco e o navegador a perde. */
  private ultimaSelecao: Range | null = null;
  /** Estilo usado nos blocos novos (fonte e cor do texto). */
  private estiloBlocos: EstiloGlobal = ESTILO_PADRAO;
  private esperaDestaque?: ReturnType<typeof setTimeout>;
  private ultimasDesconhecidas = '';

  constructor() {
    // a lista de variaveis chega depois (campos extras da unidade): atualiza o seletor da barra do texto
    effect(() => {
      const lista = this.variaveis();
      const sel = this.editor?.RichTextEditor.get('nx-variavel')?.btn?.querySelector('select');
      if (sel) sel.innerHTML = opcoesVariaveis(lista);
      this.toleradas();
      this.agendarDestaque();
    });
    // assinaturas e logotipo chegam depois: refaz os blocos e o seletor da assinatura selecionada
    effect(() => {
      this.assinaturas();
      this.marca();
      if (!this.editor) return;
      this.registrarBlocos(this.editor);
      const sel = this.editor.getSelected();
      if (sel && ehAssinatura(sel)) this.editor.TraitManager.render?.();
    });
  }

  ngAfterViewInit(): void {
    carregarEstilos();
    const editor = grapesjs.init({
      container: this.canvasEl().nativeElement,
      height: '100%',
      width: 'auto',
      fromElement: false,
      storageManager: false,
      // sem font-awesome de CDN: os icones sao os do proprio sistema
      cssIcons: '',
      avoidInlineStyle: true,
      i18n: {
        locale: 'pt',
        detectLocale: false,
        messages: { pt: { ...ptGrapes, ...I18N_PT } },
      },
      plugins: [mjml],
      pluginsOpts: {
        [mjml as unknown as string]: {
          blocks: [],
          resetBlocks: true,
          resetStyleManager: false,
          useCustomTheme: false,
          fonts: FONTES_WEB,
          columnsPadding: '0px',
          imagePlaceholderSrc: imagemExemplo(),
        },
      },
      panels: { defaults: [] },
      blockManager: { appendTo: this.blocosEl().nativeElement },
      layerManager: { appendTo: this.camadasEl().nativeElement },
      traitManager: { appendTo: this.traitsEl().nativeElement },
      styleManager: { appendTo: this.estilosEl().nativeElement, sectors: setoresEstilo() },
      selectorManager: { componentFirst: true },
      assetManager: { custom: true },
      richTextEditor: { actions: [] },
      canvas: { styles: [FONTES_WEB['Inter']] },
      canvasCss:
        '[contenteditable="true"]{outline:2px dashed #12a594 !important;outline-offset:2px}' +
        `.${CLASSE_EDITAVEL}{outline:1px dashed rgba(18,165,148,.35);outline-offset:-1px}` +
        `.nx-modo-conteudo .${CLASSE_EDITAVEL}{outline:2px dashed rgba(18,165,148,.75);outline-offset:-2px;cursor:pointer}` +
        `.nx-modo-conteudo .${CLASSE_EDITAVEL}:hover{background-color:rgba(18,165,148,.06)}` +
        `::highlight(${DESTAQUE}){background-color:#fee4e2;color:#b42318;text-decoration:underline wavy #d92d20}` +
        (this.modoEvento() ? cssCondicoes() : ''),
    });
    this.editor = editor;
    this.registrarTraits(editor);
    this.registrarTipos(editor);
    this.registrarBlocos(editor);
    this.registrarRte(editor);
    this.registrarComandos(editor);
    // o documento entra depois dos tipos registrados (para os componentes nascerem com as propriedades certas)
    editor.setComponents(documentoInicial());

    editor.on('component:selected', (c: Bloco) => {
      this.selecionado.set(c?.getName?.() ?? null);
      const tipo = ehAssinatura(c) ? 'nx-assinatura' : String(c?.get('type'));
      this.dica.set(this.modoConteudo() ? (DICAS_CONTEUDO[tipo] ?? null) : (DICAS[tipo] ?? null));
    });
    editor.on('component:deselected', () =>
      this.selecionado.set(editor.getSelected()?.getName() ?? null),
    );
    editor.on('component:add', (c: Bloco) => protegerRodape(c));
    this.redimensionarSoLargura(editor);
    editor.on('update', () => {
      this.atualizarHistorico();
      // o canvas ainda ajusta estilos sozinho depois de carregar; so conta o que entrou no historico
      if (!this.carregando && editor.UndoManager.hasUndo()) this.alterado.emit();
      this.agendarDestaque();
    });
    editor.on('load', () => {
      const doc = editor.Canvas.getDocument();
      doc?.addEventListener('selectionchange', () => {
        const sel = doc.getSelection();
        const no = sel?.anchorNode;
        const el = no instanceof Element ? no : no?.parentElement;
        if (sel && sel.rangeCount && el?.closest('[contenteditable="true"]')) {
          this.ultimaSelecao = sel.getRangeAt(0).cloneRange();
        }
      });
      protegerRodape(editor.getWrapper());
      editor.Canvas.getBody()?.classList.toggle('nx-modo-conteudo', this.modoConteudo());
      editor.UndoManager.clear();
      this.atualizarHistorico();
      this.agendarDestaque();
      this.pronto.emit();
    });
  }

  ngOnDestroy(): void {
    if (this.esperaDestaque) clearTimeout(this.esperaDestaque);
    this.editor?.destroy();
    this.editor = undefined;
  }

  // ------------------------------ API publica ------------------------------

  /**
   * Destaca no canvas as variaveis que nao existem no contexto (sem mexer no conteudo: usa a CSS Custom
   * Highlight API) e avisa quem usa o componente. Sem lista de variaveis carregada, nao confere nada.
   */
  conferirVariaveis(): string[] {
    const doc = this.editor?.Canvas.getDocument();
    const lista = this.variaveis();
    if (!doc?.body || !lista.length) return [];
    const aceitas = nomesAceitos(lista, this.toleradas());
    const desconhecidas = new Set<string>();
    const intervalos: Range[] = [];
    const caminho = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    for (let no = caminho.nextNode(); no; no = caminho.nextNode()) {
      const texto = no.nodeValue ?? '';
      if (!texto.includes('{{')) continue;
      for (const o of ocorrencias(texto)) {
        if (aceitas.has(o.nome)) continue;
        desconhecidas.add(`{{${o.nome}}}`);
        const r = doc.createRange();
        r.setStart(no, o.inicio);
        r.setEnd(no, o.fim);
        intervalos.push(r);
      }
    }
    // enderecos de links e imagens tambem contam
    for (const e of expressoes(doc.body.innerHTML)) {
      if (!aceitas.has(e.nome)) desconhecidas.add(`{{${e.nome}}}`);
    }
    const janela = doc.defaultView as
      (Window & { CSS?: typeof CSS; Highlight?: typeof Highlight }) | null;
    const registro = janela?.CSS?.highlights;
    if (registro && janela?.Highlight) {
      if (intervalos.length) registro.set(DESTAQUE, new janela.Highlight(...intervalos));
      else registro.delete(DESTAQUE);
    }
    const r = [...desconhecidas];
    const chave = r.join('|');
    if (chave !== this.ultimasDesconhecidas) {
      this.ultimasDesconhecidas = chave;
      this.desconhecidas.emit(r);
    }
    return r;
  }

  private agendarDestaque(): void {
    if (this.esperaDestaque) clearTimeout(this.esperaDestaque);
    this.esperaDestaque = setTimeout(() => this.conferirVariaveis(), 300);
  }

  /** Carrega um conteudo salvo (JSON do editor), um MJML ou, sem nada, o documento inicial da marca. */
  load(conteudo: ConteudoEditor | string | null, modoConteudo = false): void {
    const editor = this.exigir();
    this.carregando = true;
    try {
      this.modoConteudo.set(false);
      if (conteudo && typeof conteudo === 'object') {
        editor.loadProjectData(conteudo);
      } else {
        editor.setComponents(conteudo || documentoInicial());
      }
      protegerRodape(editor.getWrapper());
      editor.UndoManager.clear();
      editor.select(undefined as unknown as Bloco);
      this.estiloBlocos = this.estiloGlobal();
      this.registrarBlocos(editor);
      if (modoConteudo) this.definirModoConteudo(true);
      editor.UndoManager.clear();
    } finally {
      // o GrapesJS ainda dispara 'update' depois de carregar; so conta alteracao a partir do proximo ciclo
      setTimeout(() => {
        this.carregando = false;
        this.atualizarHistorico();
      });
    }
  }

  /**
   * Liga ou desliga o modo conteudo. Ligado, so as areas marcadas como editaveis aceitam clique; nada pode ser
   * arrastado, apagado ou duplicado, e os paineis de blocos e de aparencia somem.
   */
  definirModoConteudo(ativo: boolean): void {
    const editor = this.exigir();
    if (ativo === this.modoConteudo()) return;
    const um = editor.UndoManager;
    um.stop();
    try {
      editor.select(undefined as unknown as Bloco);
      if (ativo) travarLayout(editor.getWrapper()!);
      else destravarLayout(editor.getWrapper()!);
    } finally {
      um.start();
    }
    this.modoConteudo.set(ativo);
    editor.Canvas.getBody()?.classList.toggle('nx-modo-conteudo', ativo);
  }

  /** Estado do editor, para salvar e reabrir. */
  getJson(): ConteudoEditor {
    const editor = this.exigir();
    if (!this.modoConteudo()) return editor.getProjectData();
    // as travas do modo conteudo nao vao para o conteudo salvo
    const um = editor.UndoManager;
    um.stop();
    try {
      destravarLayout(editor.getWrapper()!);
      return editor.getProjectData();
    } finally {
      travarLayout(editor.getWrapper()!);
      um.start();
    }
  }

  /** Codigo MJML do e-mail. */
  getMjml(): string {
    return this.exigir().getHtml().trim();
  }

  /** HTML pronto para envio (tabelas e CSS inline, compativel com Gmail, Outlook e Apple Mail). */
  getHtml(): HtmlCompilado {
    const r = this.exigir().runCommand('mjml-code-to-html') as {
      html: string;
      errors?: { formattedMessage?: string; message?: string }[];
    };
    return {
      html: r?.html ?? '',
      erros: (r?.errors ?? []).map((e) => e.formattedMessage || e.message || String(e)),
    };
  }

  desfazer(): void {
    this.exigir().UndoManager.undo();
    this.atualizarHistorico();
  }

  refazer(): void {
    this.exigir().UndoManager.redo();
    this.atualizarHistorico();
  }

  dispositivo(d: DispositivoEditor): void {
    this.exigir().runCommand(d === 'desktop' ? 'set-device-desktop' : 'set-device-mobile');
    this.dispositivoAtual.set(d);
  }

  /** Le o estilo global (largura, fundo, fonte e cores) do documento. */
  estiloGlobal(): EstiloGlobal {
    const raiz = this.exigir().getWrapper();
    const corpo = procurar(raiz, 'mj-body')[0];
    const todos = procurar(raiz, 'mj-all')[0];
    const estilo = procurar(raiz, 'mj-style')[0];
    const a = corpo?.getAttributes() ?? {};
    const links = /a\s*\{[^}]*color:\s*([^;}\s]+)/i.exec(conteudoTexto(estilo))?.[1];
    // cor do texto: a mais usada nos textos comuns (fora do rodape)
    const cores = new Map<string, number>();
    for (const t of procurar(raiz, 'mj-text')) {
      if (dentroDe(t, 'mj-attributes') || ehRodape(t)) continue;
      const fs = String(t.getAttributes()['font-size'] ?? '');
      const cor = String(t.getAttributes()['color'] ?? '').toLowerCase();
      if (cor && fs === '15px') cores.set(cor, (cores.get(cor) ?? 0) + 1);
    }
    const corTexto = [...cores.entries()].sort((x, y) => y[1] - x[1])[0]?.[0];
    return {
      largura:
        parseInt(String(a['width'] ?? corpo?.getStyle()['width'] ?? ESTILO_PADRAO.largura), 10) ||
        ESTILO_PADRAO.largura,
      fundo: String(
        a['background-color'] ?? corpo?.getStyle()['background-color'] ?? ESTILO_PADRAO.fundo,
      ),
      fonte: String(todos?.getAttributes()['font-family'] ?? ESTILO_PADRAO.fonte),
      corTexto: corTexto ?? ESTILO_PADRAO.corTexto,
      corLinks: links ?? ESTILO_PADRAO.corLinks,
    };
  }

  /**
   * Aplica o estilo global: fonte padrao e cor dos links no cabecalho, largura e fundo no corpo, e a nova
   * fonte/cor nos blocos que ainda usavam as anteriores (os personalizados ficam como estao).
   */
  aplicarEstiloGlobal(e: EstiloGlobal): void {
    const editor = this.exigir();
    const antes = this.estiloGlobal();
    const raiz = editor.getWrapper()!;
    const mjmlRaiz = procurar(raiz, 'mjml')[0] ?? raiz;
    let cabeca = procurar(raiz, 'mj-head')[0];
    if (!cabeca)
      cabeca = mjmlRaiz
        .components()
        .add({ tagName: 'mj-head', type: 'mj-head' }, { at: 0 }) as Bloco;
    const atributos =
      procurar(cabeca, 'mj-attributes')[0] ??
      (cabeca.components().add({ type: 'mj-attributes', tagName: 'mj-attributes' }) as Bloco);
    garantirFilho(atributos, 'mj-all').addAttributes({ 'font-family': aspas(e.fonte) });
    const estilo =
      procurar(cabeca, 'mj-style')[0] ??
      (cabeca.components().add({ type: 'mj-style', tagName: 'mj-style' }) as Bloco);
    estilo.components(`a { color: ${e.corLinks}; }`);
    const fonteAntes = aspas(antes.fonte);
    for (const tag of ['mj-text', 'mj-button', 'mj-social', 'mj-navbar']) {
      for (const c of procurar(raiz, tag)) {
        if (dentroDe(c, 'mj-attributes')) continue;
        const at = c.getAttributes();
        if (!at['font-family'] || at['font-family'] === fonteAntes)
          c.addAttributes({ 'font-family': aspas(e.fonte) });
        if (
          tag === 'mj-text' &&
          !ehRodape(c) &&
          String(at['color'] ?? '').toLowerCase() === antes.corTexto.toLowerCase()
        ) {
          c.addAttributes({ color: e.corTexto });
        }
      }
    }
    const corpo = procurar(raiz, 'mj-body')[0];
    corpo?.addAttributes({ width: `${e.largura}px`, 'background-color': e.fundo });
    this.estiloBlocos = e;
    this.registrarBlocos(editor);
    // o canvas so redesenha as colunas com a nova largura recarregando o documento
    this.load(editor.getProjectData());
    this.alterado.emit();
  }

  // ------------------------------ configuracao ------------------------------

  private exigir(): Editor {
    if (!this.editor) throw new Error('Editor ainda não foi iniciado.');
    return this.editor;
  }

  private atualizarHistorico(): void {
    const um = this.editor?.UndoManager;
    this.podeDesfazer.set(!!um?.hasUndo());
    this.podeRefazer.set(!!um?.hasRedo());
  }

  private registrarBlocos(editor: Editor): void {
    const bm = editor.Blocks;
    for (const b of [...bm.getAll()]) bm.remove(b.getId());
    const extras = { marca: this.marca(), assinatura: assinaturaPadrao(this.assinaturas()) };
    const evento = this.modoEvento();
    const lista = blocos(imagemExemplo(), this.estiloBlocos, extras).map((b) =>
      evento && b.id === 'nx-rodape'
        ? {
            ...b,
            conteudo: this.rodapeDescadastro() ? rodapeDivulgacaoMjml() : rodapeTransacionalMjml(),
          }
        : b,
    );
    if (evento) lista.unshift(...blocosEvento(this.estiloBlocos));
    for (const b of lista) {
      if (b.somenteAdmin && !this.permitirHtml()) continue;
      bm.add(b.id, {
        label: `${icone(b.icone)}<span class="nx-ee-bloco-rotulo">${b.rotulo}</span>`,
        category: b.categoria,
        content: b.conteudo,
        attributes: { title: b.rotulo },
      });
    }
  }

  private registrarTipos(editor: Editor): void {
    const dc = editor.Components;
    const cond = this.modoEvento() ? [TRAIT_CONDICAO] : [];
    dc.addType('mj-image', {
      model: {
        defaults: {
          resizable: {
            tl: 0,
            tc: 0,
            tr: 0,
            cl: 0,
            bl: 0,
            bc: 0,
            cr: 1,
            br: 1,
            ratioDefault: true,
            keyWidth: 'width',
            keyHeight: 'height',
          },
          traits: [
            { type: 'nx-botao-imagem', name: 'nx-trocar', label: ' ', changeProp: true },
            { type: 'nx-alt', name: 'alt', label: 'Texto alternativo' },
            { type: 'nx-link', name: 'href', label: 'Link (opcional)' },
            { type: 'nx-largura', name: 'width', label: 'Largura (px)' },
            TRAIT_EDITAVEL,
            ...cond,
          ],
        },
      },
    });
    // texto comum ou assinatura (mesmo tipo mj-text, para continuar podendo ir para as colunas)
    dc.addType('mj-text', {
      extendFn: ['init'],
      model: {
        defaults: { traits: [TRAIT_EDITAVEL, ...cond] },
        init(this: Bloco) {
          configurarAssinatura(this);
        },
      },
    });
    dc.addType('mj-section', { model: { defaults: { traits: [...cond] } } });
    for (const tipo of [
      'mj-column',
      'mj-body',
      'mj-wrapper',
      'mj-spacer',
      'mj-divider',
      'mj-social',
    ]) {
      dc.addType(tipo, { model: { defaults: { traits: [] } } });
    }
    dc.addType('mj-button', {
      model: {
        defaults: {
          traits: [
            { type: 'nx-link', name: 'href', label: 'Link do botão' },
            TRAIT_EDITAVEL,
            ...cond,
          ],
        },
      },
    });
    dc.addType('mj-social-element', {
      model: {
        defaults: {
          traits: [
            {
              type: 'select',
              name: 'name',
              label: 'Rede',
              options: ['instagram', 'facebook', 'linkedin', 'youtube', 'x', 'whatsapp', 'web'].map(
                (r) => ({
                  id: r,
                  label:
                    r === 'x'
                      ? 'X (Twitter)'
                      : r === 'web'
                        ? 'Site'
                        : r[0].toUpperCase() + r.slice(1),
                }),
              ),
            },
            { type: 'nx-link', name: 'href', label: 'Endereço do perfil' },
          ],
        },
      },
    });
    dc.addType('link', {
      model: {
        defaults: {
          traits: [
            { type: 'nx-link', name: 'href', label: 'Endereço' },
            {
              type: 'checkbox',
              name: 'target',
              label: 'Abrir em nova aba',
              valueTrue: '_blank',
              valueFalse: '',
            },
          ],
        },
      },
    });
  }

  private registrarTraits(editor: Editor): void {
    const tm = editor.Traits;
    const atalhos = this.modoEvento()
      ? `<button type="button" data-v="{{inscricao.linkConsulta}}">Minha inscrição</button>
            <button type="button" data-v="{{evento.link}}">Página do evento</button>
            <button type="button" data-v="{{evento.linkTransmissao}}">Transmissão</button>
            <button type="button" data-v="{{evento.linkAgenda}}">Agenda</button>${
              this.rodapeDescadastro()
                ? `
            <button type="button" data-v="{{link.descadastro}}">Descadastro</button>`
                : ''
            }`
      : `<button type="button" data-v="{{link.descadastro}}">Descadastro</button>
            <button type="button" data-v="{{link.preferencias}}">Preferências</button>
            <button type="button" data-v="{{link.verNoNavegador}}">Ver no navegador</button>`;
    tm.addType('nx-condicao', {
      createInput: () => {
        const el = document.createElement('div');
        el.className = 'nx-trait-condicao';
        el.innerHTML = `<select aria-label="Exibir só se">
            <option value="">Sempre</option>
            ${CONDICOES_EVENTO.map((c) => `<option value="${c.variavel}">Se ${escapar(c.rotulo)}</option>`).join('')}
          </select>`;
        el.title =
          'O bloco some do e-mail quando o dado não existir para aquele evento ou participante.';
        return el;
      },
      onEvent: ({ elInput, component }) => {
        const v = elInput.querySelector('select')!.value;
        const atual = String(component.getAttributes()['css-class'] ?? '')
          .split(/\s+/)
          .filter((x) => x && !x.startsWith(PREFIXO_CONDICAO));
        if (v) atual.push(classeCondicao(v));
        if (atual.length) component.addAttributes({ 'css-class': atual.join(' ') });
        else component.removeAttributes('css-class');
      },
      onUpdate: ({ elInput, component }) => {
        const v = condicaoDasClasses(String(component.getAttributes()['css-class'] ?? ''));
        elInput.querySelector('select')!.value =
          v && CONDICOES_EVENTO.some((c) => c.variavel === v) ? v : '';
      },
    });
    tm.addType('nx-link', {
      createInput({ trait }) {
        const el = document.createElement('div');
        el.className = 'nx-trait-link';
        el.innerHTML = `<input type="text" placeholder="https://" spellcheck="false">
          <div class="nx-trait-erro" role="alert"></div>
          <div class="nx-trait-atalhos">
            ${atalhos}
          </div>`;
        const inp = el.querySelector('input')!;
        inp.setAttribute('aria-label', String(trait.get('label') ?? 'Endereço'));
        el.querySelectorAll<HTMLButtonElement>('.nx-trait-atalhos button').forEach((b) =>
          b.addEventListener('click', () => {
            inp.value = b.dataset['v'] ?? '';
            inp.dispatchEvent(new Event('change', { bubbles: true }));
          }),
        );
        return el;
      },
      onEvent({ elInput, component, trait }) {
        const inp = elInput.querySelector('input')!;
        const erro = elInput.querySelector('.nx-trait-erro')!;
        const v = inp.value.trim();
        const msg = validarLink(v);
        erro.textContent = msg ?? '';
        inp.classList.toggle('invalido', !!msg);
        if (!msg) component.addAttributes({ [trait.getName()]: v });
      },
      onUpdate({ elInput, component, trait }) {
        const inp = elInput.querySelector('input')!;
        inp.value = String(component.getAttributes()[trait.getName()] ?? '');
        const msg = validarLink(inp.value);
        elInput.querySelector('.nx-trait-erro')!.textContent = msg ?? '';
        inp.classList.toggle('invalido', !!msg);
      },
    });
    tm.addType('nx-alt', {
      createInput() {
        const el = document.createElement('div');
        el.innerHTML = `<input type="text" placeholder="Descreva a imagem" aria-label="Texto alternativo">
          <div class="nx-trait-erro" role="alert"></div>`;
        return el;
      },
      onEvent({ elInput, component }) {
        const v = elInput.querySelector('input')!.value;
        component.addAttributes({ alt: v });
        elInput.querySelector('.nx-trait-erro')!.textContent = v.trim()
          ? ''
          : 'Obrigatório: aparece quando o leitor bloqueia imagens e para quem usa leitor de tela.';
      },
      onUpdate({ elInput, component }) {
        const v = String(component.getAttributes()['alt'] ?? '');
        elInput.querySelector('input')!.value = v;
        elInput.querySelector('.nx-trait-erro')!.textContent = v.trim()
          ? ''
          : 'Obrigatório: aparece quando o leitor bloqueia imagens e para quem usa leitor de tela.';
      },
    });
    tm.addType('nx-largura', {
      createInput() {
        const el = document.createElement('div');
        el.className = 'nx-trait-largura';
        el.innerHTML = `<input type="number" min="16" max="1200" step="1" placeholder="automática" aria-label="Largura em pixels"><span>px</span>`;
        return el;
      },
      onEvent({ elInput, component }) {
        const n = parseInt(elInput.querySelector('input')!.value, 10);
        if (Number.isFinite(n) && n >= 16) {
          component.addAttributes({ width: `${Math.min(n, 1200)}px` });
        } else {
          component.removeAttributes('width');
        }
      },
      onUpdate({ elInput, component }) {
        const w = String(component.getAttributes()['width'] ?? '');
        elInput.querySelector('input')!.value = w ? String(parseInt(w, 10)) : '';
      },
    });
    tm.addType('nx-editavel', {
      noLabel: true,
      createInput: () => {
        const el = document.createElement('label');
        el.className = 'nx-trait-editavel';
        el.innerHTML = `<input type="checkbox"> <span>Editável no modo conteúdo</span>`;
        el.title =
          'Quem usar o template no modo conteúdo poderá trocar este texto, imagem ou link.';
        return el;
      },
      onEvent: ({ elInput, component }) => {
        alternarClasse(component, CLASSE_EDITAVEL, elInput.querySelector('input')!.checked);
      },
      onUpdate: ({ elInput, component }) => {
        elInput.querySelector('input')!.checked = ehEditavel(component);
      },
    });
    tm.addType('nx-assinatura', {
      createInput: () => {
        const el = document.createElement('div');
        el.className = 'nx-trait-assinatura';
        el.innerHTML = `<select aria-label="Assinatura"></select>
          <a href="/mailing/assinaturas" target="_blank" rel="noopener">${icone('open_in_new')} Gerenciar assinaturas</a>`;
        return el;
      },
      onEvent: ({ elInput, component }) => {
        const id = Number(elInput.querySelector('select')!.value);
        const a = this.assinaturas().find((x) => x.id === id);
        if (a) trocarAssinatura(component, a);
      },
      onUpdate: ({ elInput, component }) => {
        const sel = elInput.querySelector('select')!;
        const atual = idAssinatura(String(component.getAttributes()['css-class'] ?? ''));
        const lista = this.assinaturas();
        const opcoes = lista.map(
          (a) =>
            `<option value="${a.id}">${escapar(a.nome)}${a.daUnidade ? ' (unidade)' : ''}${a.padrao ? ' ★' : ''}</option>`,
        );
        if (atual === null || !lista.some((a) => a.id === atual)) {
          opcoes.unshift(
            `<option value="" disabled>${atual === null ? 'Escolha uma assinatura' : 'Assinatura excluída (mantida neste e-mail)'}</option>`,
          );
        }
        sel.innerHTML = opcoes.join('');
        sel.value = atual !== null && lista.some((a) => a.id === atual) ? String(atual) : '';
      },
    });
    tm.addType('nx-botao-imagem', {
      noLabel: true,
      createInput: ({ component }) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'nx-trait-botao';
        b.innerHTML = `${icone('photo_library')} Trocar imagem`;
        b.addEventListener('click', () => this.trocarImagem(component));
        return b;
      },
    });
  }

  /**
   * Imagem redimensionada pelo canto: so a largura muda (a altura fica automatica e mantem a proporcao) e os
   * demais atributos (alt, link, alinhamento) sao preservados.
   */
  private redimensionarSoLargura(editor: Editor): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    type Evento = {
      component?: Bloco;
      style?: Record<string, any>;
      updateStyle?: (s: any) => void;
    };
    let antes: Record<string, unknown> | null = null;
    editor.on('component:resize:start', ({ component }: Evento) => {
      if (component?.get('type') === 'mj-image') antes = { ...component.getAttributes() };
    });
    editor.on('component:resize:update', ({ component, style, updateStyle }: Evento) => {
      if (component?.get('type') === 'mj-image' && style && updateStyle)
        updateStyle({ width: style['width'] });
    });
    editor.on('component:resize:end', ({ component }: Evento) => {
      if (component?.get('type') !== 'mj-image' || !antes) return;
      const largura = component.getAttributes()['width'];
      const resto = { ...antes };
      delete resto['style'];
      delete resto['height'];
      delete resto['width'];
      component.setAttributes({ ...resto, ...(largura ? { width: largura } : {}) });
      antes = null;
    });
  }

  /** Devolve ao texto em edicao a ultima selecao feita nele. */
  private restaurarSelecao(r: {
    el: HTMLElement;
    selection(): Selection | null;
  }): Selection | null {
    const sel = r.selection();
    const range = this.ultimaSelecao;
    if (sel && range && r.el.contains(range.commonAncestorContainer)) {
      r.el.focus();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    return sel;
  }

  private registrarComandos(editor: Editor): void {
    const abrir = {
      run: (_e: Editor, _s: unknown, opts: { target?: Bloco } = {}) => {
        const alvo = opts.target ?? editor.getSelected();
        if (alvo) this.trocarImagem(alvo);
      },
    };
    editor.Commands.add('open-assets', abrir as never);
    editor.Commands.add('core:open-assets', abrir as never);
  }

  private async trocarImagem(c: Bloco): Promise<void> {
    const img = await this.escolherImagem()();
    if (!img) return;
    c.set('src', img.url);
    c.addAttributes({ src: img.url });
    if (img.alt && !String(c.getAttributes()['alt'] ?? '').trim())
      c.addAttributes({ alt: img.alt });
    this.editor?.trigger('component:toggled');
  }

  /** Barra do texto rico: formatacao, listas, alinhamento, cor, tamanho, fonte, link e variaveis. */
  private registrarRte(editor: Editor): void {
    const rte = editor.RichTextEditor;
    for (const a of [...rte.getAll()]) rte.remove(a.name);
    const exec = (nome: string, titulo: string, comando: string) =>
      rte.add(nome, {
        icon: icone(nome),
        attributes: { title: titulo },
        result: (r) => r.exec(comando),
      });
    exec('format_bold', 'Negrito', 'bold');
    exec('format_italic', 'Itálico', 'italic');
    exec('format_underlined', 'Sublinhado', 'underline');
    exec('format_list_bulleted', 'Lista', 'insertUnorderedList');
    exec('format_list_numbered', 'Lista numerada', 'insertOrderedList');
    exec('format_align_left', 'Alinhar à esquerda', 'justifyLeft');
    exec('format_align_center', 'Centralizar', 'justifyCenter');
    exec('format_align_right', 'Alinhar à direita', 'justifyRight');
    rte.add('nx-cor', {
      icon: `<label class="nx-rte-cor" title="Cor do texto">${icone('format_color_text')}<input type="color" value="${MARCA.navy}" aria-label="Cor do texto"></label>`,
      event: 'change',
      result: (r, acao) => {
        const v = (acao.btn as HTMLElement).querySelector('input')!.value;
        this.restaurarSelecao(r);
        r.exec('foreColor', v);
      },
    });
    rte.add('nx-tamanho', {
      icon: `<select class="nx-rte-select" aria-label="Tamanho do texto" title="Tamanho">
        <option value="">Tamanho</option><option value="2">Pequeno</option><option value="3">Normal</option>
        <option value="4">Grande</option><option value="5">Maior</option><option value="6">Destaque</option></select>`,
      event: 'change',
      result: (r, acao) => {
        const s = (acao.btn as HTMLElement).querySelector('select')!;
        this.restaurarSelecao(r);
        if (s.value) r.exec('fontSize', s.value);
        s.value = '';
      },
    });
    rte.add('nx-fonte', {
      icon: `<select class="nx-rte-select" aria-label="Fonte" title="Fonte"><option value="">Fonte</option>${FONTES.map(
        (f) => `<option value="${f.valor.replace(/"/g, '&quot;')}">${f.nome}</option>`,
      ).join('')}</select>`,
      event: 'change',
      result: (r, acao) => {
        const s = (acao.btn as HTMLElement).querySelector('select')!;
        this.restaurarSelecao(r);
        if (s.value) r.exec('fontName', s.value);
        s.value = '';
      },
    });
    rte.add('nx-link', {
      icon: icone('link'),
      attributes: { title: 'Criar ou remover link (o endereço é editado no painel à direita)' },
      result: (r) => {
        const sel = this.restaurarSelecao(r);
        const dentro = sel?.anchorNode?.parentElement?.closest('a');
        if (dentro) {
          r.exec('unlink');
        } else if (sel && sel.toString()) {
          r.insertHTML(`<a href="https://">${escapar(sel.toString())}</a>`);
        }
      },
    });
    rte.add('nx-variavel', {
      icon: `<label class="nx-rte-variavel" title="Inserir variável">${icone('data_object')}<select class="nx-rte-select" aria-label="Inserir variável">${opcoesVariaveis(this.variaveis())}</select></label>`,
      event: 'change',
      result: (r, acao) => {
        const s = (acao.btn as HTMLElement).querySelector('select')!;
        if (s.value) {
          this.restaurarSelecao(r);
          r.insertHTML(escapar(s.value));
        }
        s.value = '';
      },
    });
    exec('format_clear', 'Limpar formatação', 'removeFormat');
  }
}

// ------------------------------ funcoes de apoio ------------------------------

/**
 * Opcoes do seletor de variaveis, agrupadas como no registro central (Participante, Evento...); o primeiro nome
 * ja vem com valor padrao. Variaveis de imagem (logotipo, QR code) ficam de fora: entram por blocos proprios.
 */
function opcoesVariaveis(lista: VariavelEmail[]): string {
  const base = lista.length
    ? lista
    : [{ nome: 'contato.primeiroNome', descricao: 'Primeiro nome', exemplo: '' } as VariavelEmail];
  const opcao = (v: VariavelEmail) => {
    const valor =
      v.nome === 'contato.primeiroNome'
        ? montarVariavel(v.nome, 'Prezado(a)')
        : montarVariavel(v.nome);
    return `<option value="${escapar(valor)}">${escapar(v.descricao)}</option>`;
  };
  const visiveis = base.filter(
    (v) => v.nome !== 'unidade.logo' && v.nome !== 'unidade.logoUrl' && v.tipo !== 'IMAGEM',
  );
  const grupos = new Map<string, VariavelEmail[]>();
  for (const v of visiveis) {
    const g = v.grupo ?? '';
    grupos.set(g, [...(grupos.get(g) ?? []), v]);
  }
  return (
    '<option value="">Variável</option>' +
    [...grupos.entries()]
      .map(([g, vs]) =>
        g
          ? `<optgroup label="${escapar(g)}">${vs.map(opcao).join('')}</optgroup>`
          : vs.map(opcao).join(''),
      )
      .join('')
  );
}

/** Carrega o CSS do editor (gerado a parte pelo build: editor-email.css) so quando o editor abre. */
function carregarEstilos(): void {
  if (document.getElementById(ESTILO_ID)) return;
  const link = document.createElement('link');
  link.id = ESTILO_ID;
  link.rel = 'stylesheet';
  link.href = 'editor-email.css';
  document.head.appendChild(link);
}

function imagemExemplo(): string {
  return `${location.origin}/assets/mailing/imagem-exemplo.png`;
}

function setoresEstilo() {
  const px = ['px'];
  return [
    {
      name: 'Texto',
      open: true,
      properties: [
        {
          property: 'font-family',
          name: 'Fonte',
          type: 'select',
          options: [
            { id: '', label: 'Padrão do e-mail' },
            ...FONTES.map((f) => ({ id: f.valor, label: f.nome })),
          ],
        },
        { property: 'font-size', name: 'Tamanho', type: 'number', units: px, min: 8, max: 72 },
        {
          property: 'font-weight',
          name: 'Peso',
          type: 'select',
          options: [
            { id: '', label: 'Padrão' },
            { id: '400', label: 'Normal' },
            { id: '600', label: 'Seminegrito' },
            { id: '700', label: 'Negrito' },
          ],
        },
        { property: 'color', name: 'Cor do texto', type: 'color' },
        {
          property: 'line-height',
          name: 'Altura da linha',
          type: 'number',
          units: ['', 'px'],
          step: 0.1,
        },
        {
          property: 'align',
          name: 'Alinhamento',
          type: 'select',
          options: [
            { id: '', label: 'Padrão' },
            { id: 'left', label: 'Esquerda' },
            { id: 'center', label: 'Centro' },
            { id: 'right', label: 'Direita' },
          ],
        },
      ],
    },
    {
      name: 'Fundo e borda',
      open: false,
      properties: [
        { property: 'background-color', name: 'Cor de fundo', type: 'color' },
        { property: 'container-background-color', name: 'Fundo do bloco', type: 'color' },
        {
          property: 'border-radius',
          name: 'Cantos arredondados',
          type: 'number',
          units: px,
          min: 0,
        },
        { property: 'border-color', name: 'Cor da borda (divisor)', type: 'color' },
        {
          property: 'border-width',
          name: 'Espessura (divisor)',
          type: 'number',
          units: px,
          min: 0,
        },
      ],
    },
    {
      name: 'Espaçamento',
      open: false,
      properties: [
        {
          property: 'padding',
          name: 'Margem interna',
          type: 'composite',
          detached: true,
          properties: [
            { property: 'padding-top', name: 'Cima', type: 'number', units: px, min: 0 },
            { property: 'padding-right', name: 'Direita', type: 'number', units: px, min: 0 },
            { property: 'padding-bottom', name: 'Baixo', type: 'number', units: px, min: 0 },
            { property: 'padding-left', name: 'Esquerda', type: 'number', units: px, min: 0 },
          ],
        },
        { property: 'height', name: 'Altura', type: 'number', units: px, min: 0 },
        { property: 'icon-size', name: 'Tamanho dos ícones', type: 'number', units: px, min: 12 },
      ],
    },
  ];
}

const TRAIT_CONDICAO = {
  type: 'nx-condicao',
  name: 'nx-condicao',
  label: 'Exibir só se…',
  changeProp: true,
};

const TRAIT_EDITAVEL = {
  type: 'nx-editavel',
  name: 'nx-editavel',
  label: ' ',
  changeProp: true,
};

function temClasse(c: Bloco, classe: string): boolean {
  return String(c.getAttributes?.()['css-class'] ?? '')
    .split(/\s+/)
    .includes(classe);
}

function ehEditavel(c: Bloco): boolean {
  return temClasse(c, CLASSE_EDITAVEL);
}

function alternarClasse(c: Bloco, classe: string, ligar: boolean): void {
  const atual = String(c.getAttributes()['css-class'] ?? '')
    .split(/\s+/)
    .filter((x) => x && x !== classe);
  if (ligar) atual.push(classe);
  if (atual.length) c.addAttributes({ 'css-class': atual.join(' ') });
  else c.removeAttributes('css-class');
}

/** Propriedades mexidas pelo modo conteudo (o valor original fica guardado para voltar). */
const PROPS_TRAVA = [
  'draggable',
  'droppable',
  'removable',
  'copyable',
  'selectable',
  'hoverable',
  'editable',
  'resizable',
  'layerable',
  'toolbar',
] as const;
const ORIGINAL = 'nx-original';

function travarLayout(raiz: Bloco): void {
  const visitar = (c: Bloco, liberado: boolean) => {
    const pode = liberado || (ehEditavel(c) && !ehAssinatura(c));
    if (!c.get(ORIGINAL)) {
      const orig: Record<string, unknown> = {};
      for (const p of PROPS_TRAVA) orig[p] = c.get(p);
      c.set(ORIGINAL, orig);
      c.set({
        draggable: false,
        droppable: false,
        removable: false,
        copyable: false,
        resizable: false,
        selectable: pode,
        hoverable: pode,
        layerable: pode,
        editable: pode && c.get('type') === 'mj-text',
        toolbar: [],
      });
    }
    c.components().forEach((f: Bloco) => visitar(f, pode));
  };
  visitar(raiz, false);
}

function destravarLayout(raiz: Bloco): void {
  const visitar = (c: Bloco) => {
    const orig = c.get(ORIGINAL) as Record<string, unknown> | undefined;
    if (orig) {
      c.set(orig);
      c.unset(ORIGINAL);
    }
    c.components().forEach((f: Bloco) => visitar(f));
  };
  visitar(raiz);
}

function ehAssinatura(c: Bloco | undefined | null): boolean {
  if (!c || c.get('type') !== 'mj-text') return false;
  return new RegExp(`(^|\\s)${CLASSE_ASSINATURA}(\\s|$)`).test(
    String(c.getAttributes?.()['css-class'] ?? ''),
  );
}

/**
 * Bloco de assinatura: o HTML vem pronto (nao se edita no canvas) e o painel mostra a escolha da
 * assinatura. Os elementos de dentro ficam travados, entao o clique seleciona o bloco inteiro.
 */
function configurarAssinatura(c: Bloco): void {
  if (!ehAssinatura(c)) return;
  // so o espacamento e o fundo do bloco: o visual vem da assinatura
  c.set({
    name: 'Assinatura',
    editable: false,
    stylable: [
      'padding',
      'padding-top',
      'padding-right',
      'padding-bottom',
      'padding-left',
      'container-background-color',
    ],
  });
  c.setTraits([
    { type: 'nx-assinatura', name: 'nx-assinatura', label: 'Assinatura', changeProp: true },
  ]);
  travarFilhos(c);
}

function travarFilhos(c: Bloco): void {
  c.components().forEach((f: Bloco) => {
    f.set({
      locked: true,
      selectable: false,
      hoverable: false,
      draggable: false,
      droppable: false,
      layerable: false,
    });
    travarFilhos(f);
  });
}

function trocarAssinatura(c: Bloco, a: Assinatura): void {
  c.components(a.html);
  c.addAttributes({ 'css-class': `${CLASSE_ASSINATURA} ${CLASSE_ASSINATURA}-${a.id}` });
  travarFilhos(c);
}

/** Rodape obrigatorio: nao pode ser apagado nem duplicado (o texto continua editavel). */
function protegerRodape(c: Bloco | undefined): void {
  if (!c) return;
  const visitar = (x: Bloco, dentro: boolean) => {
    const eRodape = String(x.getAttributes?.()['css-class'] ?? '').includes(CLASSE_RODAPE);
    if (eRodape || dentro) {
      x.set({ removable: false, copyable: false });
    }
    x.components().forEach((f: Bloco) => visitar(f, eRodape || dentro));
  };
  visitar(c, false);
}

function ehRodape(c: Bloco): boolean {
  let p: Bloco | undefined = c;
  while (p) {
    if (String(p.getAttributes?.()['css-class'] ?? '').includes(CLASSE_RODAPE)) return true;
    p = p.parent();
  }
  return false;
}

function procurar(raiz: Bloco | undefined, tag: string): Bloco[] {
  const r: Bloco[] = [];
  const visitar = (x: Bloco) => {
    if (x.get('tagName') === tag || x.get('type') === tag) r.push(x);
    x.components().forEach((f: Bloco) => visitar(f));
  };
  if (raiz) visitar(raiz);
  return r;
}

function dentroDe(c: Bloco, tag: string): boolean {
  let p = c.parent();
  while (p) {
    if (p.get('tagName') === tag || p.get('type') === tag) return true;
    p = p.parent();
  }
  return false;
}

function garantirFilho(pai: Bloco, tag: string): Bloco {
  const existente = pai
    .components()
    .find((c: Bloco) => c.get('tagName') === tag || c.get('type') === tag);
  return existente ?? (pai.components().add({ tagName: tag, type: tag }) as Bloco);
}

function conteudoTexto(c: Bloco | undefined): string {
  if (!c) return '';
  return (
    String(c.get('content') ?? '') +
    c
      .components()
      .map((x: Bloco) => String(x.get('content') ?? x.toHTML()))
      .join('')
  );
}

function escapar(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
