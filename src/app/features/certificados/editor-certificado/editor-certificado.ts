import { BreakpointObserver } from '@angular/cdk/layout';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { VariavelEmail } from '../../../core/models/emails.models';
import { VariaveisService } from '../../../core/variaveis/variaveis.service';
import { ImagemEscolhida } from '../../mailing/email-editor/email-editor';
import { DadosMidiaPicker, MidiaPickerDialog } from '../../mailing/midia-picker-dialog';
import { NotificacaoService } from '../../../shared/notificacao.service';
import { UnidadeAtualService } from '../../../shared/unidade-atual.service';
import { ElementoCertificado } from '../render/design-certificado';
import { renderizarCertificado } from '../render/render-certificado';
import { CanvasCertificado } from './canvas-certificado';
import { Checagem, checar, MedidasDesenho, medirResolucao } from './checagens';
import {
  comNomeLongo,
  DadosExemplo,
  dadosVazios,
  designSonda,
  fontesDoRender,
  lerSonda,
  pendentes,
  resolverLocal,
} from './dados-exemplo';
import {
  CATEGORIAS_CERTIFICADO,
  CategoriaCertificado,
  CertificadoTemplate,
  EditorCertificadoService,
  FonteDisponivel,
  ModoEdicaoCertificado,
  MolduraDisponivel,
  OpcoesDados,
} from './editor-certificado.service';
import { EstadoEditor, rotulo } from './estado-editor';
import { DadosFonteDialog, FonteDialog } from './fonte-dialog';
import { criarElemento, ItemAdicionar, LOGOTIPOS, OPCOES_ADICIONAR } from './novos-elementos';
import { PainelCamadas } from './painel-camadas';
import { PainelPropriedades } from './painel-propriedades';
import { DadosPreviaPdf, PreviaPdfDialog } from './previa-pdf-dialog';
import { RecursosEditor } from './recursos-editor';
import { DadosVersoes, VersoesDialog } from '../galeria/versoes-dialog';

type DestinoImagem = 'novo' | 'elemento' | 'fundo';

const ATALHOS: { teclas: string; acao: string }[] = [
  { teclas: 'Ctrl+Z / Ctrl+Shift+Z', acao: 'Desfazer / refazer' },
  { teclas: 'Ctrl+C / Ctrl+V / Ctrl+X', acao: 'Copiar / colar / recortar' },
  { teclas: 'Ctrl+D', acao: 'Duplicar' },
  { teclas: 'Ctrl+A', acao: 'Selecionar tudo' },
  { teclas: 'Delete', acao: 'Excluir' },
  { teclas: 'Setas (Shift: 10 mm, Alt: 0,1 mm)', acao: 'Mover' },
  { teclas: 'Ctrl+↑ / Ctrl+↓ (Shift: até o fim)', acao: 'Mudar a camada' },
  { teclas: 'Ctrl+S', acao: 'Salvar' },
  { teclas: 'Ctrl + / Ctrl − / Ctrl+0', acao: 'Zoom / ajustar à tela' },
  { teclas: 'Alt ao arrastar', acao: 'Sem encaixe nas guias' },
  { teclas: 'Shift ao redimensionar / girar', acao: 'Proporcional / de 15 em 15°' },
  { teclas: 'Esc', acao: 'Tirar a seleção' },
];

/**
 * Editor visual de certificados: pagina desenhada pela mesma funcao do PDF, paineis de elementos, camadas,
 * propriedades e checagens; frente e verso; previa em PDF com dados de exemplo, pessoa real ou nome longo.
 */
@Component({
  selector: 'app-editor-certificado',
  imports: [
    FormsModule,
    RouterLink,
    MatBadgeModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTabsModule,
    MatTooltipModule,
    CanvasCertificado,
    PainelCamadas,
    PainelPropriedades,
  ],
  templateUrl: './editor-certificado.html',
  styleUrls: ['./editor-certificado.scss', './editor-certificado-paineis.scss'],
})
export class EditorCertificado implements OnInit {
  private readonly api = inject(EditorCertificadoService);
  private readonly variaveisApi = inject(VariaveisService);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  private readonly destroy = inject(DestroyRef);
  protected readonly unidadeAtual = inject(UnidadeAtualService);

  protected readonly estado = new EstadoEditor();
  protected readonly opcoesAdicionar = OPCOES_ADICIONAR;
  protected readonly grupos = ['Textos', 'Imagens', 'Assinaturas', 'Formas', 'Evento'] as const;
  protected readonly logotipos = LOGOTIPOS;
  protected readonly categorias = CATEGORIAS_CERTIFICADO;
  protected readonly atalhos = ATALHOS;
  protected readonly rotulo = rotulo;
  protected readonly urlFontes = this.api.urlFontes;

  protected readonly celular = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 767px)')
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );
  protected readonly compacto = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 1179px)')
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );
  protected readonly painelEsquerdo = signal(false);
  protected readonly abaEsquerda = signal(0);

  // dados do modelo
  protected readonly template = signal<CertificadoTemplate | null>(null);
  protected readonly nome = signal('Novo certificado');
  protected readonly descricao = signal('');
  protected readonly unidadeId = signal<number | null>(null);
  protected readonly categoria = signal<CategoriaCertificado>('PARTICIPACAO');
  protected readonly modoEdicao = signal<ModoEdicaoCertificado>('LIVRE');
  protected readonly podeEditar = computed(() => this.template()?.podeEditar ?? true);
  /** Personalizacao de um modelo "so conteudo": layout travado, so os textos editaveis mudam. */
  protected readonly soConteudo = computed(() => !!this.template()?.layoutTravado);
  protected readonly unidadeNome = computed(
    () =>
      this.unidadeAtual.unidades().find((u) => u.id === this.unidadeId())?.nome ??
      'Todas as unidades',
  );

  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  private readonly revisaoSalva = signal(0);
  private readonly metaSalva = signal('');
  private readonly meta = computed(() =>
    JSON.stringify([
      this.nome(),
      this.descricao(),
      this.unidadeId(),
      this.categoria(),
      this.modoEdicao(),
    ]),
  );
  protected readonly alterado = computed(
    () => this.estado.revisao() !== this.revisaoSalva() || this.meta() !== this.metaSalva(),
  );

  // apoio
  protected readonly fontes = signal<FonteDisponivel[]>([]);
  protected readonly paleta = signal<string[]>([]);
  protected readonly molduras = signal<MolduraDisponivel[]>([]);
  protected readonly variaveis = signal<VariavelEmail[]>([]);
  protected readonly recursos = new RecursosEditor(
    (ref, unidade) => this.api.recurso(ref, unidade),
    () => this.unidadeId(),
  );

  // dados mostrados
  protected readonly opcoesDados = signal<OpcoesDados>({ unidadeId: null });
  private readonly dados = signal<DadosExemplo>(dadosVazios());
  private readonly fontesRender = computed(() => fontesDoRender(this.fontes()));
  protected readonly resolvido = computed(() =>
    resolverLocal(this.estado.design(), this.dados(), this.fontesRender()),
  );
  protected readonly rotuloDados = computed(() => {
    const o = this.opcoesDados();
    return o.nomeLongo
      ? 'Nome longo'
      : o.inscricao
        ? `Inscrição ${o.inscricao}`
        : 'Dados de exemplo';
  });

  // ferramentas
  protected readonly grade = signal(false);
  protected readonly regua = signal(true);
  protected readonly encaixe = signal(true);

  // checagens
  private readonly medidas = signal<MedidasDesenho | null>(null);
  private readonly naoCabemPagina = signal<string[]>([]);
  private readonly conhecidas = computed(() =>
    this.variaveis().length ? new Set(this.variaveis().map((v) => v.nome)) : null,
  );
  protected readonly checagens = computed<Checagem[]>(() =>
    checar(this.estado.design(), this.conhecidas(), this.medidas()),
  );
  protected readonly problemas = computed(
    () => this.checagens().filter((c) => c.nivel !== 'info').length,
  );

  /** Textos do celular (modo conteudo). */
  protected readonly textosEditaveis = computed(() =>
    this.estado.design().paginas.flatMap((p, i) =>
      p.elementos
        .filter((e): e is Extract<ElementoCertificado, { tipo: 'texto' }> => e.tipo === 'texto')
        .filter((e) => !this.soConteudo() || e.editavel)
        .map((e) => ({ pagina: i, e })),
    ),
  );

  private readonly canvas = viewChild<CanvasCertificado>('canvas');
  private readonly propriedades = viewChild<PainelPropriedades>('propriedades');
  private readonly entradaPdf = viewChild<ElementRef<HTMLInputElement>>('entradaPdf');
  private readonly entradaImagem = viewChild<ElementRef<HTMLInputElement>>('entradaImagem');
  private readonly medidor = viewChild<ElementRef<HTMLElement>>('medidor');
  private destinoUpload: DestinoImagem = 'novo';

  constructor() {
    this.destroy.onDestroy(() => this.recursos.limpar());

    // preenche no servidor os textos que o editor ainda nao conhece (debounce)
    let timer: ReturnType<typeof setTimeout> | undefined;
    let sondando = false;
    const sondar = async () => {
      if (sondando) return;
      const d = this.estado.design();
      const dados = this.dados();
      const p = pendentes(d, dados);
      if (!p.textos.length && !p.qr.length && !p.base) return;
      sondando = true;
      const opcoes = this.opcoesDados();
      try {
        const resp = await firstValueFrom(
          this.api.previa(designSonda(p.textos, p.qr, p.base, d.pagina), opcoes),
        );
        if (opcoes === this.opcoesDados()) {
          this.dados.set(lerSonda(resp, p.textos, p.qr, p.base, this.dados()));
        }
      } catch {
        if (opcoes.inscricao) {
          // inscricao que nao existe mais (ou de outro evento): volta aos dados de exemplo
          this.notificacao.aviso(
            'Não foi possível usar os dados dessa inscrição. Voltando aos dados de exemplo.',
          );
          this.trocarDados({ unidadeId: this.unidadeId() });
        } else {
          // texto com variavel invalida: fica como esta (a checagem avisa); nao tenta de novo
          const textos = new Map(this.dados().textos);
          const qr = new Map(this.dados().qr);
          p.textos.forEach((t) => textos.has(t) || textos.set(t, t));
          p.qr.forEach((c) => qr.has(c) || qr.set(c, ''));
          this.dados.update((x) => ({
            ...x,
            textos,
            qr,
            assinaturas: x.assinaturas ?? [],
            programacao: x.programacao ?? [],
            parceiros: x.parceiros ?? [],
          }));
        }
      } finally {
        sondando = false;
      }
    };
    effect(() => {
      this.estado.design();
      this.dados();
      if (this.carregando()) return;
      clearTimeout(timer);
      timer = setTimeout(() => void sondar(), 350);
    });

    // medidas para as checagens (textos que nao cabem, nome longo, resolucao), sem pressa
    let timerMedidas: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const r = this.resolvido();
      this.recursos.versao();
      const dados = this.dados();
      if (this.carregando() || this.celular()) return;
      clearTimeout(timerMedidas);
      timerMedidas = setTimeout(() => untracked(() => void this.medir(r.design, dados)), 900);
    });

    effect(() => {
      const u = this.unidadeId();
      untracked(() => this.carregarApoio(u));
    });

    // modelo novo: a unidade escolhida no topo (a lista de unidades chega depois)
    let unidadeDefinida = false;
    effect(() => {
      const atual = this.unidadeAtual.id();
      if (unidadeDefinida || this.route.snapshot.paramMap.get('id') !== 'novo' || atual === null)
        return;
      unidadeDefinida = true;
      untracked(() => {
        this.mudarUnidade(atual);
        this.metaSalva.set(this.meta());
      });
    });

    this.destroy.onDestroy(() => {
      clearTimeout(timer);
      clearTimeout(timerMedidas);
    });
  }

  ngOnInit(): void {
    this.api.molduras().subscribe((m) => this.molduras.set(m));
    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'novo') {
      this.api.buscar(Number(id)).subscribe({
        next: (t) => this.aplicarTemplate(t),
        error: () => void this.router.navigate(['/modelos-certificado']),
      });
    } else {
      const base = this.route.snapshot.queryParamMap.get('base');
      const nome =
        base === 'classico' || base === 'em-branco-retrato' ? base : ('em-branco' as const);
      this.api.exemplo(nome).subscribe((d) => {
        this.estado.carregar(d);
        this.carregando.set(false);
      });
    }
  }

  private aplicarTemplate(t: CertificadoTemplate): void {
    this.template.set(t);
    this.nome.set(t.nome);
    this.descricao.set(t.descricao ?? '');
    this.unidadeId.set(t.unidadeId);
    this.categoria.set(t.categoria);
    this.modoEdicao.set(t.modoEdicao);
    this.opcoesDados.set({ unidadeId: t.unidadeId });
    if (t.design) this.estado.carregar(t.design);
    this.revisaoSalva.set(this.estado.revisao());
    this.metaSalva.set(this.meta());
    this.carregando.set(false);
  }

  private carregarApoio(unidadeId: number | null): void {
    this.api.fontes(unidadeId).subscribe((f) => this.fontes.set(f));
    this.api.paleta(unidadeId).subscribe((p) => this.paleta.set(p));
    this.variaveisApi.lista('CERTIFICADO', unidadeId).subscribe((v) => this.variaveis.set(v));
  }

  protected mudarUnidade(id: number | null): void {
    this.unidadeId.set(id);
    this.trocarDados({ unidadeId: id });
  }

  private trocarDados(o: OpcoesDados): void {
    this.opcoesDados.set(o);
    this.dados.set(dadosVazios());
  }

  // ---------- medidas ----------

  private async medir(
    d: ReturnType<typeof resolverLocal>['design'],
    dados: DadosExemplo,
  ): Promise<void> {
    const alvo = this.medidor()?.nativeElement;
    if (!alvo) return;
    const opcoes = {
      urlFontes: this.urlFontes,
      recurso: this.recursos.url,
      modo: 'editor' as const,
    };
    try {
      const r1 = await renderizarCertificado(d, alvo, opcoes);
      const baixaResolucao = medirResolucao(alvo);
      const longo = resolverLocal(this.estado.design(), comNomeLongo(dados), this.fontesRender());
      const r2 = await renderizarCertificado(longo.design, alvo, opcoes);
      alvo.replaceChildren();
      this.medidas.set({
        naoCabem: new Set(r1.naoCabem),
        nomeLongoNaoCabe: new Set(r2.naoCabem),
        baixaResolucao,
      });
    } catch {
      // as checagens do desenho ficam de fora
    }
  }

  protected naoCabem(ids: string[]): void {
    this.naoCabemPagina.set(ids);
  }

  // ---------- elementos ----------

  protected adicionar(item: ItemAdicionar, extra?: string | number): void {
    if (item === 'imagem' && !extra) return;
    const e = criarElemento(item, this.estado.design(), extra);
    if (item === 'moldura') {
      // moldura vai para o fundo
      this.estado.alterar((d) => d.paginas[this.estado.paginaAtual()].elementos.unshift(e));
      this.estado.selecao.set([e.id]);
    } else {
      this.estado.adicionar(e);
    }
    if (this.compacto()) this.painelEsquerdo.set(false);
  }

  protected escolherImagem(destino: DestinoImagem): void {
    const unidadeId = this.unidadeId();
    if (!unidadeId) {
      this.enviarDoComputador(destino);
      return;
    }
    this.dialog
      .open<MidiaPickerDialog, DadosMidiaPicker, ImagemEscolhida>(MidiaPickerDialog, {
        data: { unidadeId, pedirAlt: false },
        width: '760px',
        maxWidth: '96vw',
      })
      .afterClosed()
      .subscribe((r) => {
        const id = r?.url.match(/publico\/arquivos\/([0-9a-fA-F-]{36})/)?.[1];
        if (id) this.usarImagem(destino, `arquivo:${id}`);
        else if (r) this.notificacao.aviso('Esta imagem não pode ser usada no certificado.');
      });
  }

  protected enviarDoComputador(destino: DestinoImagem): void {
    this.destinoUpload = destino;
    this.entradaImagem()?.nativeElement.click();
  }

  protected arquivoEscolhido(input: HTMLInputElement, pdf: boolean): void {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    this.api.enviarArquivo(f).subscribe((r) => {
      const ref = `arquivo:${r.id}`;
      if (pdf || r.contentType === 'application/pdf') {
        this.estado.alterar((d) => {
          d.paginas[this.estado.paginaAtual()].fundo = { tipo: 'pdf', arquivo: ref };
        });
      } else {
        this.usarImagem(this.destinoUpload, ref);
      }
    });
  }

  protected enviarPdfFundo(): void {
    this.entradaPdf()?.nativeElement.click();
  }

  private usarImagem(destino: DestinoImagem, ref: string): void {
    if (destino === 'novo') {
      this.adicionar('imagem', ref);
    } else if (destino === 'elemento') {
      this.estado.atualizarSelecionados((e) => {
        if (e.tipo === 'imagem') e.props.arquivo = ref;
      });
    } else {
      this.estado.alterar((d) => {
        const atual = d.paginas[this.estado.paginaAtual()].fundo;
        d.paginas[this.estado.paginaAtual()].fundo = {
          tipo: 'imagem',
          arquivo: ref,
          ajuste: atual.tipo === 'imagem' ? atual.ajuste : 'cobrir',
          opacidade: atual.tipo === 'imagem' ? atual.opacidade : 1,
        };
      });
    }
  }

  protected abrirFontes(): void {
    const unidadeId = this.unidadeId();
    if (!unidadeId) {
      this.notificacao.aviso('Escolha a unidade do modelo para enviar fontes.');
      return;
    }
    this.dialog
      .open<FonteDialog, DadosFonteDialog>(FonteDialog, {
        data: { unidadeId, unidadeNome: this.unidadeNome(), fontes: this.fontes() },
        width: '560px',
        maxWidth: '96vw',
      })
      .afterClosed()
      .subscribe(() => this.api.fontes(unidadeId).subscribe((f) => this.fontes.set(f)));
  }

  protected editarTexto(id: string): void {
    this.estado.selecionar(id);
    this.propriedades()?.focarTexto();
  }

  protected irPara(c: Checagem): void {
    this.estado.irParaPagina(c.pagina);
    if (c.elementoId) this.estado.selecionar(c.elementoId);
  }

  protected textoCelular(pagina: number, id: string, valor: string): void {
    this.estado.alterar((d) => {
      const e = d.paginas[pagina].elementos.find((x) => x.id === id);
      if (e?.tipo === 'texto') e.props.texto = valor;
    }, `texto:${id}`);
  }

  // ---------- previa e salvar ----------

  protected previaPdf(): void {
    this.dialog
      .open<PreviaPdfDialog, DadosPreviaPdf, OpcoesDados>(PreviaPdfDialog, {
        data: {
          design: this.estado.design(),
          opcoes: { ...this.opcoesDados(), unidadeId: this.unidadeId() },
        },
        width: '980px',
        maxWidth: '96vw',
      })
      .afterClosed()
      .subscribe((o) => {
        if (o && JSON.stringify(o) !== JSON.stringify(this.opcoesDados())) this.trocarDados(o);
      });
  }

  protected salvar(): void {
    if (this.salvando() || !this.podeEditar()) return;
    const nome = this.nome().trim();
    if (!nome) {
      this.notificacao.aviso('Dê um nome ao modelo antes de salvar.');
      return;
    }
    const corpo = {
      nome,
      descricao: this.descricao().trim() || null,
      unidadeId: this.unidadeId(),
      categoria: this.categoria(),
      modoEdicao: this.modoEdicao(),
      design: this.estado.design(),
    };
    const revisao = this.estado.revisao();
    const t = this.template();
    this.salvando.set(true);
    (t ? this.api.salvar(t.id, corpo) : this.api.criar(corpo)).subscribe({
      next: (r) => {
        this.salvando.set(false);
        this.template.set(r);
        this.revisaoSalva.set(revisao);
        this.metaSalva.set(this.meta());
        this.notificacao.sucesso(`Modelo salvo (versão ${r.versaoAtual}).`);
        if (!t)
          void this.router.navigate(['/modelos-certificado/visual', r.id], { replaceUrl: true });
      },
      error: () => this.salvando.set(false),
    });
  }

  protected abrirVersoes(): void {
    const t = this.template();
    if (!t) return;
    const data: DadosVersoes = {
      template: t,
      avisoRestaurar: this.alterado()
        ? 'As alterações não salvas no editor serão descartadas ao restaurar.'
        : undefined,
    };
    this.dialog
      .open(VersoesDialog, { data, width: '1000px', maxWidth: '96vw', autoFocus: false })
      .afterClosed()
      .subscribe((r?: CertificadoTemplate) => r && this.aplicarTemplate(r));
  }

  protected duplicarParaEditar(): void {
    const t = this.template();
    if (!t || this.salvando()) return;
    const unidadeId = t.fabrica ? this.unidadeAtual.id() : t.unidadeId;
    this.salvando.set(true);
    this.api.duplicar(t.id, { nome: null, unidadeId }).subscribe({
      next: (r) => {
        this.salvando.set(false);
        this.notificacao.sucesso(`Cópia criada: "${r.nome}". Agora é só editar.`);
        void this.router.navigate(['/modelos-certificado/visual', r.id], { replaceUrl: true });
        this.aplicarTemplate(r);
      },
      error: () => this.salvando.set(false),
    });
  }

  // ---------- teclado ----------

  @HostListener('window:beforeunload', ['$event'])
  protected antesDeSair(ev: BeforeUnloadEvent): void {
    if (this.alterado() && this.podeEditar()) ev.preventDefault();
  }

  @HostListener('document:keydown', ['$event'])
  protected teclado(ev: KeyboardEvent): void {
    if (this.celular() || this.dialog.openDialogs.length) return;
    const ctrl = ev.ctrlKey || ev.metaKey;
    const k = ev.key;
    if (ctrl && k.toLowerCase() === 's') {
      ev.preventDefault();
      this.salvar();
      return;
    }
    const alvo = ev.target as HTMLElement | null;
    if (
      alvo &&
      (alvo.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName) ||
        alvo.closest('.mat-mdc-menu-panel, .cdk-overlay-container'))
    ) {
      return;
    }
    if (!this.podeEditar()) return;
    const e = this.estado;
    const feito = () => ev.preventDefault();
    if (ctrl) {
      switch (k.toLowerCase()) {
        case 'z':
          if (ev.shiftKey) e.refazer();
          else e.desfazer();
          return feito();
        case 'y':
          e.refazer();
          return feito();
        case 'c':
          e.copiarSelecionados();
          return feito();
        case 'x':
          e.copiarSelecionados();
          e.excluirSelecionados();
          return feito();
        case 'v':
          e.colar();
          return feito();
        case 'd':
          e.duplicarSelecionados();
          return feito();
        case 'a':
          e.selecionarTodos();
          return feito();
        case '=':
        case '+':
          this.canvas()?.zoomMais();
          return feito();
        case '-':
          this.canvas()?.zoomMenos();
          return feito();
        case '0':
          this.canvas()?.ajustar();
          return feito();
        case 'arrowup':
          e.ordenar(ev.shiftKey ? 'frente' : 'subir');
          return feito();
        case 'arrowdown':
          e.ordenar(ev.shiftKey ? 'tras' : 'descer');
          return feito();
      }
      return;
    }
    const passo = ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1;
    switch (k) {
      case 'Delete':
      case 'Backspace':
        if (e.selecao().length) {
          e.excluirSelecionados();
          feito();
        }
        return;
      case 'Escape':
        e.selecionar(null);
        return;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
        if (!e.selecao().length) return;
        e.mover(
          k === 'ArrowLeft' ? -passo : k === 'ArrowRight' ? passo : 0,
          k === 'ArrowUp' ? -passo : k === 'ArrowDown' ? passo : 0,
        );
        feito();
        return;
    }
  }

  protected readonly zoom = signal(1);
}
