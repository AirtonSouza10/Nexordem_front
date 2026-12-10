import { COMMA, ENTER, SEMICOLON } from '@angular/cdk/keycodes';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import {
  Contato,
  EmailEditorRequest,
  MAX_EMAILS_TESTE,
  VerificacaoEmail,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { ChecagensLista } from './checagens-lista';
import { MailingService } from './mailing.service';
import { SeletorContato } from './seletor-contato';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Envio de teste para ate 5 e-mails, com os dados de um contato real (ou de exemplo). */
@Component({
  selector: 'app-envio-teste-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    SeletorContato,
    ChecagensLista,
  ],
  template: `
    @if (enviando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Enviando" />
    }
    <h2 mat-dialog-title>Enviar teste</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline" class="largo">
        <mat-label>Enviar para (até {{ max }} e-mails)</mat-label>
        <mat-chip-grid #grade aria-label="E-mails do teste">
          @for (e of emails(); track e) {
            <mat-chip-row (removed)="remover(e)">
              {{ e }}
              <button matChipRemove [attr.aria-label]="'Remover ' + e">
                <mat-icon>cancel</mat-icon>
              </button>
            </mat-chip-row>
          }
          <input
            placeholder="email@exemplo.com"
            [matChipInputFor]="grade"
            [matChipInputSeparatorKeyCodes]="separadores"
            [matChipInputAddOnBlur]="true"
            [disabled]="emails().length >= max"
            (matChipInputTokenEnd)="adicionar($event)"
          />
        </mat-chip-grid>
        @if (erroEmail()) {
          <mat-hint class="erro">{{ erroEmail() }}</mat-hint>
        } @else {
          <mat-hint>Separe com Enter ou vírgula. O assunto chega com "[Teste]".</mat-hint>
        }
      </mat-form-field>
      <app-seletor-contato [unidadeId]="dados.unidadeId" [(contato)]="contato" />

      <h3 class="titulo">Checagens</h3>
      @if (verificacao(); as v) {
        <app-checagens-lista [itens]="v.itens" />
        @if (!v.podeEnviar) {
          <p class="nota">
            O teste pode ser enviado mesmo assim; a campanha não sai enquanto houver erros.
          </p>
        }
      } @else {
        <p class="nota">Conferindo o e-mail…</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!emails().length || enviando() || !dados.assunto.trim()"
        (click)="enviar()"
      >
        <mat-icon>send</mat-icon> Enviar teste
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .largo {
      width: 100%;
      min-width: min(520px, 80vw);
      margin-top: 8px;
    }
    app-seletor-contato {
      display: block;
      margin-top: 12px;
    }
    .erro {
      color: var(--mat-sys-error);
    }
    .titulo {
      margin: 20px 0 8px;
      font-size: 15px;
    }
    .nota {
      color: var(--nx-slate);
      font-size: 13px;
    }
  `,
})
export class EnvioTesteDialog {
  protected readonly dados = inject<EmailEditorRequest>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EnvioTesteDialog, boolean>);
  private readonly service = inject(MailingService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly max = MAX_EMAILS_TESTE;
  protected readonly separadores = [ENTER, COMMA, SEMICOLON];
  protected readonly emails = signal<string[]>([]);
  protected readonly contato = signal<Contato | null>(null);
  protected readonly verificacao = signal<VerificacaoEmail | null>(null);
  protected readonly erroEmail = signal<string | null>(null);
  protected readonly enviando = signal(false);

  constructor() {
    const meu = inject(AuthService).usuario()?.email;
    if (meu) this.emails.set([meu]);
    this.service.verificar(this.dados).subscribe((v) => this.verificacao.set(v));
  }

  protected adicionar(e: MatChipInputEvent): void {
    const partes = (e.value || '')
      .split(/[\s,;]+/)
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
    const lista = [...this.emails()];
    for (const p of partes) {
      if (!EMAIL.test(p)) {
        this.erroEmail.set(`E-mail inválido: ${p}`);
        return;
      }
      if (lista.length >= this.max) {
        this.erroEmail.set(`No máximo ${this.max} e-mails.`);
        break;
      }
      if (!lista.includes(p)) lista.push(p);
    }
    this.erroEmail.set(null);
    this.emails.set(lista);
    e.chipInput.clear();
  }

  protected remover(e: string): void {
    this.emails.set(this.emails().filter((x) => x !== e));
  }

  protected enviar(): void {
    this.enviando.set(true);
    this.service
      .enviarTeste({ ...this.dados, contatoId: this.contato()?.id ?? null, emails: this.emails() })
      .subscribe({
        next: (r) => {
          this.enviando.set(false);
          this.notificacao.sucesso(
            r.enviadosPara.length === 1
              ? `Teste enviado para ${r.enviadosPara[0]}.`
              : `Teste enviado para ${r.enviadosPara.length} e-mails.`,
          );
          this.ref.close(true);
        },
        error: () => this.enviando.set(false),
      });
  }
}
