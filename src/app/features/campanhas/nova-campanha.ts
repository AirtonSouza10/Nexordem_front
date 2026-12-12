import { DecimalPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { StepperSelectionEvent } from '@angular/cdk/stepper';
import { MatStepperModule } from '@angular/material/stepper';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { QuillEditorComponent } from 'ngx-quill';
import type Quill from 'quill';
import { filter, firstValueFrom, map, switchMap } from 'rxjs';
import {
  AnexoCampanha,
  CampanhaRequest,
  DestinatariosCampanha,
  FiltroDestinatarios,
  GRUPOS,
  GrupoDestinatario,
  paraDataHoraLocal,
} from '../../core/models/campanhas.models';
import { PreviaEmail } from '../../core/models/emails.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { mensagemDeErro } from '../certificados/modelo-certificado-editor';
import { EmailsService } from '../emails/emails.service';
import { AvisoVariaveisComponent, conferirVariaveis } from '../../shared/variaveis/aviso-variaveis';
import { PreviaEmail as PreviaEmailComponent } from '../emails/previa-email';
import { EventosService } from '../eventos/eventos.service';
import { PrecosService } from '../precos/precos.service';
import { CampanhasService } from './campanhas.service';
import {
  DadosEditorCampanha,
  EditorCampanhaDialog,
  ResultadoEditorCampanha,
} from './editor-campanha-dialog';
import { documentoInicialDivulgacao } from '../mailing/email-editor/editor-config';
import { ModeloCampanha } from '../../core/models/campanhas.models';
import { rotularBarraQuill } from '../../shared/quill-acessivel';

const BARRA = [
  ['bold', 'italic', 'underline'],
  [{ header: [2, 3, false] }],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['link', 'blockquote'],
  ['clean'],
];

const MAX_ANEXOS = 5;

/** Assistente da campanha: destinatarios, texto, anexos e revisao (enviar agora ou agendar). */
@Component({
  selector: 'app-nova-campanha',
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatStepperModule,
    QuillEditorComponent,
    PreviaEmailComponent,
    AvisoVariaveisComponent,
  ],
  templateUrl: './nova-campanha.html',
  styleUrls: ['./campanhas.scss', './nova-campanha.scss'],
})
export class NovaCampanha {
  private readonly service = inject(CampanhasService);
  private readonly emails = inject(EmailsService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly precos = inject(PrecosService);

  protected readonly eventoId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly evento = toSignal(inject(EventosService).buscar(this.eventoId));
  protected readonly grupos = GRUPOS;
  protected readonly barra = BARRA;
  protected readonly maxAnexos = MAX_ANEXOS;
  protected readonly categorias = this.precos.categoriasAtivas;
  protected readonly variaveis = toSignal(this.emails.variaveis(), { initialValue: [] });
  protected readonly modelos = toSignal(
    this.emails.modelos().pipe(map((l) => l.filter((m) => m.ativo))),
    { initialValue: [] },
  );

  // passo 1
  protected readonly escolhidos = signal<Set<GrupoDestinatario>>(new Set(['CONFIRMADOS']));
  protected readonly categoriaIds = signal<number[]>([]);
  protected readonly manuais = signal<Set<string>>(new Set());
  protected readonly resultado = signal<DestinatariosCampanha | null>(null);
  protected readonly calculando = signal(false);
  protected readonly candidatos = signal<DestinatariosCampanha | null>(null);
  protected readonly mostrarLista = signal(false);
  protected busca = '';

  // passo 2
  /** Editor visual (com a galeria de templates) ou texto simples (com o layout padrão). */
  /** O editor visual precisa de pelo menos 1024px (no celular fica o texto simples). */
  protected readonly telaPequena = typeof window !== 'undefined' && window.innerWidth < 1024;
  protected readonly modo = signal<'visual' | 'simples'>(this.telaPequena ? 'simples' : 'visual');
  protected readonly modelosVisuais = toSignal(this.service.modelos(this.eventoId), {
    initialValue: [] as ModeloCampanha[],
  });
  protected readonly visual = signal<{
    templateId: number | null;
    nome: string;
    conteudoJson: unknown;
    html: string;
  } | null>(null);
  protected readonly abrindoModelo = signal(false);
  protected preHeader = '';
  protected modeloId: number | null = null;
  protected assunto = '';
  protected corpo = '';
  private quill?: Quill;
  private alvo: 'assunto' | 'corpo' = 'corpo';
  private readonly campoAssunto = viewChild<ElementRef<HTMLInputElement>>('campoAssunto');

  // passo 3
  protected readonly anexarCertificado = signal(false);
  protected readonly anexos = signal<AnexoCampanha[]>([]);
  protected readonly enviandoAnexo = signal(false);

  // passo 4
  protected readonly previa = signal<PreviaEmail | null>(null);
  protected readonly erroPrevia = signal<string | null>(null);
  protected readonly gerandoPrevia = signal(false);
  protected indice = 0;
  protected quando: 'agora' | 'agendar' = 'agora';
  protected agendadoPara = paraDataHoraLocal(new Date(Date.now() + 60 * 60 * 1000));
  protected readonly minimo = paraDataHoraLocal(new Date());
  protected readonly salvando = signal(false);

  protected readonly ignorados = computed(() =>
    (this.resultado()?.destinatarios ?? []).filter((d) => d.motivo),
  );

  constructor() {
    this.precos.carregarCategorias();
    this.recalcular();
  }

  // ------------------------------------------------------------------ destinatarios

  protected filtro(): FiltroDestinatarios {
    const inscricaoIds: number[] = [];
    const equipeIds: number[] = [];
    for (const k of this.manuais()) {
      const [tipo, id] = k.split(':');
      (tipo === 'i' ? inscricaoIds : equipeIds).push(Number(id));
    }
    return {
      grupos: [...this.escolhidos()],
      categoriaIds: this.categoriaIds(),
      inscricaoIds,
      equipeIds,
    };
  }

  protected alternarGrupo(g: GrupoDestinatario, marcado: boolean): void {
    const s = new Set(this.escolhidos());
    if (marcado) s.add(g);
    else s.delete(g);
    this.escolhidos.set(s);
    this.recalcular();
  }

  protected mudarCategorias(ids: number[]): void {
    this.categoriaIds.set(ids);
    this.recalcular();
  }

  protected recalcular(): void {
    this.calculando.set(true);
    this.service.destinatarios(this.eventoId, this.filtro(), this.anexarCertificado()).subscribe({
      next: (r) => {
        this.resultado.set(r);
        this.calculando.set(false);
      },
      error: () => this.calculando.set(false),
    });
  }

  /** Lista de todo mundo do evento, para escolher uma a uma. */
  protected abrirLista(): void {
    this.mostrarLista.set(!this.mostrarLista());
    if (this.candidatos()) return;
    const todos: FiltroDestinatarios = {
      grupos: GRUPOS.map((g) => g.grupo),
      categoriaIds: [],
      inscricaoIds: [],
      equipeIds: [],
    };
    this.service
      .destinatarios(this.eventoId, todos, false)
      .subscribe((r) => this.candidatos.set(r));
  }

  protected chave(d: { inscricaoId: number | null; equipeId: number | null }): string {
    return d.inscricaoId != null ? `i:${d.inscricaoId}` : `e:${d.equipeId}`;
  }

  protected visivel(d: { nome: string; email: string | null }): boolean {
    const b = this.busca.trim().toLowerCase();
    return !b || d.nome.toLowerCase().includes(b) || (d.email ?? '').toLowerCase().includes(b);
  }

  protected alternarManual(k: string, marcado: boolean): void {
    const s = new Set(this.manuais());
    if (marcado) s.add(k);
    else s.delete(k);
    this.manuais.set(s);
    this.recalcular();
  }

  // ------------------------------------------------------------------ conteudo

  protected usarModelo(id: number | null): void {
    this.modeloId = id;
    const m = this.modelos().find((x) => x.id === id);
    if (!m) return;
    const aplicar = () => {
      this.assunto = m.assunto;
      this.corpo = m.corpoHtml;
    };
    if (!this.assunto && !this.corpo) {
      aplicar();
      return;
    }
    confirmar(this.dialog, {
      titulo: 'Usar o modelo',
      mensagem: 'Trocar o assunto e o texto já escritos pelos do modelo?',
      confirmar: 'Trocar',
    })
      .pipe(filter(Boolean))
      .subscribe(aplicar);
  }

  protected editorCriado(quill: Quill): void {
    this.quill = quill;
    rotularBarraQuill(quill);
    quill.on('selection-change', (r) => {
      if (r) this.alvo = 'corpo';
    });
  }

  protected focoAssunto(): void {
    this.alvo = 'assunto';
  }

  protected inserir(nome: string): void {
    const texto = `{{${nome}}}`;
    const campo = this.campoAssunto()?.nativeElement;
    if (this.alvo === 'assunto' && campo) {
      const ini = campo.selectionStart ?? this.assunto.length;
      const fim = campo.selectionEnd ?? ini;
      this.assunto = this.assunto.slice(0, ini) + texto + this.assunto.slice(fim);
      queueMicrotask(() => {
        campo.focus();
        campo.setSelectionRange(ini + texto.length, ini + texto.length);
      });
      return;
    }
    if (!this.quill) return;
    const sel = this.quill.getSelection(true);
    this.quill.insertText(sel.index, texto, 'user');
    this.quill.setSelection(sel.index + texto.length, 0, 'user');
  }

  // ------------------------------------------------------------------ editor visual

  protected mudarModo(m: 'visual' | 'simples'): void {
    this.modo.set(m);
  }

  /** Começa do modelo escolhido na galeria (ou em branco) e abre o editor. */
  protected async escolherModeloVisual(m: ModeloCampanha | null): Promise<void> {
    if (this.telaPequena) {
      this.notificacao.aviso(
        'O editor visual precisa de uma tela maior. Use o texto simples no celular.',
      );
      return;
    }
    if (this.visual()) {
      const ok = await firstValueFrom(
        confirmar(this.dialog, {
          titulo: 'Trocar o modelo?',
          mensagem: 'O conteúdo montado no editor será substituído pelo do modelo escolhido.',
          confirmar: 'Trocar',
        }),
      );
      if (!ok) return;
    }
    let dados: DadosEditorCampanha = {
      unidadeId: this.evento()?.unidadeId ?? null,
      titulo: 'Em branco',
      conteudoJson: null,
      mjml: documentoInicialDivulgacao(),
    };
    if (m) {
      this.abrindoModelo.set(true);
      try {
        const c = await firstValueFrom(this.service.modelo(this.eventoId, m.id));
        dados = { ...dados, titulo: c.nome, conteudoJson: c.conteudoJson, mjml: c.mjml };
        if (!this.assunto.trim() && c.assunto) this.assunto = c.assunto;
        if (!this.preHeader.trim() && c.preHeader) this.preHeader = c.preHeader;
      } catch {
        return;
      } finally {
        this.abrindoModelo.set(false);
      }
    }
    const r = await this.abrirEditor(dados);
    if (r) this.visual.set({ templateId: m?.id ?? null, nome: dados.titulo, ...r });
  }

  /** Reabre o editor com o conteúdo já montado. */
  protected async editarVisual(): Promise<void> {
    const v = this.visual();
    if (!v) return;
    const r = await this.abrirEditor({
      unidadeId: this.evento()?.unidadeId ?? null,
      titulo: v.nome,
      conteudoJson: v.conteudoJson,
      mjml: null,
    });
    if (r) this.visual.set({ ...v, ...r });
  }

  protected trocarModeloVisual(): void {
    this.visual.set(null);
  }

  private abrirEditor(dados: DadosEditorCampanha): Promise<ResultadoEditorCampanha | undefined> {
    return firstValueFrom(
      this.dialog
        .open<EditorCampanhaDialog, DadosEditorCampanha, ResultadoEditorCampanha>(
          EditorCampanhaDialog,
          {
            data: dados,
            width: '100vw',
            height: '100vh',
            maxWidth: '100vw',
            maxHeight: '100vh',
            panelClass: 'nx-dialogo-tela-cheia',
            autoFocus: false,
          },
        )
        .afterClosed(),
    );
  }

  // ------------------------------------------------------------------ anexos

  protected mudarAnexarCertificado(v: boolean): void {
    this.anexarCertificado.set(v);
    this.recalcular();
  }

  protected escolherAnexo(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    if (this.anexos().length >= MAX_ANEXOS) {
      this.notificacao.aviso(`No máximo ${MAX_ANEXOS} anexos.`);
      return;
    }
    this.enviandoAnexo.set(true);
    this.service.enviarAnexo(this.eventoId, arquivo).subscribe({
      next: (a) => {
        this.anexos.update((l) => [...l, a]);
        this.enviandoAnexo.set(false);
      },
      error: () => this.enviandoAnexo.set(false),
    });
  }

  protected removerAnexo(id: string): void {
    this.anexos.update((l) => l.filter((a) => a.id !== id));
  }

  // ------------------------------------------------------------------ revisao e envio

  protected mudouPasso(e: StepperSelectionEvent): void {
    if (e.selectedIndex === 3) {
      this.recalcular();
      this.gerarPrevia(0);
    }
  }

  private dados(): CampanhaRequest {
    const base = {
      filtro: this.filtro(),
      assunto: this.assunto.trim(),
      anexarCertificado: this.anexarCertificado(),
      anexos: this.anexos().map((a) => a.id),
      agendadoPara: this.quando === 'agendar' ? this.agendadoPara : null,
    };
    const v = this.visual();
    if (this.modo() === 'visual') {
      return {
        ...base,
        modeloId: null,
        corpoHtml: v?.html ?? '',
        visual: true,
        editorJson: v?.conteudoJson ?? null,
        preHeader: this.preHeader.trim() || null,
        templateId: v?.templateId ?? null,
      };
    }
    return { ...base, modeloId: this.modeloId, corpoHtml: this.corpo ?? '' };
  }

  protected gerarPrevia(passo: number): void {
    if (!this.assunto.trim() || !this.dados().corpoHtml) {
      this.previa.set(null);
      this.erroPrevia.set(
        this.modo() === 'visual'
          ? 'Preencha o assunto e monte o e-mail no editor (passo 2) para ver a prévia.'
          : 'Preencha o assunto e o texto (passo 2) para ver a prévia.',
      );
      return;
    }
    const total = this.resultado()?.recebem ?? 1;
    this.indice = passo === 0 ? 0 : (this.indice + passo + total) % Math.max(total, 1);
    this.gerandoPrevia.set(true);
    this.service.previa(this.eventoId, { ...this.dados(), indice: this.indice }).subscribe({
      next: (p) => {
        this.previa.set(p);
        this.erroPrevia.set(null);
        this.gerandoPrevia.set(false);
      },
      error: async (e) => {
        this.gerandoPrevia.set(false);
        this.previa.set(null);
        this.erroPrevia.set(await mensagemDeErroJson(e));
      },
    });
  }

  protected enviar(): void {
    const d = this.dados();
    const recebem = this.resultado()?.recebem ?? 0;
    if (!d.assunto || !d.corpoHtml) {
      this.notificacao.aviso('Preencha o assunto e o texto do e-mail.');
      return;
    }
    // no visual, o editor ja confere as variaveis do corpo
    const problema = conferirVariaveis(
      d.visual ? [d.assunto, d.preHeader ?? ''] : [d.assunto, d.corpoHtml],
      this.variaveis(),
    );
    if (problema) {
      this.notificacao.erro(problema + ' Corrija no passo do texto.');
      return;
    }
    if (!recebem) {
      this.notificacao.aviso('Ninguém recebe com os destinatários escolhidos.');
      return;
    }
    if (d.agendadoPara && new Date(d.agendadoPara).getTime() < Date.now() + 60_000) {
      this.notificacao.aviso('Escolha um horário pelo menos 1 minuto à frente.');
      return;
    }
    const quando = d.agendadoPara
      ? `em ${new Date(d.agendadoPara).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`
      : 'agora';
    confirmar(this.dialog, {
      titulo: d.agendadoPara ? 'Agendar campanha' : 'Enviar campanha',
      mensagem: `Enviar "${d.assunto}" para ${recebem} pessoa(s) ${quando}?`,
      confirmar: d.agendadoPara ? 'Agendar' : 'Enviar',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.salvando.set(true);
          return this.service.criar(this.eventoId, d);
        }),
      )
      .subscribe({
        next: (env) => {
          this.salvando.set(false);
          this.notificacao.sucesso(d.agendadoPara ? 'Campanha agendada.' : 'Envio iniciado.');
          this.router.navigate(['/eventos', this.eventoId, 'campanhas', env.id]);
        },
        error: () => this.salvando.set(false),
      });
  }
}

/** Erro da previa (JSON, nao Blob). */
async function mensagemDeErroJson(e: unknown): Promise<string> {
  const corpo = (e as { error?: { mensagem?: string } })?.error;
  if (corpo && typeof corpo === 'object' && 'mensagem' in corpo && corpo.mensagem)
    return corpo.mensagem;
  return mensagemDeErro(e);
}
