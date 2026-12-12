import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { MatTabsModule } from '@angular/material/tabs';
import { Router, RouterLink } from '@angular/router';
import { QuillEditorComponent } from 'ngx-quill';
import { filter, of, switchMap } from 'rxjs';
import { Comissao } from '../../core/models/comissoes.models';
import {
  AcaoStatusEvento,
  Evento,
  EventoRequest,
  ModalidadeEvento,
  NOME_MODALIDADE,
  NOME_PAPEL,
  NOME_STATUS_EVENTO,
  NOME_TIPO_EVENTO,
  TipoEvento,
} from '../../core/models/eventos.models';
import { urlArquivo } from '../../shared/arquivos';
import { confirmar } from '../../shared/confirmacao-dialog';
import { formatarCargaHoraria, paraInputDataHora } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { ComissoesService } from '../comissoes/comissoes.service';
import { AbaFormulario } from '../inscricoes-evento/aba-formulario';
import { AbaPrecos } from '../precos/aba-precos';
import { AbaEquipe } from './aba-equipe';
import { AbaProgramacao } from './aba-programacao';
import { AbaPublicacao } from './aba-publicacao';
import { AbaEmails } from '../emails/aba-emails';
import { AbaCertificados } from '../certificados/aba-certificados';
import { MailingService } from '../mailing/mailing.service';
import { EventosService } from './eventos.service';
import { MotivoDialog } from './motivo-dialog';
import { StatusBadge } from '../../shared/ui';
import { rotularBarraQuill } from '../../shared/quill-acessivel';

const BARRA_QUILL = [
  ['bold', 'italic', 'underline'],
  [{ header: [2, 3, false] }],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['link', 'blockquote'],
  ['clean'],
];

interface AcaoMenu {
  acao: AcaoStatusEvento;
  rotulo: string;
  icone: string;
}

@Component({
  selector: 'app-evento-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
    QuillEditorComponent,
    AbaProgramacao,
    AbaEquipe,
    AbaPublicacao,
    AbaEmails,
    AbaCertificados,
    AbaPrecos,
    AbaFormulario,
    StatusBadge,
  ],
  templateUrl: './evento-editor.html',
  styleUrls: ['./eventos.scss', './evento-editor.scss'],
})
export class EventoEditor {
  /** Parametro da rota: id do evento ou "novo". */
  readonly id = input<string>();
  /** ?aba=emails ou ?aba=certificados: abre direto na aba (volta dos editores do evento). */
  readonly abaInicial = input<string>(undefined, { alias: 'aba' });

  private readonly service = inject(EventosService);
  private readonly mailing = inject(MailingService);
  private readonly comissoesService = inject(ComissoesService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly unidades = this.unidadeAtual.unidades;

  protected readonly nomeStatus = NOME_STATUS_EVENTO;
  protected readonly nomePapel = NOME_PAPEL;
  protected readonly nomeTipo = NOME_TIPO_EVENTO;
  protected readonly nomeModalidade = NOME_MODALIDADE;
  protected readonly tipos = Object.keys(NOME_TIPO_EVENTO) as TipoEvento[];
  protected readonly modalidades = Object.keys(NOME_MODALIDADE) as ModalidadeEvento[];
  protected readonly barraQuill = BARRA_QUILL;
  protected readonly rotularBarra = rotularBarraQuill;
  protected readonly carga = formatarCargaHoraria;
  protected readonly url = urlArquivo;

  protected readonly evento = signal<Evento | null>(null);
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly comissoes = signal<Comissao[]>([]);
  protected readonly aba = signal(0);

  protected readonly novo = computed(() => !this.id() || this.id() === 'novo');
  protected readonly podeEditar = computed(() => {
    const e = this.evento();
    if (!e) return this.novo();
    return e.papel === 'GESTAO' && e.status !== 'FINALIZADO' && e.status !== 'CANCELADO';
  });

  /** Pode virar campanha do mailing: publicado (nao encerrado) e na agenda publica. */
  protected readonly divulgavel = computed(() => {
    const e = this.evento();
    return (
      !!e &&
      e.publico &&
      (e.status === 'PUBLICADO' ||
        e.status === 'INSCRICOES_ENCERRADAS' ||
        e.status === 'EM_ANDAMENTO')
    );
  });

  /** Acoes de status possiveis a partir da situacao atual. */
  protected readonly acoes = computed<AcaoMenu[]>(() => {
    const s = this.evento()?.status;
    const lista: AcaoMenu[] = [];
    if (s === 'RASCUNHO') lista.push({ acao: 'publicar', rotulo: 'Publicar', icone: 'public' });
    if (s === 'PUBLICADO')
      lista.push({
        acao: 'encerrar-inscricoes',
        rotulo: 'Encerrar inscrições',
        icone: 'event_busy',
      });
    if (s === 'INSCRICOES_ENCERRADAS')
      lista.push({
        acao: 'reabrir-inscricoes',
        rotulo: 'Reabrir inscrições',
        icone: 'event_available',
      });
    if (s === 'PUBLICADO' || s === 'INSCRICOES_ENCERRADAS') {
      lista.push({ acao: 'iniciar', rotulo: 'Marcar como em andamento', icone: 'play_circle' });
      lista.push({ acao: 'despublicar', rotulo: 'Voltar para rascunho', icone: 'unpublished' });
    }
    if (s === 'PUBLICADO' || s === 'INSCRICOES_ENCERRADAS' || s === 'EM_ANDAMENTO')
      lista.push({ acao: 'finalizar', rotulo: 'Finalizar evento', icone: 'task_alt' });
    return lista;
  });

  protected readonly form = inject(FormBuilder).group({
    unidadeId: [null as number | null, Validators.required],
    comissaoId: [null as number | null],
    titulo: ['', [Validators.required, Validators.maxLength(200)]],
    tipo: ['PALESTRA' as TipoEvento, Validators.required],
    modalidade: ['PRESENCIAL' as ModalidadeEvento, Validators.required],
    descricao: [''],
    local: [''],
    endereco: [''],
    linkTransmissao: ['', Validators.pattern(/^(https?:\/\/.+)?$/)],
    dataInicio: ['', Validators.required],
    dataFim: ['', Validators.required],
    inscricoesAbertura: [''],
    inscricoesEncerramento: [''],
    capacidade: [null as number | null, Validators.min(1)],
    permiteListaEspera: [false],
    gratuito: [true],
    valorBase: [null as number | null, Validators.min(0.01)],
    instrucoesPagamento: [''],
    horasLimiteCancelamento: [24, [Validators.required, Validators.min(0), Validators.max(720)]],
    frequenciaMinimaCertificado: [
      75,
      [Validators.required, Validators.min(0), Validators.max(100)],
    ],
    cargaHorariaManual: [false],
    cargaHorariaHoras: [null as number | null, Validators.min(0)],
    slug: ['', Validators.pattern(/^([a-z0-9]+(-[a-z0-9]+)*)?$/)],
    publico: [true],
  });

  constructor() {
    effect(() => {
      const id = this.id();
      if (id && id !== 'novo') this.carregar(Number(id));
    });
    // novo evento: sugere a unidade em uso nas outras telas
    effect(() => {
      if (this.novo() && !this.form.controls.unidadeId.value && this.unidadeAtual.id()) {
        this.form.controls.unidadeId.setValue(this.unidadeAtual.id());
      }
    });
    this.form.controls.unidadeId.valueChanges
      .pipe(
        switchMap((id) => (id ? this.comissoesService.listar(id, { ativo: true }) : of(null))),
        takeUntilDestroyed(),
      )
      .subscribe((p) => {
        this.comissoes.set(p?.content ?? []);
        const c = this.form.controls.comissaoId.value;
        if (c && !this.comissoes().some((x) => x.id === c))
          this.form.controls.comissaoId.setValue(null);
      });
  }

  unidadeListada(id: number): boolean {
    return this.unidades().some((u) => u.id === id);
  }

  comissaoListada(id: number): boolean {
    return this.comissoes().some((c) => c.id === id);
  }

  private carregar(id: number): void {
    this.carregando.set(true);
    this.service.buscar(id).subscribe({
      next: (e) => {
        this.aplicar(e);
        this.carregando.set(false);
        if (this.abaInicial() === 'emails') {
          // Dados, Programacao, Equipe, Ingressos, Formulario, E-mails
          setTimeout(() => this.aba.set(e.papel === 'CHECKIN' ? 3 : 5));
        } else if (this.abaInicial() === 'certificados' && e.papel !== 'CHECKIN') {
          // ... E-mails, Certificados (volta do editor de certificado do evento)
          setTimeout(() => this.aba.set(6));
        }
      },
      error: () => {
        this.carregando.set(false);
        this.router.navigate(['/eventos']);
      },
    });
  }

  private aplicar(e: Evento): void {
    this.evento.set(e);
    this.form.reset({
      unidadeId: e.unidadeId,
      comissaoId: e.comissaoId,
      titulo: e.titulo,
      tipo: e.tipo,
      modalidade: e.modalidade,
      descricao: e.descricao ?? '',
      local: e.local ?? '',
      endereco: e.endereco ?? '',
      linkTransmissao: e.linkTransmissao ?? '',
      dataInicio: paraInputDataHora(e.dataInicio),
      dataFim: paraInputDataHora(e.dataFim),
      inscricoesAbertura: paraInputDataHora(e.inscricoesAbertura),
      inscricoesEncerramento: paraInputDataHora(e.inscricoesEncerramento),
      capacidade: e.capacidade,
      permiteListaEspera: e.permiteListaEspera,
      gratuito: e.gratuito,
      valorBase: e.valorBase,
      instrucoesPagamento: e.instrucoesPagamento ?? '',
      horasLimiteCancelamento: e.horasLimiteCancelamento,
      frequenciaMinimaCertificado: e.frequenciaMinimaCertificado,
      cargaHorariaManual: e.cargaHorariaManual,
      cargaHorariaHoras: e.cargaHorariaManual ? e.cargaHorariaTotal / 60 : null,
      slug: e.slug,
      publico: e.publico,
    });
    if (this.podeEditar()) this.form.enable();
    else this.form.disable();
  }

  /** Recarrega o evento depois de mudancas nas abas (carga horaria, totais). */
  atualizarEvento(): void {
    const e = this.evento();
    if (e) this.service.buscar(e.id).subscribe((n) => this.evento.set(n));
  }

  salvar(): void {
    const v = this.form.getRawValue();
    if (!v.gratuito && !v.valorBase) this.form.controls.valorBase.setErrors({ required: true });
    if (v.cargaHorariaManual && v.cargaHorariaHoras == null)
      this.form.controls.cargaHorariaHoras.setErrors({ required: true });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.aba.set(0);
      return;
    }
    const texto = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);
    const dados: EventoRequest = {
      unidadeId: v.unidadeId!,
      comissaoId: v.comissaoId,
      titulo: v.titulo!.trim(),
      slug: texto(v.slug),
      descricao: texto(v.descricao),
      tipo: v.tipo!,
      modalidade: v.modalidade!,
      local: texto(v.local),
      endereco: texto(v.endereco),
      linkTransmissao: v.modalidade === 'PRESENCIAL' ? null : texto(v.linkTransmissao),
      dataInicio: v.dataInicio!,
      dataFim: v.dataFim!,
      cargaHorariaManual: !!v.cargaHorariaManual,
      cargaHorariaTotal: v.cargaHorariaManual ? Math.round((v.cargaHorariaHoras ?? 0) * 60) : null,
      capacidade: v.capacidade || null,
      permiteListaEspera: !!v.capacidade && !!v.permiteListaEspera,
      inscricoesAbertura: texto(v.inscricoesAbertura),
      inscricoesEncerramento: texto(v.inscricoesEncerramento),
      gratuito: !!v.gratuito,
      valorBase: v.gratuito ? null : v.valorBase,
      instrucoesPagamento: v.gratuito ? null : texto(v.instrucoesPagamento),
      horasLimiteCancelamento: v.horasLimiteCancelamento ?? 24,
      frequenciaMinimaCertificado: v.frequenciaMinimaCertificado ?? 75,
      publico: !!v.publico,
    };
    this.salvando.set(true);
    const atual = this.evento();
    const req = atual ? this.service.atualizar(atual.id, dados) : this.service.criar(dados);
    req.subscribe({
      next: (e) => {
        this.salvando.set(false);
        this.notificacao.sucesso(
          atual ? 'Evento atualizado.' : 'Evento criado. Agora monte a programação e a equipe.',
        );
        if (atual) this.aplicar(e);
        else this.router.navigate(['/eventos', e.id]);
      },
      error: () => this.salvando.set(false),
    });
  }

  mudarStatus(a: AcaoMenu): void {
    const e = this.evento();
    if (!e) return;
    confirmar(this.dialog, {
      titulo: a.rotulo,
      mensagem: `${a.rotulo}: "${e.titulo}"?`,
      confirmar: a.rotulo,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.mudarStatus(e.id, a.acao)),
      )
      .subscribe((n) => {
        this.aplicar(n);
        this.notificacao.sucesso(`Evento ${this.nomeStatus[n.status].toLowerCase()}.`);
      });
  }

  cancelarEvento(): void {
    const e = this.evento();
    if (!e) return;
    this.dialog
      .open(MotivoDialog, {
        data: {
          titulo: 'Cancelar evento',
          mensagem: `O evento "${e.titulo}" será cancelado. Informe o motivo.`,
          confirmar: 'Cancelar evento',
        },
      })
      .afterClosed()
      .pipe(
        filter((m): m is string => !!m),
        switchMap((motivo) => this.service.cancelar(e.id, motivo)),
      )
      .subscribe((n) => {
        this.aplicar(n);
        this.notificacao.sucesso('Evento cancelado.');
      });
  }

  /** Cria a campanha com o convite do evento e abre o assistente do mailing. */
  divulgar(): void {
    const e = this.evento();
    if (!e) return;
    confirmar(this.dialog, {
      titulo: 'Divulgar por e-mail',
      mensagem:
        'Vamos criar uma campanha em rascunho no Mailing com o convite já preenchido (título, data, local, banner e link de inscrição). Você revisa, escolhe os destinatários e envia.',
      confirmar: 'Criar campanha',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.mailing.campanhaDeEvento(e.id)),
      )
      .subscribe((c) => {
        this.notificacao.sucesso('Campanha criada. Revise o convite e escolha os destinatários.');
        this.router.navigate(['/mailing/campanhas', c.id]);
      });
  }

  duplicar(): void {
    const e = this.evento();
    if (!e) return;
    confirmar(this.dialog, {
      titulo: 'Duplicar evento',
      mensagem:
        'Será criado um rascunho com os mesmos dados, programação e equipe (sem inscrições).',
      confirmar: 'Duplicar',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.duplicar(e.id)),
      )
      .subscribe((n) => {
        this.notificacao.sucesso('Evento duplicado.');
        this.aba.set(0);
        this.router.navigate(['/eventos', n.id]);
      });
  }

  excluir(): void {
    const e = this.evento();
    if (!e) return;
    confirmar(this.dialog, {
      titulo: 'Excluir rascunho',
      mensagem: `Excluir "${e.titulo}" com a programação e a equipe? Esta ação não pode ser desfeita.`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluir(e.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Evento excluído.');
        this.router.navigate(['/eventos']);
      });
  }

  enviarBanner(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    const e = this.evento();
    input.value = '';
    if (!arquivo || !e) return;
    this.salvando.set(true);
    this.service.enviarBanner(e.id, arquivo).subscribe({
      next: (n) => {
        this.evento.set(n);
        this.salvando.set(false);
      },
      error: () => this.salvando.set(false),
    });
  }

  removerBanner(): void {
    const e = this.evento();
    if (e) this.service.removerBanner(e.id).subscribe((n) => this.evento.set(n));
  }
}
