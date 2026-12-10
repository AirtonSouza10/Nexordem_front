import { DatePipe, DecimalPipe, Location } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { debounceTime, filter, firstValueFrom, Subject, switchMap } from 'rxjs';
import {
  Campanha,
  campanhaEditavel,
  CampanhaRequest,
  CategoriaContato,
  MarcaUnidade,
  RemetenteMailing,
  ContagemDestinatarios,
  Contato,
  ROTULO_STATUS_CAMPANHA,
  TemplateResumo,
  TipoDestinatario,
  VerificacaoEmail,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, PageHeader, StatusBadge } from '../../shared/ui';
import { CampanhaAcompanhamento } from './campanha-acompanhamento';
import { CampanhaDestinatarios } from './campanha-destinatarios';
import { ChecagensLista } from './checagens-lista';
import { EnvioTesteDialog } from './envio-teste-dialog';
import { MailingService } from './mailing.service';
import { PreviaEmailDialog } from './previa-email-dialog';
import { preencherExemplo } from './templates-apoio';
import { VariavelDialog } from './variavel-dialog';

const PASSOS = ['Configuração', 'Destinatários', 'Conteúdo', 'Revisão', 'Envio'] as const;

/** Data e hora de agora em Brasilia, no formato dos campos (yyyy-MM-dd e HH:mm). */
export function agoraEmBrasilia(): { data: string; hora: string } {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return { data: `${v('year')}-${v('month')}-${v('day')}`, hora: `${v('hour')}:${v('minute')}` };
}

/**
 * Campanha: assistente em 5 passos enquanto e rascunho (ou agendada) e acompanhamento do envio depois do
 * disparo.
 */
@Component({
  selector: 'app-campanha-pagina',
  imports: [
    MatSelectModule,
    MatSlideToggleModule,
    DatePipe,
    DecimalPipe,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatRadioModule,
    MatTooltipModule,
    PageHeader,
    StatusBadge,
    ChecagensLista,
    CampanhaAcompanhamento,
    CampanhaDestinatarios,
  ],
  templateUrl: './campanha-pagina.html',
  styleUrl: './campanha-pagina.scss',
  // rastreamento (fora do .scss para caber no limite de estilo por arquivo)
  styles: `
    .rastreio {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 24px;
      border: 0;
      padding: 0;
      legend {
        margin-bottom: 8px;
        font-weight: 600;
      }
    }
    .aviso-rastreio {
      display: flex;
      gap: 8px;
      width: 100%;
      margin: 0;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--nx-warning-bg);
      color: var(--nx-warning-text);
      font-size: 13px;
    }
  `,
})
export class CampanhaPagina {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);

  /** /mailing/campanhas/:campanhaId (ausente em /nova). */
  readonly campanhaId = input<string>();
  /** ?passo=0..4 */
  readonly passoInicial = input<string>(undefined, { alias: 'passo' });

  protected readonly passos = PASSOS;
  protected readonly rotuloStatus = ROTULO_STATUS_CAMPANHA;
  protected readonly passo = signal(0);
  protected readonly campanha = signal<Campanha | null>(null);
  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly disparada = computed(() => {
    const c = this.campanha();
    return !!c && !campanhaEditavel(c.status);
  });

  // passo 1
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    assunto: ['', Validators.maxLength(250)],
    preHeader: ['', Validators.maxLength(250)],
    remetenteNome: ['', Validators.maxLength(120)],
    remetenteEmail: [''],
    responderPara: ['', [Validators.email, Validators.maxLength(150)]],
    rastrearAberturas: [false],
    rastrearCliques: [false],
  });

  /** Remetentes verificados da unidade (vazio = so o padrao do sistema). */
  protected readonly remetentes = signal<RemetenteMailing[]>([]);

  // passo 2
  protected readonly tipo = signal<TipoDestinatario>('CATEGORIAS');
  protected readonly categorias = signal<CategoriaContato[]>([]);
  protected readonly categoriaIds = signal<number[]>([]);
  protected readonly contatosEscolhidos = signal<{ id: number; nome: string; email: string }[]>([]);
  protected readonly individual = signal<'contato' | 'email'>('contato');
  protected readonly contatoIndividual = signal<{ id: number; nome: string; email: string } | null>(
    null,
  );
  protected readonly emailAvulso = signal('');
  protected readonly nomeAvulso = signal('');
  protected readonly contagem = signal<ContagemDestinatarios | null>(null);
  protected readonly contando = signal(false);
  private readonly recontar = new Subject<void>();
  private destinosAlterados = false;

  // passo 3
  protected readonly templates = signal<TemplateResumo[]>([]);
  protected readonly escolhendoTemplate = signal(false);

  protected readonly marca = signal<MarcaUnidade | null>(null);
  protected readonly htmlMiniatura = computed(() =>
    preencherExemplo(this.campanha()?.html ?? '', this.marca()),
  );

  // passo 4
  protected readonly verificacao = signal<VerificacaoEmail | null>(null);

  // passo 5
  protected readonly modoEnvio = signal<'agora' | 'agendar'>('agora');
  protected readonly dataAgenda = signal('');
  protected readonly horaAgenda = signal('');
  protected readonly reagendando = signal(false);

  constructor() {
    effect(() => {
      const unidadeId = this.unidadeAtual.id();
      const id = this.campanhaId();
      untracked(() => this.iniciar(unidadeId, id));
    });
    this.recontar
      .pipe(
        debounceTime(300),
        filter(() => !!this.unidadeAtual.id()),
        switchMap(() => {
          this.contando.set(true);
          return this.service.contarDestinatarios(this.destinos());
        }),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (c) => {
          this.contagem.set(c);
          this.contando.set(false);
        },
        error: () => this.contando.set(false),
      });
  }

  private async iniciar(unidadeId: number | null, id: string | undefined): Promise<void> {
    if (!unidadeId) return;
    this.carregando.set(true);
    this.passo.set(0);
    this.campanha.set(null);
    this.contagem.set(null);
    this.escolhendoTemplate.set(false);
    this.service.categorias(unidadeId).subscribe((c) => this.categorias.set(c));
    this.service
      .remetentes(unidadeId)
      .subscribe((r) => this.remetentes.set(r.filter((x) => x.verificado)));
    this.service.marca(unidadeId).subscribe((m) => this.marca.set(m));
    if (id) {
      try {
        const c = await firstValueFrom(this.service.campanha(Number(id)));
        this.aplicar(c);
        const p = Number(this.passoInicial());
        if (!Number.isNaN(p) && p >= 0 && p < PASSOS.length) this.irDireto(p);
      } catch {
        this.router.navigate(['/mailing/campanhas']);
        return;
      }
    } else {
      this.form.reset({ remetenteNome: this.unidadeAtual.unidade()?.nome ?? '' });
    }
    this.carregando.set(false);
    this.recontar.next();
  }

  /** Carrega a campanha nos campos do assistente. */
  private aplicar(c: Campanha): void {
    this.campanha.set(c);
    this.form.reset({
      nome: c.nome,
      assunto: c.assunto ?? '',
      preHeader: c.preHeader ?? '',
      remetenteNome: c.remetenteNome ?? '',
      remetenteEmail: c.remetenteEmail ?? '',
      responderPara: c.responderPara ?? '',
      rastrearAberturas: c.rastrearAberturas,
      rastrearCliques: c.rastrearCliques,
    });
    this.tipo.set(c.tipoDestinatario);
    this.categoriaIds.set(c.categorias.map((x) => x.id));
    if (c.tipoDestinatario === 'CONTATOS') {
      this.contatosEscolhidos.set(c.contatos);
    } else if (c.tipoDestinatario === 'INDIVIDUAL') {
      this.contatoIndividual.set(c.contatos[0] ?? null);
      this.individual.set(c.emailAvulso ? 'email' : 'contato');
      this.emailAvulso.set(c.emailAvulso ?? '');
      this.nomeAvulso.set(c.nomeAvulso ?? '');
    }
    this.destinosAlterados = false;
    if (c.status === 'AGENDADA' && c.agendadaPara) {
      this.modoEnvio.set('agendar');
      this.dataAgenda.set(c.agendadaPara.slice(0, 10));
      this.horaAgenda.set(c.agendadaPara.slice(11, 16));
    }
  }

  // ------------------------------ navegacao ------------------------------

  protected async irPara(n: number): Promise<void> {
    if (n === this.passo()) return;
    if (!(await this.salvar())) return;
    this.irDireto(n);
  }

  private irDireto(n: number): void {
    this.passo.set(n);
    this.location.replaceState(
      this.campanha()
        ? `/mailing/campanhas/${this.campanha()!.id}?passo=${n}`
        : '/mailing/campanhas/nova',
    );
    if (n === 2 && !this.campanha()?.html) this.carregarTemplates();
    if (n === 3) this.verificar();
    if (n === 4) {
      this.verificar();
      if (!this.dataAgenda()) {
        const a = agoraEmBrasilia();
        this.dataAgenda.set(a.data);
        const [h] = a.hora.split(':').map(Number);
        this.horaAgenda.set(`${String(Math.min(23, h + 1)).padStart(2, '0')}:00`);
      }
    }
  }

  // ------------------------------ salvar ------------------------------

  private destinos() {
    const tipo = this.tipo();
    return {
      unidadeId: this.unidadeAtual.id()!,
      tipoDestinatario: tipo,
      categoriaIds: tipo === 'CATEGORIAS' ? this.categoriaIds() : [],
      contatoIds:
        tipo === 'CONTATOS'
          ? this.contatosEscolhidos().map((c) => c.id)
          : tipo === 'INDIVIDUAL' && this.individual() === 'contato' && this.contatoIndividual()
            ? [this.contatoIndividual()!.id]
            : [],
      emailAvulso:
        tipo === 'INDIVIDUAL' && this.individual() === 'email' ? this.emailAvulso().trim() : null,
      nomeAvulso:
        tipo === 'INDIVIDUAL' && this.individual() === 'email' ? this.nomeAvulso().trim() : null,
    };
  }

  /** Grava configuracao e destinatarios (cria a campanha no primeiro salvamento). */
  protected async salvar(avisar = false): Promise<boolean> {
    const c = this.campanha();
    if (c && !campanhaEditavel(c.status)) return true;
    if (c && !this.form.dirty && !this.destinosAlterados && !avisar) return true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.passo.set(0);
      this.notificacao.aviso('Dê um nome à campanha (e confira o e-mail de resposta).');
      return false;
    }
    const v = this.form.getRawValue();
    const dados: CampanhaRequest = {
      ...this.destinos(),
      nome: v.nome.trim(),
      assunto: v.assunto,
      preHeader: v.preHeader,
      remetenteNome: v.remetenteNome,
      remetenteEmail: v.remetenteEmail || null,
      responderPara: v.responderPara,
      rastrearAberturas: v.rastrearAberturas,
      rastrearCliques: v.rastrearCliques,
    };
    this.salvando.set(true);
    try {
      const salva = await firstValueFrom(
        c ? this.service.atualizarCampanha(c.id, dados) : this.service.criarCampanha(dados),
      );
      this.aplicar(salva);
      if (!c) this.location.replaceState(`/mailing/campanhas/${salva.id}?passo=${this.passo()}`);
      if (avisar) this.notificacao.sucesso('Campanha salva.');
      return true;
    } catch {
      return false;
    } finally {
      this.salvando.set(false);
    }
  }

  // ------------------------------ passo 1 ------------------------------

  protected async variavelNoAssunto(campo: HTMLInputElement): Promise<void> {
    const vars = await firstValueFrom(this.service.variaveis(this.unidadeAtual.id()!));
    const v = await firstValueFrom(
      this.dialog
        .open(VariavelDialog, { data: { variaveis: vars }, width: '560px', maxWidth: '95vw' })
        .afterClosed(),
    );
    if (!v) return;
    const a = this.form.controls.assunto.value;
    const i = campo.selectionStart ?? a.length;
    const f = campo.selectionEnd ?? i;
    this.form.controls.assunto.setValue((a.slice(0, i) + v + a.slice(f)).slice(0, 250));
    this.form.markAsDirty();
  }

  // ------------------------------ passo 2 ------------------------------

  protected alterouDestinos(): void {
    this.destinosAlterados = true;
    this.recontar.next();
  }

  // ------------------------------ passo 3 ------------------------------

  private carregarTemplates(): void {
    if (this.templates().length) return;
    this.service.templates(this.unidadeAtual.id()!).subscribe((t) => this.templates.set(t));
  }

  protected trocarTemplate(): void {
    this.carregarTemplates();
    this.escolhendoTemplate.set(true);
  }

  protected abrirEditor(templateId?: number, branco = false): void {
    const c = this.campanha();
    if (!c) return;
    const queryParams: Record<string, string | number> = {};
    if (templateId) queryParams['template'] = templateId;
    if (branco) queryParams['branco'] = 1;
    this.router.navigate(['/mailing/campanhas', c.id, 'conteudo'], { queryParams });
  }

  // ------------------------------ passo 4 ------------------------------

  private verificar(): void {
    const c = this.campanha();
    if (!c) return;
    this.verificacao.set(null);
    this.service.verificarCampanha(c.id).subscribe((v) => this.verificacao.set(v));
  }

  private requisicao() {
    const c = this.campanha();
    if (!c?.html) {
      this.notificacao.aviso('A campanha ainda não tem conteúdo.');
      return null;
    }
    return {
      unidadeId: c.unidadeId,
      assunto: c.assunto ?? '',
      preHeader: c.preHeader,
      html: c.html,
    };
  }

  protected previa(): void {
    const dados = this.requisicao();
    if (dados)
      this.dialog.open(PreviaEmailDialog, { data: dados, width: '960px', maxWidth: '96vw' });
  }

  protected testar(): void {
    const dados = this.requisicao();
    if (!dados) return;
    if (!dados.assunto.trim()) {
      this.notificacao.aviso('Preencha o assunto antes de enviar o teste.');
      return;
    }
    this.dialog.open(EnvioTesteDialog, { data: dados, width: '620px', maxWidth: '95vw' });
  }

  protected rotuloDestinos(): string {
    const c = this.campanha();
    if (!c) return '';
    switch (c.tipoDestinatario) {
      case 'CATEGORIAS':
        return c.categorias.map((x) => x.nome).join(', ') || 'Nenhuma categoria';
      case 'CONTATOS':
        return `${c.contatos.length} contato(s) escolhido(s)`;
      default:
        return c.emailAvulso ?? c.contatos[0]?.email ?? 'Ninguém escolhido';
    }
  }

  // ------------------------------ passo 5 ------------------------------

  protected enviarAgora(): void {
    const c = this.campanha();
    const total = this.contagem()?.total ?? 0;
    if (!c) return;
    confirmar(this.dialog, {
      titulo: 'Enviar agora?',
      mensagem: `A campanha “${c.nome}” vai para ${total.toLocaleString('pt-BR')} destinatário(s). Depois de começar, dá para pausar ou cancelar, mas não para alterar o e-mail.`,
      confirmar: 'Enviar agora',
      icone: 'send',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.acaoCampanha(c.id, 'enviar')),
      )
      .subscribe((n) => {
        this.notificacao.sucesso('Envio iniciado.');
        this.campanha.set(n);
        this.location.replaceState(`/mailing/campanhas/${n.id}`);
      });
  }

  protected agendar(): void {
    const c = this.campanha();
    if (!c || !this.dataAgenda() || !this.horaAgenda()) {
      this.notificacao.aviso('Escolha a data e a hora do envio.');
      return;
    }
    const quando = `${this.dataAgenda()}T${this.horaAgenda()}:00`;
    const a = agoraEmBrasilia();
    if (quando <= `${a.data}T${a.hora}:00`) {
      this.notificacao.aviso('Escolha um horário no futuro (horário de Brasília).');
      return;
    }
    const total = this.contagem()?.total ?? 0;
    const [ano, mes, dia] = this.dataAgenda().split('-');
    confirmar(this.dialog, {
      titulo: 'Agendar envio?',
      mensagem: `A campanha vai para ${total.toLocaleString('pt-BR')} destinatário(s) em ${dia}/${mes}/${ano} às ${this.horaAgenda()} (horário de Brasília). A lista final é montada nesse horário. Até lá você pode editar, reagendar ou cancelar.`,
      confirmar: 'Agendar',
      icone: 'schedule_send',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.agendarCampanha(c.id, quando)),
      )
      .subscribe((n) => {
        this.notificacao.sucesso('Campanha agendada.');
        this.aplicar(n);
        this.reagendando.set(false);
      });
  }

  protected desagendar(): void {
    const c = this.campanha();
    if (!c) return;
    this.service.acaoCampanha(c.id, 'desagendar').subscribe((n) => {
      this.notificacao.sucesso('A campanha voltou para rascunho.');
      this.aplicar(n);
    });
  }

  protected cancelarAgendada(): void {
    const c = this.campanha();
    if (!c) return;
    confirmar(this.dialog, {
      titulo: 'Cancelar campanha',
      mensagem: `Cancelar o envio agendado de “${c.nome}”? Ela não será enviada.`,
      confirmar: 'Cancelar campanha',
      cancelar: 'Voltar',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.acaoCampanha(c.id, 'cancelar')),
      )
      .subscribe((n) => {
        this.notificacao.sucesso('Campanha cancelada.');
        this.campanha.set(n);
      });
  }

  protected atualizada(c: Campanha): void {
    this.campanha.set(c);
  }

  /** Ao escolher um remetente, sugere o nome cadastrado se o campo estiver vazio. */
  protected escolherRemetente(email: string): void {
    const r = this.remetentes().find((x) => x.email === email);
    if (r && !this.form.controls.remetenteNome.value.trim()) {
      this.form.controls.remetenteNome.setValue(r.nome);
    }
  }

  protected rotuloRastreio(c: Campanha): string {
    if (c.rastrearAberturas && c.rastrearCliques) return 'Aberturas e cliques';
    if (c.rastrearAberturas) return 'Só aberturas';
    if (c.rastrearCliques) return 'Só cliques';
    return 'Desligado';
  }
}
