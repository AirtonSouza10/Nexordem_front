import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TurnstileWidget } from '../../shared/turnstile';
import { LandingService, SistemaPublico } from './landing.service';

/** "Fale conosco / Solicitar demonstracao": grava o pedido e avisa o comercial. */
@Component({
  selector: 'app-contato-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    TurnstileWidget,
  ],
  template: `
    @if (enviado()) {
      <div class="sucesso" role="status">
        <mat-icon aria-hidden="true">mark_email_read</mat-icon>
        <div>
          <strong>Mensagem recebida.</strong>
          <p>Obrigado pelo contato. Vamos responder no e-mail informado.</p>
        </div>
      </div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="enviar()" class="form" novalidate>
        <mat-form-field appearance="outline">
          <mat-label>Seu nome</mat-label>
          <input matInput formControlName="nome" maxlength="150" autocomplete="name" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o seu nome</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>E-mail</mat-label>
          <input
            matInput
            type="email"
            formControlName="email"
            maxlength="150"
            autocomplete="email"
          />
          @if (form.controls.email.hasError('required')) {
            <mat-error>Informe o seu e-mail</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error>E-mail inválido</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Telefone (opcional)</mat-label>
          <input matInput type="tel" formControlName="telefone" maxlength="30" autocomplete="tel" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Instituição ou empresa (opcional)</mat-label>
          <input
            matInput
            formControlName="organizacao"
            maxlength="150"
            autocomplete="organization"
          />
        </mat-form-field>
        @if (sistemas().length) {
          <mat-form-field appearance="outline" class="largo">
            <mat-label>Sistema de interesse</mat-label>
            <mat-select formControlName="sistema">
              <mat-option [value]="null">Ainda não sei</mat-option>
              @for (s of sistemas(); track s.codigo) {
                <mat-option [value]="s.codigo">{{ s.nome }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
        <mat-form-field appearance="outline" class="largo">
          <mat-label>Mensagem</mat-label>
          <textarea matInput formControlName="mensagem" rows="4" maxlength="2000"></textarea>
          <mat-hint>Conte um pouco do que você precisa ou peça uma demonstração.</mat-hint>
          @if (form.controls.mensagem.hasError('required')) {
            <mat-error>Escreva a sua mensagem</mat-error>
          }
        </mat-form-field>
        <!-- armadilha para robos: fica fora da tela e da navegacao -->
        <div class="armadilha" aria-hidden="true">
          <label>Site <input formControlName="site" tabindex="-1" autocomplete="off" /></label>
        </div>
        @if (chaveCaptcha(); as chave) {
          <div class="largo"><app-turnstile [chave]="chave" (token)="captcha.set($event)" /></div>
        }
        @if (erro()) {
          <p class="erro largo" role="alert">{{ erro() }}</p>
        }
        <div class="largo acoes">
          <button mat-flat-button type="submit" [disabled]="enviando()">
            <mat-icon>send</mat-icon> {{ enviando() ? 'Enviando…' : 'Enviar mensagem' }}
          </button>
        </div>
      </form>
    }
  `,
  styles: `
    .form {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--nx-space-1) var(--nx-space-4);
    }
    .largo {
      grid-column: 1 / -1;
    }
    .armadilha {
      position: absolute;
      left: -10000px;
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .erro {
      margin: 0;
      color: var(--nx-error-text);
    }
    .acoes {
      margin-top: var(--nx-space-2);
    }
    .sucesso {
      display: flex;
      gap: var(--nx-space-3);
      padding: var(--nx-space-5);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-success-bg);
      color: var(--nx-success-text);
      p {
        margin: var(--nx-space-1) 0 0;
      }
    }
    @media (max-width: 599.98px) {
      .form {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class ContatoForm implements OnInit {
  readonly sistemas = input<SistemaPublico[]>([]);
  /** Sistema ja escolhido (pagina de detalhe do sistema). */
  readonly sistemaInicial = input<string | null>(null);

  private readonly service = inject(LandingService);
  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly chaveCaptcha = signal<string | null>(null);
  protected readonly captcha = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    telefone: [''],
    organizacao: [''],
    sistema: [null as string | null],
    mensagem: ['', Validators.required],
    site: [''],
  });

  ngOnInit(): void {
    this.form.controls.sistema.setValue(this.sistemaInicial());
    this.service.configuracao().subscribe((c) => this.chaveCaptcha.set(c.captchaChaveSite ?? null));
  }

  enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.chaveCaptcha() && !this.captcha()) {
      this.erro.set('Confirme que você não é um robô.');
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    this.service.contato({ ...this.form.getRawValue(), captcha: this.captcha() }).subscribe({
      next: () => {
        this.enviando.set(false);
        this.enviado.set(true);
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.erro.set(
          e.status === 0
            ? 'Não foi possível conectar. Verifique sua conexão e tente de novo.'
            : (e.error?.mensagem ?? 'Não foi possível enviar agora. Tente novamente.'),
        );
      },
    });
  }
}
