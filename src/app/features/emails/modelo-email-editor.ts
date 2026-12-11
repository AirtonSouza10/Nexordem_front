import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { QuillEditorComponent } from 'ngx-quill';
import type Quill from 'quill';
import { filter, map, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  AJUDA_FINALIDADE,
  FinalidadeEmail,
  ModeloEmail,
  NOME_FINALIDADE,
  PreviaEmail as Previa,
} from '../../core/models/emails.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { EmailsService } from './emails.service';
import { VariaveisService } from '../../core/variaveis/variaveis.service';
import { ListaVariaveisComponent } from '../../shared/variaveis/lista-variaveis';
import { AvisoVariaveisComponent, conferirVariaveis } from '../../shared/variaveis/aviso-variaveis';
import { PreviaEmail } from './previa-email';
import { rotularBarraQuill } from '../../shared/quill-acessivel';

const BARRA = [
  ['bold', 'italic', 'underline'],
  [{ header: [2, 3, false] }],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['link', 'blockquote'],
  ['clean'],
];

/** Cadastro de um modelo de e-mail: texto rico, variaveis e pre-visualizacao. */
@Component({
  selector: 'app-modelo-email-editor',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTooltipModule,
    QuillEditorComponent,
    PreviaEmail,
    ListaVariaveisComponent,
    AvisoVariaveisComponent,
  ],
  templateUrl: './modelo-email-editor.html',
  styleUrl: './modelo-email-editor.scss',
})
export class ModeloEmailEditor {
  private readonly service = inject(EmailsService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly barra = BARRA;
  protected readonly nomeFinalidade = NOME_FINALIDADE;
  protected readonly ajudaFinalidade = AJUDA_FINALIDADE;
  protected readonly finalidades = Object.keys(NOME_FINALIDADE) as FinalidadeEmail[];
  protected readonly unidades = this.unidadeAtual.unidades;
  protected readonly variaveis = toSignal(this.service.variaveis(), { initialValue: [] });
  /** Links do rodape do mailing, aceitos nos e-mails feitos no editor visual. */
  protected readonly toleradas = toSignal(
    inject(VariaveisService)
      .contexto('EVENTO_INSCRICAO')
      .pipe(map((c) => c.toleradas)),
    { initialValue: [] as string[] },
  );

  protected readonly modelo = signal<ModeloEmail | null>(null);
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly previa = signal<Previa | null>(null);
  protected readonly gerandoPrevia = signal(false);
  protected codigoInscricao = '';

  /** Onde o botao de variavel insere o texto: no assunto ou no corpo. */
  private alvo: 'assunto' | 'corpo' = 'corpo';
  private quill?: Quill;
  private readonly campoAssunto = viewChild<ElementRef<HTMLInputElement>>('campoAssunto');

  protected readonly form = inject(NonNullableFormBuilder).group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    finalidade: ['CONFIRMACAO_INSCRICAO' as FinalidadeEmail, Validators.required],
    unidadeId: [null as number | null],
    assunto: ['', [Validators.required, Validators.maxLength(250)]],
    corpoHtml: ['', Validators.required],
    ativo: [true],
  });

  /** Gestor so altera modelos da propria unidade; os do sistema ele apenas ve. */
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
            finalidade: m.finalidade,
            unidadeId: m.unidadeId,
            assunto: m.assunto,
            corpoHtml: m.corpoHtml,
            ativo: m.ativo,
          });
          if (!this.podeEditar()) this.form.disable();
          else if (m.padrao) this.form.controls.finalidade.disable();
          this.carregando.set(false);
          this.gerarPrevia();
        },
        error: () => this.carregando.set(false),
      });
    } else if (!this.superAdmin) {
      this.form.controls.unidadeId.setValue(this.unidadeAtual.id());
    }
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

  /** Insere {{variavel}} onde o cursor estava (assunto ou corpo). */
  protected inserir(nome: string): void {
    if (!this.podeEditar()) return;
    const texto = `{{${nome}}}`;
    const campo = this.campoAssunto()?.nativeElement;
    if (this.alvo === 'assunto' && campo) {
      const valor = this.form.controls.assunto.value;
      const ini = campo.selectionStart ?? valor.length;
      const fim = campo.selectionEnd ?? ini;
      this.form.controls.assunto.setValue(valor.slice(0, ini) + texto + valor.slice(fim));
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

  protected gerarPrevia(): void {
    const v = this.form.getRawValue();
    if (!v.assunto.trim() || !v.corpoHtml) {
      this.notificacao.aviso('Preencha o assunto e o texto para pré-visualizar.');
      return;
    }
    this.gerandoPrevia.set(true);
    this.service
      .previa({
        assunto: v.assunto,
        corpoHtml: v.corpoHtml,
        codigoInscricao: this.codigoInscricao.trim() || null,
        unidadeId: v.unidadeId ?? this.unidadeAtual.id() ?? null,
        visual: this.modelo()?.visual ?? false,
      })
      .subscribe({
        next: (p) => {
          this.previa.set(p);
          this.gerandoPrevia.set(false);
        },
        error: () => this.gerandoPrevia.set(false),
      });
  }

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v0 = this.form.getRawValue();
    const problema = conferirVariaveis(
      [v0.assunto, v0.corpoHtml],
      this.variaveis(),
      this.toleradas(),
    );
    if (problema) {
      this.notificacao.erro(problema + ' Corrija antes de salvar.');
      return;
    }
    this.salvando.set(true);
    const v = this.form.getRawValue();
    this.service.salvarModelo(this.modelo()?.id ?? null, v).subscribe({
      next: (m) => {
        this.salvando.set(false);
        this.notificacao.sucesso('Modelo salvo.');
        if (!this.modelo()) {
          this.router.navigate(['/modelos-email', m.id], { replaceUrl: true });
        }
        this.modelo.set(m);
        this.form.markAsPristine();
      },
      error: () => this.salvando.set(false),
    });
  }

  /** Descarta o e-mail do editor visual e restaura o texto simples. */
  protected voltarSimples(): void {
    const m = this.modelo();
    if (!m) return;
    confirmar(this.dialog, {
      titulo: 'Voltar ao modelo simples?',
      mensagem:
        'O e-mail montado no editor visual será descartado e o texto simples de antes volta a ser usado nos envios.',
      confirmar: 'Voltar ao simples',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.desfazerModeloVisual(m.id)),
      )
      .subscribe((r) => {
        this.modelo.set(r);
        this.form.patchValue({ corpoHtml: r.corpoHtml });
        this.form.markAsPristine();
        this.notificacao.sucesso('O modelo voltou ao texto simples.');
        this.gerarPrevia();
      });
  }

  protected excluir(): void {
    const m = this.modelo();
    if (!m) return;
    confirmar(this.dialog, {
      titulo: 'Excluir modelo',
      mensagem: `Excluir "${m.nome}"? E-mails já enviados não mudam.`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirModelo(m.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Modelo excluído.');
        this.router.navigate(['/modelos-email']);
      });
  }
}
