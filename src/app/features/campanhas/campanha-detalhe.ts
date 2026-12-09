import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import {
  descreverFiltro,
  EnvioEmail,
  NOME_STATUS_ENVIO,
  progresso,
} from '../../core/models/campanhas.models';
import { EmailMensagem, NOME_STATUS_EMAIL, StatusEmail } from '../../core/models/emails.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EmailDialog } from '../emails/aba-emails';
import { EventosService } from '../eventos/eventos.service';
import { CampanhasService } from './campanhas.service';

const FILTROS: { status: StatusEmail; rotulo: string }[] = [
  { status: 'PENDENTE', rotulo: 'Na fila' },
  { status: 'ENVIADO', rotulo: 'Enviados' },
  { status: 'FALHA', rotulo: 'Falharam' },
  { status: 'CANCELADO', rotulo: 'Cancelados' },
];

/** Acompanhamento de uma campanha: progresso, quem ficou de fora, cada e-mail e o reenvio das falhas. */
@Component({
  selector: 'app-campanha-detalhe',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  templateUrl: './campanha-detalhe.html',
  styleUrls: ['./campanhas.scss', '../emails/aba-emails.scss', './nova-campanha.scss'],
})
export class CampanhaDetalhe {
  private readonly service = inject(CampanhasService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly rota = inject(ActivatedRoute).snapshot.paramMap;
  protected readonly eventoId = Number(this.rota.get('id'));
  protected readonly id = Number(this.rota.get('envioId'));
  protected readonly evento = toSignal(inject(EventosService).buscar(this.eventoId));

  protected readonly campanha = signal<EnvioEmail | null>(null);
  protected readonly mensagens = signal<EmailMensagem[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly filtro = signal<StatusEmail | null>(null);
  protected readonly carregando = signal(false);
  protected readonly nomeStatus = NOME_STATUS_ENVIO;
  protected readonly nomeStatusEmail = NOME_STATUS_EMAIL;
  protected readonly filtros = FILTROS;
  protected readonly progresso = progresso;
  protected readonly descrever = descreverFiltro;

  constructor() {
    this.carregar();
    // enquanto envia, atualiza sozinho
    const timer = setInterval(() => {
      const s = this.campanha()?.status;
      if (s === 'ENVIANDO' || s === 'AGENDADO') this.carregar();
    }, 5000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.service.detalhe(this.eventoId, this.id).subscribe((c) => this.campanha.set(c));
    this.service.mensagens(this.eventoId, this.id, this.filtro(), this.pagina()).subscribe({
      next: (p) => {
        this.mensagens.set(p.content);
        this.total.set(p.page.totalElements);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected contagem(c: EnvioEmail, s: StatusEmail): number {
    return s === 'PENDENTE'
      ? c.pendentes
      : s === 'ENVIADO'
        ? c.enviados
        : s === 'FALHA'
          ? c.falhas
          : c.cancelados;
  }

  protected filtrar(s: StatusEmail): void {
    this.filtro.set(this.filtro() === s ? null : s);
    this.pagina.set(0);
    this.carregar();
  }

  protected mudarPagina(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.carregar();
  }

  protected ver(m: EmailMensagem): void {
    this.dialog.open(EmailDialog, {
      data: { eventoId: this.eventoId, mensagem: m },
      width: '720px',
    });
  }

  protected cancelar(): void {
    const c = this.campanha();
    if (!c) return;
    confirmar(this.dialog, {
      titulo: 'Cancelar campanha',
      mensagem:
        c.status === 'AGENDADO'
          ? 'A campanha não será enviada. Cancelar?'
          : 'Os e-mails que ainda não saíram não serão enviados. Cancelar?',
      confirmar: 'Cancelar campanha',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.cancelar(this.eventoId, this.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Campanha cancelada.');
        this.carregar();
      });
  }

  protected reenviarFalhas(): void {
    this.service.reenviarFalhas(this.eventoId, this.id).subscribe(() => {
      this.notificacao.sucesso('Os e-mails que falharam voltaram para a fila.');
      this.carregar();
    });
  }
}
