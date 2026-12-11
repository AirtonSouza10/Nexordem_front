import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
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
import { catchError, debounceTime, filter, merge, of, skip, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { LogotiposEfetivos } from '../../core/models/logotipos.models';
import { LogotiposService } from '../identidade-visual/logotipos.service';
import {
  CampoPosicionado,
  ModeloCertificado,
  OrientacaoCertificado,
  TipoModelo,
} from '../../core/models/certificados.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { camposPadrao } from './campos-certificado';
import { CertificadosService } from './certificados.service';
import { ListaVariaveisComponent } from '../../shared/variaveis/lista-variaveis';
import { AvisoVariaveisComponent, conferirVariaveis } from '../../shared/variaveis/aviso-variaveis';
import { EditorVisualCertificado } from './editor-visual-certificado';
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
    MatButtonToggleModule,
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
    EditorVisualCertificado,
    ListaVariaveisComponent,
    AvisoVariaveisComponent,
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
  /** Modelo com imagem de fundo: o arquivo enviado, a imagem para a tela e os campos posicionados. */
  protected readonly fundoId = signal<string | null>(null);
  protected readonly fundoUrl = signal<string | null>(null);
  protected readonly enviandoFundo = signal(false);
  protected readonly campos = signal<CampoPosicionado[]>([]);
  protected readonly exemploVerso = 'Ex.: <h2>Programação</h2>{{{evento.programacao}}}';

  /** Campo onde a variavel clicada entra. */
  private alvo: { campo: Campo; el: HTMLTextAreaElement } | null = null;

  protected readonly form = inject(NonNullableFormBuilder).group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    unidadeId: [null as number | null],
    tipo: ['HTML' as TipoModelo],
    orientacao: ['PAISAGEM' as OrientacaoCertificado, Validators.required],
    htmlConteudo: [HTML_INICIAL],
    cssConteudo: [CSS_INICIAL],
    versoHtml: [''],
    ativo: [true],
  });

  /**
   * De quem sao os logotipos da previa e do editor visual: a unidade do modelo; num modelo geral, a unidade
   * em uso (sem ela, os logotipos gerais do cliente).
   */
  private readonly unidadeDaPrevia = toSignal(
    this.form.controls.unidadeId.valueChanges.pipe(
      startWith(null),
      switchMap(() => of(this.form.controls.unidadeId.value ?? this.unidadeAtual.id() ?? null)),
    ),
    { initialValue: null },
  );
  private readonly logotiposApi = inject(LogotiposService);
  protected readonly logotipos = toSignal(
    toObservable(this.unidadeDaPrevia).pipe(
      switchMap((id) =>
        this.logotiposApi.efetivos(id).pipe(catchError(() => of(null as LogotiposEfetivos | null))),
      ),
    ),
    { initialValue: null },
  );

  protected readonly podeEditar = computed(() => {
    const m = this.modelo();
    return !m || this.superAdmin || m.unidadeId != null;
  });

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => this.trocarUrlFundo(null));
    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    if (id) {
      this.carregando.set(true);
      this.service.modelo(id).subscribe({
        next: (m) => {
          this.modelo.set(m);
          this.form.reset({
            nome: m.nome,
            unidadeId: m.unidadeId,
            tipo: m.tipo,
            orientacao: m.orientacao,
            htmlConteudo: m.htmlConteudo ?? '',
            cssConteudo: m.cssConteudo ?? '',
            versoHtml: m.versoHtml ?? '',
            ativo: m.ativo,
          });
          this.form.controls.tipo.disable();
          this.campos.set(m.campos ?? []);
          this.fundoId.set(m.imagemFundoId);
          if (m.imagemFundoId) this.carregarFundo(m.imagemFundoId);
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
    // ao escolher "imagem de fundo" num modelo novo, ja vem com os campos de partida
    this.form.controls.tipo.valueChanges.pipe(takeUntilDestroyed(destroy)).subscribe((t) => {
      if (t === 'IMAGEM_FUNDO' && !this.campos().length) {
        this.campos.set(camposPadrao(this.form.controls.orientacao.value));
      }
    });
    // previa automatica pouco depois de parar de digitar ou de mexer nos campos
    merge(this.form.valueChanges, toObservable(this.campos).pipe(skip(1)))
      .pipe(debounceTime(1500), takeUntilDestroyed(destroy))
      .subscribe(() => this.gerarPrevia());
  }

  protected get comFundo(): boolean {
    return this.form.controls.tipo.value === 'IMAGEM_FUNDO';
  }

  protected escolherFundo(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    if (arquivo.size > 10 * 1024 * 1024) {
      this.notificacao.aviso('O arquivo passa de 10 MB.');
      return;
    }
    this.enviandoFundo.set(true);
    this.service.enviarFundo(arquivo).subscribe({
      next: (f) => {
        this.enviandoFundo.set(false);
        this.fundoId.set(f.id);
        this.form.markAsDirty();
        this.carregarFundo(f.id);
        this.gerarPrevia();
      },
      error: () => this.enviandoFundo.set(false),
    });
  }

  private carregarFundo(id: string): void {
    this.service.imagemFundo(id).subscribe((b) => this.trocarUrlFundo(URL.createObjectURL(b)));
  }

  private trocarUrlFundo(url: string | null): void {
    const antiga = this.fundoUrl();
    if (antiga) URL.revokeObjectURL(antiga);
    this.fundoUrl.set(url);
  }

  protected alterarCampos(lista: CampoPosicionado[]): void {
    this.campos.set(lista);
    this.form.markAsDirty();
  }

  protected foco(campo: Campo, ev: FocusEvent): void {
    this.alvo = { campo, el: ev.target as HTMLTextAreaElement };
  }

  /** Insere {{variavel}} (ou {{{variavel}}} para os blocos prontos) onde estava o cursor. */
  protected inserir(nome: string): void {
    if (!this.podeEditar()) return;
    const bruta = [
      'certificado.texto',
      'certificado.qrcode',
      'assinaturas',
      'evento.programacao',
      'unidade.logo',
      'unidade.logoFundoEscuro',
      'unidade.simbolo',
      'unidade.logoMonocromatico',
      'sistema.logo',
      'evento.parceiros',
    ].includes(nome);
    const texto = bruta ? `{{{${nome}}}}` : `{{${nome}}}`;
    const alvo = this.alvo ?? null;
    const campo: Campo = alvo?.campo ?? (this.comFundo ? 'versoHtml' : 'htmlConteudo');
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
    if (v.tipo === 'HTML' ? !v.htmlConteudo.trim() : !this.fundoId()) return;
    this.gerandoPrevia.set(true);
    this.service
      .previaModelo({
        tipo: v.tipo,
        orientacao: v.orientacao,
        htmlConteudo: v.htmlConteudo,
        cssConteudo: v.cssConteudo || null,
        versoHtml: v.versoHtml || null,
        imagemFundoId: v.tipo === 'IMAGEM_FUNDO' ? this.fundoId() : null,
        campos: v.tipo === 'IMAGEM_FUNDO' ? this.campos() : null,
        verso: this.comVerso && !!v.versoHtml,
        unidadeId: this.unidadeDaPrevia(),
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

  /** Textos com variaveis que o servidor confere ao salvar (HTML, verso e os campos de texto do visual). */
  protected textosComVariaveis(): string[] {
    const v = this.form.getRawValue();
    const comFundo = v.tipo === 'IMAGEM_FUNDO';
    return [
      comFundo ? '' : v.htmlConteudo,
      v.versoHtml,
      ...(comFundo
        ? this.campos()
            .filter((c) => c.tipo === 'TEXTO')
            .map((c) => c.conteudo ?? '')
        : []),
    ];
  }

  protected salvar(): void {
    const v = this.form.getRawValue();
    const semHtml = v.tipo === 'HTML' && !v.htmlConteudo.trim();
    if (this.form.invalid || semHtml) {
      this.form.markAllAsTouched();
      if (semHtml) this.notificacao.aviso('Informe o HTML da frente.');
      return;
    }
    if (v.tipo === 'IMAGEM_FUNDO' && !this.fundoId()) {
      this.notificacao.aviso('Envie a imagem de fundo do certificado.');
      return;
    }
    const problema = conferirVariaveis(this.textosComVariaveis(), this.variaveis());
    if (problema) {
      this.notificacao.erro(problema + ' Corrija antes de salvar.');
      return;
    }
    this.salvando.set(true);
    const comFundo = v.tipo === 'IMAGEM_FUNDO';
    this.service
      .salvarModelo(this.modelo()?.id ?? null, {
        ...v,
        htmlConteudo: comFundo ? null : v.htmlConteudo,
        cssConteudo: comFundo ? null : v.cssConteudo || null,
        versoHtml: v.versoHtml || null,
        imagemFundoId: comFundo ? this.fundoId() : null,
        campos: comFundo ? this.campos() : null,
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
