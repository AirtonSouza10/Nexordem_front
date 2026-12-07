import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { debounceTime, filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ModeloCertificado, OrientacaoCertificado } from '../../core/models/certificados.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { CertificadosService } from './certificados.service';
import { VisualizadorPdf } from './visualizador-pdf';

type Campo = 'htmlConteudo' | 'cssConteudo' | 'versoHtml';

const HTML_INICIAL = `<div class="pagina">
  <h1>Certificado</h1>
  <p class="texto">Certificamos que <strong>{{participante.nome}}</strong> {{{certificado.texto}}}</p>
  <p class="data">{{unidade.cidade}}, {{certificado.dataEmissao}}.</p>
  {{{assinaturas}}}
  <div class="validacao">{{{certificado.qrcode}}}<span>Código {{certificado.codigo}}</span></div>
</div>`;

const CSS_INICIAL = `.pagina { position: absolute; top: 0; left: 0; width: 297mm; height: 210mm; padding: 20mm;
  box-sizing: border-box; font-family: serif; text-align: center; }
h1 { font-size: 40pt; margin: 10mm 0; }
.texto { font-size: 16pt; line-height: 1.5; }
.validacao img { width: 22mm; height: 22mm; }`;

/** Cadastro de um modelo de certificado: HTML e CSS, variaveis e previa em PDF. */
@Component({
  selector: 'app-modelo-certificado-editor',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTabsModule,
    MatTooltipModule,
    VisualizadorPdf,
  ],
  templateUrl: './modelo-certificado-editor.html',
  styleUrls: ['../emails/modelo-email-editor.scss', './modelo-certificado-editor.scss'],
})
export class ModeloCertificadoEditor {
  private readonly service = inject(CertificadosService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly unidades = this.unidadeAtual.unidades;
  protected readonly variaveis = toSignal(this.service.variaveis(), { initialValue: [] });
  protected readonly modelo = signal<ModeloCertificado | null>(null);
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly pdf = signal<Blob | null>(null);
  protected readonly gerandoPrevia = signal(false);
  protected readonly erroPrevia = signal<string | null>(null);
  protected comVerso = false;
  protected readonly exemploVerso = 'Ex.: <h2>Programação</h2>{{{evento.programacao}}}';

  /** Campo onde a variavel clicada entra. */
  private alvo: { campo: Campo; el: HTMLTextAreaElement } | null = null;

  protected readonly form = inject(NonNullableFormBuilder).group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    unidadeId: [null as number | null],
    orientacao: ['PAISAGEM' as OrientacaoCertificado, Validators.required],
    htmlConteudo: [HTML_INICIAL, Validators.required],
    cssConteudo: [CSS_INICIAL],
    versoHtml: [''],
    ativo: [true],
  });

  protected readonly podeEditar = computed(() => {
    const m = this.modelo();
    return !m || this.superAdmin || m.unidadeId != null;
  });

  constructor() {
    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    if (id) {
      this.carregando.set(true);
      this.service.modelo(id).subscribe({
        next: (m) => {
          this.modelo.set(m);
          this.form.reset({
            nome: m.nome,
            unidadeId: m.unidadeId,
            orientacao: m.orientacao,
            htmlConteudo: m.htmlConteudo,
            cssConteudo: m.cssConteudo ?? '',
            versoHtml: m.versoHtml ?? '',
            ativo: m.ativo,
          });
          if (!this.podeEditar()) this.form.disable();
          this.carregando.set(false);
          this.gerarPrevia();
        },
        error: () => this.carregando.set(false),
      });
    } else {
      if (!this.superAdmin) this.form.controls.unidadeId.setValue(this.unidadeAtual.id());
      this.gerarPrevia();
    }
    // previa automatica pouco depois de parar de digitar
    this.form.valueChanges
      .pipe(debounceTime(1500), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.gerarPrevia());
  }

  protected foco(campo: Campo, ev: FocusEvent): void {
    this.alvo = { campo, el: ev.target as HTMLTextAreaElement };
  }

  /** Insere {{variavel}} (ou {{{variavel}}} para os blocos prontos) onde estava o cursor. */
  protected inserir(nome: string): void {
    if (!this.podeEditar()) return;
    const bruta = ['certificado.texto', 'certificado.qrcode', 'assinaturas', 'evento.programacao'].includes(nome);
    const texto = bruta ? `{{{${nome}}}}` : `{{${nome}}}`;
    const alvo = this.alvo ?? null;
    const campo: Campo = alvo?.campo ?? 'htmlConteudo';
    const ctrl = this.form.controls[campo];
    const valor = ctrl.value ?? '';
    const ini = alvo?.el.selectionStart ?? valor.length;
    const fim = alvo?.el.selectionEnd ?? ini;
    ctrl.setValue(valor.slice(0, ini) + texto + valor.slice(fim));
    if (alvo) {
      queueMicrotask(() => {
        alvo.el.focus();
        alvo.el.setSelectionRange(ini + texto.length, ini + texto.length);
      });
    }
  }

  protected gerarPrevia(): void {
    const v = this.form.getRawValue();
    if (!v.htmlConteudo.trim()) return;
    this.gerandoPrevia.set(true);
    this.service
      .previaModelo({
        orientacao: v.orientacao,
        htmlConteudo: v.htmlConteudo,
        cssConteudo: v.cssConteudo || null,
        versoHtml: v.versoHtml || null,
        verso: this.comVerso && !!v.versoHtml,
      })
      .subscribe({
        next: (b) => {
          this.pdf.set(b);
          this.erroPrevia.set(null);
          this.gerandoPrevia.set(false);
        },
        error: async (e) => {
          this.gerandoPrevia.set(false);
          this.erroPrevia.set(await mensagemDeErro(e));
        },
      });
  }

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    const v = this.form.getRawValue();
    this.service
      .salvarModelo(this.modelo()?.id ?? null, {
        ...v,
        cssConteudo: v.cssConteudo || null,
        versoHtml: v.versoHtml || null,
      })
      .subscribe({
        next: (m) => {
          this.salvando.set(false);
          this.notificacao.sucesso('Modelo salvo.');
          if (!this.modelo()) {
            this.router.navigate(['/modelos-certificado', m.id], { replaceUrl: true });
          }
          this.modelo.set(m);
          this.form.markAsPristine();
        },
        error: () => this.salvando.set(false),
      });
  }

  protected excluir(): void {
    const m = this.modelo();
    if (!m) return;
    confirmar(this.dialog, {
      titulo: 'Excluir modelo',
      mensagem: `Excluir "${m.nome}"? Certificados já emitidos não mudam.`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirModelo(m.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Modelo excluído.');
        this.router.navigate(['/modelos-certificado']);
      });
  }
}

/** A API devolve o erro em JSON, mas a previa pede um Blob: le a mensagem de dentro dele. */
export async function mensagemDeErro(e: unknown): Promise<string> {
  const corpo = (e as { error?: unknown })?.error;
  if (corpo instanceof Blob) {
    try {
      const json = JSON.parse(await corpo.text());
      if (json?.mensagem) return json.mensagem;
    } catch {
      // sem corpo legivel
    }
  }
  return 'Não foi possível gerar a pré-visualização.';
}
