import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { FormularioPublico, InscricaoConfirmada } from '../../core/models/mailing.models';
import { TurnstileWidget } from '../../shared/turnstile';
import { TopoPublico } from '../agenda/topo-publico';
import { MailingPublicoService } from '../mailing/mailing.service';

/**
 * Formulario publico de inscricao na lista da unidade (/m/inscricao/:unidadeId). Depois do envio a pessoa
 * recebe um link de confirmacao; a mensagem e a mesma esteja o e-mail na lista ou nao.
 */
@Component({
  selector: 'app-inscricao-lista',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatRadioModule,
    TopoPublico,
    TurnstileWidget,
  ],
  template: `
    <app-topo-publico [unidadeId]="unidadeNumero" />
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <main class="conteudo estreito">
      @if (formulario(); as f) {
        <p class="sobre">{{ f.unidadeNome }}</p>
        <h1>{{ f.titulo }}</h1>
        @if (f.texto) {
          <p class="texto">{{ f.texto }}</p>
        }
        <div class="painel">
          @if (enviado()) {
            <div class="ok" role="status">
              <mat-icon>mark_email_read</mat-icon>
              <div>
                <strong>Falta só confirmar</strong>
                <p>
                  Se o endereço estiver correto, você vai receber em instantes um e-mail com o link
                  de confirmação. Confira também a caixa de spam. O link vale por 7 dias.
                </p>
              </div>
            </div>
          } @else {
            <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
              <mat-form-field appearance="outline">
                <mat-label>Nome</mat-label>
                <input matInput formControlName="nome" autocomplete="name" maxlength="200" />
                @if (form.controls.nome.invalid) {
                  <mat-error>Informe seu nome.</mat-error>
                }
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>E-mail</mat-label>
                <input
                  matInput
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  maxlength="150"
                />
                @if (form.controls.email.invalid) {
                  <mat-error>Informe um e-mail válido.</mat-error>
                }
              </mat-form-field>

              @if (f.categorias.length) {
                <fieldset>
                  <legend>O que você quer receber?</legend>
                  <mat-radio-group formControlName="categoriaId">
                    @for (c of f.categorias; track c.id) {
                      <mat-radio-button [value]="c.id">
                        <span class="opcao">
                          <strong>{{ c.nome }}</strong>
                          @if (c.descricao) {
                            <small>{{ c.descricao }}</small>
                          }
                        </span>
                      </mat-radio-button>
                    }
                  </mat-radio-group>
                </fieldset>
              }

              <mat-checkbox formControlName="consentimento">
                Autorizo a {{ f.unidadeNome }} a me enviar e-mails com convites, cursos e
                comunicados. Posso sair da lista a qualquer momento pelo link em cada e-mail (LGPD).
              </mat-checkbox>
              @if (form.controls.consentimento.invalid && form.controls.consentimento.touched) {
                <span class="erro">É preciso autorizar para entrar na lista.</span>
              }

              @if (f.captchaChaveSite) {
                <app-turnstile [chave]="f.captchaChaveSite" (token)="captcha.set($event)" />
              }
              @if (erro(); as e) {
                <span class="erro" role="alert">{{ e }}</span>
              }
              <button mat-flat-button type="submit" [disabled]="enviando()">
                <mat-icon>mail</mat-icon> Quero receber
              </button>
            </form>
          }
        </div>
      } @else if (indisponivel()) {
        <h1>Formulário indisponível</h1>
        <div class="painel">
          <p>Este formulário de inscrição não está recebendo inscrições no momento.</p>
        </div>
      }
    </main>
  `,
  styleUrl: '../agenda/publico.scss',
  styles: `
    .sobre {
      margin: 0 0 4px;
      color: var(--nx-accent-text);
      font-weight: 600;
    }
    .texto {
      color: var(--nx-text-muted);
      margin: 0 0 16px;
      white-space: pre-line;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: stretch;
    }
    form > button {
      align-self: flex-start;
      margin-top: 8px;
    }
    fieldset {
      border: 0;
      padding: 0;
      margin: 0 0 8px;
    }
    legend {
      font-weight: 600;
      margin-bottom: 4px;
    }
    mat-radio-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .opcao {
      display: flex;
      flex-direction: column;
      small {
        color: var(--nx-text-muted);
      }
    }
    .erro {
      color: var(--nx-danger-text, #b42318);
      font-size: 13px;
    }
    .ok {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      mat-icon {
        color: var(--nx-success-text);
        flex: none;
      }
      p {
        margin: 4px 0 0;
      }
    }
  `,
})
export class InscricaoLista implements OnInit {
  readonly unidadeId = input.required<string>();
  private readonly service = inject(MailingPublicoService);
  private readonly turnstile = viewChild(TurnstileWidget);
  protected readonly formulario = signal<FormularioPublico | null>(null);
  protected readonly indisponivel = signal(false);
  protected readonly carregando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly captcha = signal<string | null>(null);
  protected unidadeNumero: number | null = null;

  protected readonly form = inject(NonNullableFormBuilder).group({
    nome: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    categoriaId: [null as number | null],
    consentimento: [false, Validators.requiredTrue],
  });

  ngOnInit(): void {
    this.unidadeNumero = Number(this.unidadeId()) || null;
    if (!this.unidadeNumero) {
      this.carregando.set(false);
      this.indisponivel.set(true);
      return;
    }
    this.service.formulario(this.unidadeNumero).subscribe({
      next: (f) => {
        this.formulario.set(f);
        const padrao = f.categorias.some((c) => c.id === f.categoriaPadraoId)
          ? f.categoriaPadraoId
          : (f.categorias[0]?.id ?? null);
        this.form.controls.categoriaId.setValue(padrao);
        this.carregando.set(false);
      },
      error: () => {
        this.carregando.set(false);
        this.indisponivel.set(true);
      },
    });
  }

  protected enviar(): void {
    const f = this.formulario();
    if (!f) return;
    this.erro.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (f.captchaChaveSite && !this.captcha()) {
      this.erro.set('Confirme que você não é um robô.');
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.service
      .inscrever(f.unidadeId, {
        nome: v.nome.trim(),
        email: v.email.trim(),
        categoriaId: f.categorias.length ? v.categoriaId : null,
        consentimento: v.consentimento,
        captcha: this.captcha(),
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.enviado.set(true);
        },
        error: (e: HttpErrorResponse) => {
          this.enviando.set(false);
          this.erro.set(e.error?.mensagem ?? 'Não foi possível enviar. Tente de novo.');
          this.turnstile()?.reiniciar();
          this.captcha.set(null);
        },
      });
  }
}

/**
 * Link do e-mail de confirmacao (/m/confirmar-inscricao/:token). Pede um clique para que antivirus e
 * pre-visualizadores que abrem links nao confirmem sozinhos.
 */
@Component({
  selector: 'app-confirmar-inscricao',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, TopoPublico],
  template: `
    <app-topo-publico />
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Confirmando" />
    }
    <main class="conteudo estreito">
      <h1>Confirmar inscrição</h1>
      <div class="painel">
        @if (confirmada(); as c) {
          <p class="ok" role="status">
            <mat-icon>verified</mat-icon>
            <span>
              Pronto! <strong>{{ c.emailMascarado }}</strong> está na lista de e-mails de
              <strong>{{ c.unidadeNome }}</strong>
              @if (c.categoriaNome) {
                ({{ c.categoriaNome }})
              }
              . Você pode sair a qualquer momento pelo link no fim de cada e-mail.
            </span>
          </p>
        } @else if (mensagemErro(); as m) {
          <p>{{ m }}</p>
        } @else {
          <p>Falta só um clique para você começar a receber nossos e-mails.</p>
          <button mat-flat-button type="button" (click)="confirmar()" [disabled]="carregando()">
            Confirmar minha inscrição
          </button>
        }
      </div>
    </main>
  `,
  styleUrl: '../agenda/publico.scss',
  styles: `
    .ok {
      display: flex;
      gap: 8px;
      align-items: flex-start;
    }
    .ok mat-icon {
      color: var(--nx-success-text);
      flex: none;
    }
  `,
})
export class ConfirmarInscricao {
  readonly token = input.required<string>();
  private readonly service = inject(MailingPublicoService);
  protected readonly confirmada = signal<InscricaoConfirmada | null>(null);
  protected readonly mensagemErro = signal<string | null>(null);
  protected readonly carregando = signal(false);

  protected confirmar(): void {
    this.carregando.set(true);
    this.service.confirmarInscricao(this.token()).subscribe({
      next: (c) => {
        this.confirmada.set(c);
        this.carregando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.carregando.set(false);
        this.mensagemErro.set(
          e.status === 422 && e.error?.mensagem
            ? e.error.mensagem
            : 'Este link não é válido. Preencha o formulário de inscrição de novo.',
        );
      },
    });
  }
}
