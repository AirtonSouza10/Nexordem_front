import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { debounceTime, merge, of, switchMap, catchError } from 'rxjs';
import {
  NOME_FUNCAO,
  NOME_MODALIDADE,
  NOME_TIPO_EVENTO,
  ResultadoPreco,
} from '../../core/models/eventos.models';
import {
  EventoPublico,
  MinhaInscricao,
  NOME_STATUS_INSCRICAO,
} from '../../core/models/inscricoes-evento.models';
import { urlArquivo } from '../../shared/arquivos';
import {
  CamposParticipante,
  CATEGORIAS_COM_OAB,
  dadosDoParticipante,
  exigirOab,
  grupoParticipante,
} from '../../shared/campos-participante';
import { CamposPerguntas, grupoPerguntas, respostasDo } from '../../shared/campos-perguntas';
import { cpfValido, formatarCargaHoraria, somenteDigitos } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { TurnstileWidget } from '../../shared/turnstile';
import { PublicoEventosService } from './publico-eventos.service';
import { metaCompartilhamento } from '../../shared/compartilhamento';
import { TopoPublico } from './topo-publico';

/** Pagina publica do evento com o formulario de inscricao e o preco calculado na hora. */
@Component({
  selector: 'app-evento-publico',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    TopoPublico,
    CamposParticipante,
    CamposPerguntas,
    TurnstileWidget,
  ],
  templateUrl: './evento-publico.html',
  styleUrl: './publico.scss',
  styles: `
    .banner {
      width: 100%;
      aspect-ratio: 16 / 6;
      object-fit: cover;
      border-radius: 16px;
      display: block;
      margin-bottom: 16px;
    }
    .colunas {
      display: grid;
      gap: 24px;
      grid-template-columns: minmax(0, 1fr) minmax(0, 420px);
      align-items: start;
    }
    @media (max-width: 860px) {
      .colunas {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .infos {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 12px 0;
    }
    .descricao {
      line-height: 1.5;
    }
    .sessoes,
    .equipe,
    .lotes {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .sessoes li,
    .equipe li {
      padding: 10px 14px;
      border-radius: 12px;
      background: var(--mat-sys-surface);
      border: 1px solid var(--mat-sys-outline-variant);
    }
    .equipe li {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    .equipe img {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      object-fit: cover;
      flex: none;
    }
    .lotes li {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .lotes .vigente {
      font-weight: 600;
      color: var(--mat-sys-primary);
    }
    .lotes .esgotado {
      text-decoration: line-through;
      color: var(--mat-sys-on-surface-variant);
    }
    .lateral {
      position: sticky;
      top: 16px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    @media (max-width: 860px) {
      .lateral {
        position: static;
      }
    }
    .preco-destaque {
      font: var(--mat-sys-headline-small);
      color: var(--mat-sys-primary);
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .categoria-ajuda {
      margin: -8px 0 12px;
    }
    .arquivo {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin: 4px 0 12px;
    }
    .erro {
      color: var(--mat-sys-error);
      font: var(--mat-sys-body-small);
    }
    .enviar {
      margin-top: 12px;
    }
    .sucesso {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .sucesso mat-icon.grande {
      font-size: 56px;
      width: 56px;
      height: 56px;
      color: var(--mat-sys-primary);
    }
    .codigo {
      font: var(--mat-sys-headline-medium);
      letter-spacing: 2px;
    }
  `,
})
export class EventoPublicoPagina {
  readonly slug = input.required<string>();

  private readonly service = inject(PublicoEventosService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly turnstile = viewChild(TurnstileWidget);

  protected readonly nomeTipo = NOME_TIPO_EVENTO;
  protected readonly nomeModalidade = NOME_MODALIDADE;
  protected readonly nomeFuncao = NOME_FUNCAO;
  protected readonly nomeStatus = NOME_STATUS_INSCRICAO;
  protected readonly url = urlArquivo;
  protected readonly carga = formatarCargaHoraria;

  protected readonly evento = signal<EventoPublico | null>(null);
  private readonly compartilhar = metaCompartilhamento();
  /** Unidade organizadora para o logo do topo (undefined enquanto carrega o evento). */
  protected readonly unidadeDoTopo = computed(() =>
    this.naoEncontrado() ? null : this.evento()?.unidadeId,
  );
  protected readonly naoEncontrado = signal(false);
  protected readonly enviando = signal(false);
  protected readonly preco = signal<ResultadoPreco | null>(null);
  protected readonly comprovante = signal<File | null>(null);
  protected readonly captcha = signal<string | null>(null);
  protected readonly resultado = signal<MinhaInscricao | null>(null);
  protected readonly respostas = signal(new FormGroup({}));

  protected readonly form = new FormGroup({
    participante: grupoParticipante(),
    categoriaId: new FormControl<number | null>(null, Validators.required),
    cupom: new FormControl('', { nonNullable: true }),
    aceite: new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue }),
    site: new FormControl('', { nonNullable: true }),
  });

  private readonly categoriaId = toSignal(this.form.controls.categoriaId.valueChanges, {
    initialValue: null,
  });
  protected readonly categoria = computed(() =>
    this.evento()?.categorias.find((c) => c.id === this.categoriaId()),
  );
  protected readonly exigeOab = computed(() =>
    CATEGORIAS_COM_OAB.includes(this.categoria()?.codigo ?? ''),
  );
  /** Comprovante pedido pela categoria ou por um desconto que vai ser aplicado. */
  protected readonly pedeComprovante = computed(
    () => !!this.categoria()?.exigeComprovante || !!this.preco()?.exigeComprovante,
  );
  protected readonly vaiParaEspera = computed(() => {
    const e = this.evento();
    return !!e && e.vagasRestantes === 0 && e.permiteListaEspera;
  });

  constructor() {
    effect(() => {
      this.service.evento(this.slug()).subscribe({
        next: (e) => {
          this.evento.set(e);
          this.respostas.set(grupoPerguntas(e.perguntas));
          if (e.categorias.length === 1)
            this.form.controls.categoriaId.setValue(e.categorias[0].id);
          document.title = `${e.titulo} · ${e.unidadeNome}`;
          this.compartilhar({
            titulo: e.titulo,
            descricao: e.descricao,
            imagem: urlArquivo(e.bannerUrl),
          });
        },
        error: () => this.naoEncontrado.set(true),
      });
    });
    this.form.controls.categoriaId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        queueMicrotask(() => exigirOab(this.form.controls.participante, this.exigeOab())),
      );
    // preco na hora: categoria, cupom e CPF (descontos por lista de CPF / integrante de comissao)
    merge(
      this.form.controls.categoriaId.valueChanges,
      this.form.controls.cupom.valueChanges,
      this.form.controls.participante.controls.cpf.valueChanges,
    )
      .pipe(
        debounceTime(400),
        switchMap(() => {
          const e = this.evento();
          const categoriaId = this.form.controls.categoriaId.value;
          if (!e || e.gratuito || !categoriaId) return of(null);
          const cpf = this.form.controls.participante.controls.cpf.value;
          return this.service
            .simular(e.slug, {
              categoriaId,
              cupom: this.form.controls.cupom.value.trim() || null,
              cpf: cpfValido(cpf) ? somenteDigitos(cpf) : null,
            })
            .pipe(catchError(() => of(null)));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((r) => this.preco.set(r));
  }

  escolherComprovante(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const arquivo = input.files?.[0] ?? null;
    input.value = '';
    if (arquivo && arquivo.size > 5 * 1024 * 1024) {
      this.notificacao.aviso('O arquivo deve ter até 5 MB.');
      return;
    }
    this.comprovante.set(arquivo);
  }

  enviar(): void {
    const e = this.evento();
    if (!e) return;
    if (this.form.invalid || this.respostas().invalid) {
      this.form.markAllAsTouched();
      this.respostas().markAllAsTouched();
      this.notificacao.aviso('Confira os campos destacados.');
      return;
    }
    if (e.captchaChaveSite && !this.captcha()) {
      this.notificacao.aviso('Confirme que você não é um robô.');
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.service
      .inscrever(
        e.slug,
        {
          participante: dadosDoParticipante(this.form.controls.participante),
          categoriaId: v.categoriaId!,
          cupom: v.cupom.trim() || null,
          respostas: respostasDo(this.respostas()),
          aceiteLgpd: v.aceite,
          site: v.site || null,
          captcha: this.captcha(),
        },
        this.pedeComprovante() ? this.comprovante() : null,
      )
      .subscribe({
        next: (r) => {
          this.enviando.set(false);
          this.resultado.set(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: () => {
          this.enviando.set(false);
          this.turnstile()?.reiniciar();
        },
      });
  }
}
