import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import {
  EmailMensagem,
  NOME_FINALIDADE,
  NOME_STATUS_EMAIL,
  StatusEmail,
} from '../../core/models/emails.models';
import { Evento } from '../../core/models/eventos.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EmailsService } from './emails.service';
import { EmailsAutomaticos } from './emails-automaticos';
import { PreviaEmail } from './previa-email';

/** Mostra o e-mail exatamente como foi (ou sera) enviado. */
@Component({
  selector: 'app-email-dialog',
  imports: [MatDialogModule, MatButtonModule, MatProgressBarModule, PreviaEmail],
  template: `
    <h2 mat-dialog-title>{{ data.mensagem.assunto }}</h2>
    <mat-dialog-content>
      <p class="para">
        Para: {{ data.mensagem.nomeDestinatario ?? '' }} &lt;{{ data.mensagem.destinatario }}&gt;
      </p>
      @if (html(); as h) {
        <app-previa-email [html]="h" />
      } @else {
        <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Fechar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .para {
      margin: 0 0 8px;
      overflow-wrap: anywhere;
      font: var(--mat-sys-body-small);
    }
    app-previa-email {
      --altura: 60vh;
    }
  `,
})
export class EmailDialog {
  protected readonly data = inject<{ eventoId: number; mensagem: EmailMensagem }>(MAT_DIALOG_DATA);
  protected readonly html = signal<string | null>(null);

  constructor() {
    inject(EmailsService)
      .corpo(this.data.eventoId, this.data.mensagem.id)
      .subscribe((r) => this.html.set(r.html));
  }
}

const STATUS: StatusEmail[] = ['PENDENTE', 'ENVIANDO', 'ENVIADO', 'FALHA', 'CANCELADO'];

/** Aba "E-mails" do evento: e-mails automaticos (com os templates), campanhas e acompanhamento dos envios. */
@Component({
  selector: 'app-aba-emails',
  imports: [
    DatePipe,
    EmailsAutomaticos,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  templateUrl: './aba-emails.html',
  styleUrls: ['../eventos/abas.scss', './aba-emails.scss'],
})
export class AbaEmails {
  readonly evento = input.required<Evento>();
  readonly podeEditar = input(false);

  private readonly service = inject(EmailsService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeFinalidade = NOME_FINALIDADE;
  protected readonly nomeStatus = NOME_STATUS_EMAIL;
  protected readonly statusLista = STATUS;
  protected readonly resumo = signal<Record<StatusEmail, number> | null>(null);
  protected readonly mensagens = signal<EmailMensagem[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly filtro = signal<StatusEmail | null>(null);
  protected readonly carregando = signal(false);

  constructor() {
    effect(() => {
      const id = this.evento().id;
      untracked(() => {
        this.carregar();
      });
    });
  }

  protected carregar(): void {
    const id = this.evento().id;
    this.carregando.set(true);
    this.service.resumo(id).subscribe((r) => this.resumo.set(r));
    this.service.mensagens(id, this.filtro(), this.pagina()).subscribe({
      next: (p) => {
        this.mensagens.set(p.content);
        this.total.set(p.page.totalElements);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected filtrar(status: StatusEmail | null): void {
    this.filtro.set(this.filtro() === status ? null : status);
    this.pagina.set(0);
    this.carregar();
  }

  protected mudarPagina(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.carregar();
  }

  protected ver(m: EmailMensagem): void {
    this.dialog.open(EmailDialog, {
      data: { eventoId: this.evento().id, mensagem: m },
      width: '720px',
    });
  }

  protected reenviar(m: EmailMensagem): void {
    this.service.reenviar(this.evento().id, m.id).subscribe(() => {
      this.notificacao.sucesso('E-mail colocado de novo na fila.');
      this.carregar();
    });
  }

  protected reenviarFalhas(): void {
    confirmar(this.dialog, {
      titulo: 'Reenviar falhas',
      mensagem: 'Colocar de novo na fila todos os e-mails que falharam neste evento?',
      confirmar: 'Reenviar',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.reenviarFalhas(this.evento().id)),
      )
      .subscribe((r) => {
        this.notificacao.sucesso(`${r.reenviados} e-mail(s) colocado(s) de novo na fila.`);
        this.carregar();
      });
  }
}
