import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { filter, Observable, switchMap } from 'rxjs';
import {
  CargaEquipe,
  CertificadoResumo,
  ConfiguracaoCertificado,
  ElegivelCertificado,
  horas,
  ModeloCertificado,
  NOME_STATUS_CERTIFICADO,
  NOME_TIPO_CERTIFICADO,
  PainelCertificados,
  TipoCertificado,
} from '../../core/models/certificados.models';
import { Evento } from '../../core/models/eventos.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { ExportacaoService } from '../../shared/exportacao.service';
import { NotificacaoService } from '../../shared/notificacao.service';
import { MotivoDialog } from '../eventos/motivo-dialog';
import { InscricaoDetalheDialog } from '../inscricoes-evento/inscricao-detalhe-dialog';
import { CertificadosService } from './certificados.service';
import { mensagemDeErro } from './modelo-certificado-editor';
import { ModelosDoEvento, TIPOS } from './modelos-do-evento';
import { PreviaCertificadoDialog } from './previa-dialog';

type Filtro = 'TODOS' | 'A_EMITIR' | 'EMITIDOS' | 'SEM_DIREITO';

/** Aba "Certificados" do evento: configuracao (gestao) e emissao/acompanhamento (organizacao). */
@Component({
  selector: 'app-aba-certificados',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTooltipModule,
    ModelosDoEvento,
  ],
  templateUrl: './aba-certificados.html',
  styleUrls: ['../eventos/abas.scss', './aba-certificados.scss'],
})
export class AbaCertificados {
  readonly evento = input.required<Evento>();
  /** Gestao do evento: altera a configuracao. */
  readonly podeConfigurar = input(false);

  private readonly service = inject(CertificadosService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly exportacao = inject(ExportacaoService);
  private readonly router = inject(Router);
  /** Configuracao como esta no servidor (para saber se ha alteracao a salvar antes de personalizar). */
  private readonly configSalva = signal('');

  protected readonly nomeTipo = NOME_TIPO_CERTIFICADO;
  protected readonly nomeStatus = NOME_STATUS_CERTIFICADO;
  protected readonly horas = horas;

  protected readonly config = signal<ConfiguracaoCertificado | null>(null);
  protected readonly modelos = signal<ModeloCertificado[]>([]);
  protected readonly imagens = signal<Record<string, string>>({});
  protected readonly salvando = signal(false);
  protected readonly gerandoPrevia = signal(false);
  protected tipoPrevia: TipoCertificado = 'PARTICIPANTE';

  protected readonly painel = signal<PainelCertificados | null>(null);
  protected readonly carregando = signal(false);
  protected readonly ocupado = signal(false);
  protected readonly filtro = signal<Filtro>('TODOS');
  protected readonly termo = signal('');
  protected readonly selecionados = signal<Set<string>>(new Set());
  protected enviarEmail = true;

  private sondagem?: ReturnType<typeof setTimeout>;

  protected readonly emAndamento = computed(() => this.painel()?.emissao?.status === 'PROCESSANDO');

  /** O modelo dos participantes e um termo de posse (um termo por comissao, sem exigir frequencia). */
  protected readonly termoPosse = computed(() => !!this.painel()?.termoPosse);
  /** "termo(s) de posse" ou "certificado(s)", para os textos da tela. */
  protected readonly documento = computed(() =>
    this.termoPosse() ? 'termo(s) de posse' : 'certificado(s)',
  );
  /** Inscritos sem comissao da posse escolhida (o termo deles nao sai). */
  protected readonly semComissao = computed(() =>
    (this.painel()?.participantes ?? []).filter((x) => x.pendencia === 'ESCOLHER_COMISSAO'),
  );
  protected readonly equipeSemModelo = computed(
    () => (this.painel()?.equipe ?? []).filter((x) => x.pendencia === 'MODELO_EQUIPE').length,
  );
  /** Ano da posse (inicio do evento), para o texto padrao do mandato. */
  protected readonly anoPosse = computed(() => new Date(this.evento().dataInicio).getFullYear());
  /** A posse ja comecou: da para revogar os termos de quem faltou. */
  protected readonly posseAconteceu = computed(
    () => new Date(this.evento().dataInicio).getTime() <= Date.now(),
  );

  protected readonly participantes = computed(() =>
    this.filtrar(this.painel()?.participantes ?? []),
  );
  protected readonly equipe = computed(() => this.filtrar(this.painel()?.equipe ?? []));

  protected readonly contagem = computed(() => {
    const todos = [...(this.painel()?.participantes ?? []), ...(this.painel()?.equipe ?? [])];
    return {
      TODOS: todos.length,
      A_EMITIR: todos.filter((x) => this.aEmitir(x)).length,
      EMITIDOS: todos.filter((x) => x.certificado?.status === 'VALIDO').length,
      SEM_DIREITO: todos.filter((x) => !x.elegivel).length,
    } satisfies Record<Filtro, number>;
  });

  protected readonly naoEnviados = computed(
    () =>
      [...(this.painel()?.participantes ?? []), ...(this.painel()?.equipe ?? [])].filter(
        (x) => x.certificado?.status === 'VALIDO' && !x.certificado.enviadoPorEmailEm,
      ).length,
  );

  constructor() {
    effect(() => {
      const id = this.evento().id;
      untracked(() => {
        this.service.configuracao(id).subscribe((c) => {
          this.config.set(c);
          this.configSalva.set(JSON.stringify(c));
          this.carregarImagens(c);
        });
        if (this.podeConfigurar()) this.service.modelos().subscribe((l) => this.modelos.set(l));
        this.carregar();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.sondagem);
      Object.values(this.imagens()).forEach((u) => URL.revokeObjectURL(u));
    });
  }

  // ------------------------------------------------------------------ configuracao

  protected alterar<K extends keyof ConfiguracaoCertificado>(
    campo: K,
    valor: ConfiguracaoCertificado[K],
  ): void {
    const c = this.config();
    if (c) this.config.set({ ...c, [campo]: valor });
  }

  protected adicionarAssinatura(): void {
    const c = this.config();
    if (c && c.assinaturas.length < 4) {
      this.alterar('assinaturas', [...c.assinaturas, { nome: '', cargo: '', arquivoId: null }]);
    }
  }

  protected removerAssinatura(i: number): void {
    const c = this.config();
    if (c)
      this.alterar(
        'assinaturas',
        c.assinaturas.filter((_, j) => j !== i),
      );
  }

  protected alterarAssinatura(i: number, campo: 'nome' | 'cargo', valor: string): void {
    const c = this.config();
    if (c)
      this.alterar(
        'assinaturas',
        c.assinaturas.map((a, j) => (j === i ? { ...a, [campo]: valor } : a)),
      );
  }

  protected enviarImagem(i: number, ev: Event): void {
    const entrada = ev.target as HTMLInputElement;
    const arquivo = entrada.files?.[0];
    entrada.value = '';
    if (!arquivo) return;
    if (arquivo.size > 1024 * 1024) {
      this.notificacao.aviso('A imagem da assinatura deve ter até 1 MB.');
      return;
    }
    this.service.enviarAssinatura(this.evento().id, arquivo).subscribe((r) => {
      this.imagens.update((m) => ({ ...m, [r.id]: URL.createObjectURL(arquivo) }));
      const c = this.config();
      if (c)
        this.alterar(
          'assinaturas',
          c.assinaturas.map((a, j) => (j === i ? { ...a, arquivoId: r.id } : a)),
        );
    });
  }

  protected tirarImagem(i: number): void {
    const c = this.config();
    if (c)
      this.alterar(
        'assinaturas',
        c.assinaturas.map((a, j) => (j === i ? { ...a, arquivoId: null } : a)),
      );
  }

  private carregarImagens(c: ConfiguracaoCertificado): void {
    for (const a of c.assinaturas) {
      if (a.arquivoId && !this.imagens()[a.arquivoId]) {
        const id = a.arquivoId;
        this.service.imagemAssinatura(this.evento().id, id).subscribe((b) => {
          this.imagens.update((m) => ({ ...m, [id]: URL.createObjectURL(b) }));
        });
      }
    }
  }

  private validarConfig(c: ConfiguracaoCertificado): boolean {
    if (c.assinaturas.some((a) => !a.nome.trim())) {
      this.notificacao.aviso('Informe o nome de quem assina (ou remova a assinatura vazia).');
      return false;
    }
    return true;
  }

  protected salvar(): void {
    const c = this.config();
    if (!c || !this.validarConfig(c)) return;
    this.salvando.set(true);
    this.service.salvarConfiguracao(this.evento().id, c).subscribe({
      next: (r) => {
        this.config.set(r);
        this.configSalva.set(JSON.stringify(r));
        this.salvando.set(false);
        this.notificacao.sucesso('Configuração dos certificados salva.');
        this.carregar();
      },
      error: () => this.salvando.set(false),
    });
  }

  protected alterarVarios(mudancas: Partial<ConfiguracaoCertificado>): void {
    const c = this.config();
    if (c) this.config.set({ ...c, ...mudancas });
  }

  protected previaDe(tipo: TipoCertificado): void {
    this.tipoPrevia = tipo;
    this.previa();
  }

  /** Salva o que mudou (a copia sai do modelo escolhido) e abre a copia do evento no editor. */
  protected personalizar(tipo: TipoCertificado): void {
    const c = this.config();
    if (!c || !this.validarConfig(c)) return;
    const id = this.evento().id;
    const alterado = JSON.stringify(c) !== this.configSalva();
    this.salvando.set(true);
    (alterado
      ? this.service
          .salvarConfiguracao(id, c)
          .pipe(switchMap(() => this.service.personalizar(id, tipo)))
      : this.service.personalizar(id, tipo)
    ).subscribe({
      next: (t) => {
        this.salvando.set(false);
        this.notificacao.sucesso('Cópia criada para este evento. Ajuste no editor e salve.');
        void this.router.navigate(['/modelos-certificado/visual', t.id]);
      },
      error: () => this.salvando.set(false),
    });
  }

  protected voltarAoModelo(tipo: TipoCertificado): void {
    const rotulo = TIPOS.find((t) => t.tipo === tipo)?.rotulo ?? '';
    confirmar(this.dialog, {
      titulo: 'Voltar ao modelo da unidade?',
      mensagem: `A personalização de "${rotulo}" deixa de valer neste evento. Certificados já emitidos não mudam.`,
      confirmar: 'Voltar ao modelo',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.voltarAoModelo(this.evento().id, tipo)),
        switchMap(() => this.service.configuracao(this.evento().id)),
      )
      .subscribe((salva) => {
        const c = this.config();
        const campos = {
          templateParticipanteId: salva.templateParticipanteId,
          templatePalestranteId: salva.templatePalestranteId,
          templateOrganizadorId: salva.templateOrganizadorId,
        };
        this.config.set(c ? { ...c, ...campos } : salva);
        this.configSalva.set(JSON.stringify(salva));
        this.notificacao.sucesso('O tipo voltou ao modelo da unidade.');
      });
  }

  protected previa(): void {
    const c = this.config();
    if (!c || !this.validarConfig(c)) return;
    this.gerandoPrevia.set(true);
    this.service.previa(this.evento().id, this.tipoPrevia, c).subscribe({
      next: (pdf) => {
        this.gerandoPrevia.set(false);
        this.dialog.open(PreviaCertificadoDialog, {
          data: { titulo: 'Prévia: ' + this.nomeTipo[this.tipoPrevia], pdf },
          width: '1000px',
          maxWidth: '96vw',
        });
      },
      error: async (e) => {
        this.gerandoPrevia.set(false);
        this.notificacao.aviso(await mensagemDeErro(e));
      },
    });
  }

  // ------------------------------------------------------------------ painel e emissao

  protected carregar(): void {
    clearTimeout(this.sondagem);
    this.carregando.set(true);
    this.service.painel(this.evento().id).subscribe({
      next: (p) => {
        this.painel.set(p);
        this.carregando.set(false);
        this.limparSelecao(p);
        if (p.emissao?.status === 'PROCESSANDO') this.acompanhar(p.emissao.id);
      },
      error: () => this.carregando.set(false),
    });
  }

  /** Consulta o progresso a cada 2 segundos ate terminar. */
  private acompanhar(emissaoId: number): void {
    clearTimeout(this.sondagem);
    this.sondagem = setTimeout(() => {
      this.service.emissao(this.evento().id, emissaoId).subscribe((em) => {
        const p = this.painel();
        if (p) this.painel.set({ ...p, emissao: em });
        if (em.status === 'PROCESSANDO') {
          this.acompanhar(emissaoId);
        } else {
          if (em.falhas) this.notificacao.aviso(`Emissão concluída com ${em.falhas} falha(s).`);
          else this.notificacao.sucesso(`${em.emitidos} ${this.documento()} emitido(s).`);
          this.carregar();
        }
      });
    }, 2000);
  }

  private filtrar(lista: ElegivelCertificado[]): ElegivelCertificado[] {
    const f = this.filtro();
    const t = normalizar(this.termo());
    return lista.filter((x) => {
      if (f === 'A_EMITIR' && !this.aEmitir(x)) return false;
      if (f === 'EMITIDOS' && x.certificado?.status !== 'VALIDO') return false;
      if (f === 'SEM_DIREITO' && x.elegivel) return false;
      return (
        !t ||
        normalizar(x.nome).includes(t) ||
        (x.email ?? '').toLowerCase().includes(t) ||
        normalizar(x.comissaoPosse ?? '').includes(t)
      );
    });
  }

  protected rotuloStatus(c: CertificadoResumo): string {
    return this.nomeStatus[c.status];
  }

  protected aEmitir(x: ElegivelCertificado): boolean {
    return x.elegivel && x.certificado?.status !== 'VALIDO';
  }

  /** Termo de posse: uma linha por comissao, entao a chave leva a comissao. */
  protected chave(x: ElegivelCertificado): string {
    if (!x.inscricaoId) return 'e' + x.equipeId;
    return 'i' + x.inscricaoId + (x.comissaoPosseId ? 'c' + x.comissaoPosseId : '');
  }

  protected selecionado(x: ElegivelCertificado): boolean {
    return this.selecionados().has(this.chave(x));
  }

  protected alternar(x: ElegivelCertificado, marcado: boolean): void {
    const s = new Set(this.selecionados());
    if (marcado) s.add(this.chave(x));
    else s.delete(this.chave(x));
    this.selecionados.set(s);
  }

  protected selecionarVisiveis(): void {
    const s = new Set(this.selecionados());
    [...this.participantes(), ...this.equipe()]
      .filter((x) => this.aEmitir(x))
      .forEach((x) => s.add(this.chave(x)));
    this.selecionados.set(s);
  }

  private limparSelecao(p: PainelCertificados): void {
    const validas = new Set(
      [...p.participantes, ...p.equipe].filter((x) => this.aEmitir(x)).map((x) => this.chave(x)),
    );
    this.selecionados.set(new Set([...this.selecionados()].filter((k) => validas.has(k))));
  }

  protected emitirTodos(): void {
    const n = this.contagem().A_EMITIR;
    confirmar(this.dialog, {
      titulo: this.termoPosse() ? 'Emitir termos de posse' : 'Emitir certificados',
      mensagem:
        `Emitir ${n} ${this.documento()} para todos que têm direito e ainda não receberam?` +
        (this.enviarEmail ? ' Cada pessoa recebe o PDF por e-mail.' : ''),
      confirmar: 'Emitir',
    })
      .pipe(filter(Boolean))
      .subscribe(() => this.iniciar({ inscricaoIds: [], equipeIds: [], todosElegiveis: true }));
  }

  protected emitirSelecionados(): void {
    this.iniciar({ ...alvosDaSelecao([...this.selecionados()]), todosElegiveis: false });
  }

  private iniciar(alvos: {
    inscricaoIds: number[];
    equipeIds: number[];
    todosElegiveis: boolean;
    termos?: { inscricaoId: number; comissaoId: number }[];
  }): void {
    this.ocupado.set(true);
    this.service.emitir(this.evento().id, { ...alvos, enviarEmail: this.enviarEmail }).subscribe({
      next: (em) => {
        this.ocupado.set(false);
        this.selecionados.set(new Set());
        const p = this.painel();
        if (p) this.painel.set({ ...p, emissao: em });
        this.acompanhar(em.id);
      },
      error: () => this.ocupado.set(false),
    });
  }

  protected emitirUm(x: ElegivelCertificado): void {
    this.executar(
      this.service.emitirUm(this.evento().id, {
        inscricaoId: x.inscricaoId,
        equipeId: x.equipeId,
        comissaoId: x.comissaoPosseId ?? null,
      }),
      x.comissaoPosseId ? 'Termo de posse emitido.' : 'Certificado emitido.',
    );
  }

  protected ver(x: ElegivelCertificado): void {
    if (x.certificado)
      this.exportacao.abrir(this.service.urlPdf(this.evento().id, x.certificado.id));
  }

  protected reemitir(x: ElegivelCertificado): void {
    const c = x.certificado;
    if (!c) return;
    confirmar(this.dialog, {
      titulo: 'Reemitir certificado',
      mensagem: `Gerar nova versão para ${x.nome} com os dados atuais? O código ${c.codigo} deixa de valer.`,
      confirmar: 'Reemitir',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ocupado.set(true);
          return this.service.reemitir(this.evento().id, c.id);
        }),
      )
      .subscribe({
        next: () => this.concluir('Nova versão emitida.'),
        error: () => this.ocupado.set(false),
      });
  }

  protected revogar(x: ElegivelCertificado): void {
    const c = x.certificado;
    if (!c) return;
    this.dialog
      .open(MotivoDialog, {
        data: {
          titulo: 'Revogar certificado',
          mensagem: `O certificado de ${x.nome} passa a aparecer como revogado na validação, com o motivo.`,
          confirmar: 'Revogar',
        },
      })
      .afterClosed()
      .pipe(
        filter((m): m is string => !!m),
        switchMap((motivo) => {
          this.ocupado.set(true);
          return this.service.revogar(this.evento().id, c.id, motivo);
        }),
      )
      .subscribe({
        next: () => this.concluir('Certificado revogado.'),
        error: () => this.ocupado.set(false),
      });
  }

  /** Abre a ficha da inscricao para escolher as comissoes da posse. */
  protected escolherComissao(x: ElegivelCertificado): void {
    if (!x.inscricaoId) return;
    this.dialog
      .open(InscricaoDetalheDialog, {
        data: {
          eventoId: this.evento().id,
          inscricaoId: x.inscricaoId,
          somenteLeitura: false,
          termoPosse: true,
        },
        maxWidth: '96vw',
      })
      .afterClosed()
      .subscribe(() => this.carregar());
  }

  /** Termo de posse: revoga os termos de quem nao tem presenca registrada no check-in. */
  protected revogarAusentes(): void {
    confirmar(this.dialog, {
      titulo: 'Revogar termos de quem faltou',
      mensagem:
        'Os termos de posse válidos de quem não tem presença registrada no check-in passam a aparecer ' +
        'como revogados na validação, com o motivo "Não compareceu à posse". Confira as presenças antes.',
      confirmar: 'Revogar termos',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ocupado.set(true);
          return this.service.revogarAusentes(this.evento().id);
        }),
      )
      .subscribe({
        next: (r) =>
          this.concluir(
            r.revogados
              ? `${r.revogados} termo(s) revogado(s). ${r.mantidos} continuam válidos.`
              : 'Nenhum termo revogado: todos têm presença registrada.',
          ),
        error: () => this.ocupado.set(false),
      });
  }

  protected enviarUm(x: ElegivelCertificado): void {
    if (!x.certificado) return;
    this.enviar({ certificadoIds: [x.certificado.id], todosNaoEnviados: false });
  }

  protected enviarNaoEnviados(): void {
    confirmar(this.dialog, {
      titulo: 'Enviar certificados',
      mensagem: `Enviar por e-mail os ${this.naoEnviados()} certificado(s) válidos que ainda não foram enviados?`,
      confirmar: 'Enviar',
    })
      .pipe(filter(Boolean))
      .subscribe(() => this.enviar({ certificadoIds: null, todosNaoEnviados: true }));
  }

  private enviar(dados: { certificadoIds: number[] | null; todosNaoEnviados: boolean }): void {
    this.ocupado.set(true);
    this.service.enviar(this.evento().id, dados).subscribe({
      next: (r) => {
        this.ocupado.set(false);
        const sem = r.semEmail ? ` ${r.semEmail} sem e-mail cadastrado.` : '';
        if (r.enfileirados)
          this.notificacao.sucesso(`${r.enfileirados} e-mail(s) na fila de envio.${sem}`);
        else this.notificacao.aviso(`Nenhum e-mail enviado.${sem}`);
      },
      error: () => this.ocupado.set(false),
    });
  }

  protected baixarZip(): void {
    this.exportacao.baixarDe(
      this.service.urlZip(this.evento().id),
      {},
      'certificados.zip',
      'Arquivo ZIP baixado.',
    );
  }

  private executar(req: Observable<unknown>, mensagem: string): void {
    this.ocupado.set(true);
    req.subscribe({ next: () => this.concluir(mensagem), error: () => this.ocupado.set(false) });
  }

  private concluir(mensagem: string): void {
    this.ocupado.set(false);
    this.notificacao.sucesso(mensagem);
    this.carregar();
  }

  protected readonly cargas: { valor: CargaEquipe; rotulo: string }[] = [
    {
      valor: 'SESSAO_OU_EVENTO',
      rotulo: 'A da atividade em que atuou (ou a do evento, se não houver)',
    },
    { valor: 'EVENTO', rotulo: 'A carga horária total do evento' },
  ];
}

/** Separa as chaves selecionadas em inscricoes, equipe e termos de posse (inscricao + comissao). */
export function alvosDaSelecao(chaves: string[]): {
  inscricaoIds: number[];
  equipeIds: number[];
  termos: { inscricaoId: number; comissaoId: number }[];
} {
  const inscricaoIds: number[] = [];
  const equipeIds: number[] = [];
  const termos: { inscricaoId: number; comissaoId: number }[] = [];
  for (const k of chaves) {
    const termo = /^i(\d+)c(\d+)$/.exec(k);
    if (termo) termos.push({ inscricaoId: Number(termo[1]), comissaoId: Number(termo[2]) });
    else if (k.startsWith('i')) inscricaoIds.push(Number(k.slice(1)));
    else if (k.startsWith('e')) equipeIds.push(Number(k.slice(1)));
  }
  return { inscricaoIds, equipeIds, termos };
}

function normalizar(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
