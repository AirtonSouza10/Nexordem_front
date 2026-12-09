import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  descreverFiltro,
  EnvioEmail,
  NOME_STATUS_ENVIO,
  progresso,
} from '../../core/models/campanhas.models';
import { EventosService } from '../eventos/eventos.service';
import { CampanhasService } from './campanhas.service';
import { EmptyState } from '../../shared/ui';

/** Campanhas de e-mail do evento, da mais recente para a mais antiga. */
@Component({
  selector: 'app-campanhas-evento',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, EmptyState],
  template: `
    <div class="cabecalho">
      <a mat-icon-button [routerLink]="['/eventos', eventoId]" aria-label="Voltar para o evento"
        ><mat-icon>arrow_back</mat-icon></a
      >
      <div class="titulos">
        <h1>Campanhas de e-mail</h1>
        <span class="secundario">{{ evento()?.titulo }}</span>
      </div>
      <div class="botoes">
        <a mat-flat-button [routerLink]="['/eventos', eventoId, 'campanhas', 'nova']"
          ><mat-icon>add</mat-icon> Nova campanha</a
        >
      </div>
    </div>
    <p class="secundario intro">
      Envie um comunicado para um grupo do evento, com o certificado de cada pessoa em anexo se
      quiser, na hora ou agendado. Os e-mails de campanha têm um link para a pessoa deixar de
      receber comunicados.
    </p>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <ul class="campanhas">
      @for (c of campanhas(); track c.id) {
        <li>
          <a class="campanha" [routerLink]="['/eventos', eventoId, 'campanhas', c.id]">
            <div class="linha-topo">
              <strong>{{ c.assunto }}</strong>
              <span class="chip" [class]="'chip e-' + c.status">{{ nomeStatus[c.status] }}</span>
            </div>
            <span class="secundario">{{ descrever(c) }}</span>
            <div class="chips">
              @if (c.status === 'AGENDADO') {
                <span class="chip apagado"
                  >Para {{ c.agendadoPara | date: 'dd/MM/yyyy HH:mm' }}</span
                >
              } @else {
                <span class="chip apagado"
                  >{{ c.enviados }} de {{ c.totalDestinatarios }} enviados</span
                >
              }
              @if (c.falhas) {
                <span class="chip e-CONCLUIDO_COM_FALHAS">{{ c.falhas }} falha(s)</span>
              }
              @if (c.anexarCertificado) {
                <span class="chip apagado">Com certificado</span>
              }
              <span class="chip apagado"
                >Criada em {{ c.criadoEm | date: 'dd/MM/yyyy HH:mm'
                }}{{ c.criadoPor ? ' por ' + c.criadoPor : '' }}</span
              >
            </div>
            @if (c.status === 'ENVIANDO') {
              <mat-progress-bar
                mode="determinate"
                [value]="progresso(c)"
                aria-label="Progresso do envio"
              />
            }
          </a>
        </li>
      } @empty {
        @if (!carregando()) {
          <li>
            <app-empty-state
              icone="campaign"
              titulo="Nenhuma campanha ainda"
              descricao="Crie a primeira para avisar os inscritos ou enviar os certificados."
            />
          </li>
        }
      }
    </ul>
  `,
  styleUrl: './campanhas.scss',
})
export class CampanhasEvento {
  private readonly service = inject(CampanhasService);
  protected readonly eventoId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly evento = toSignal(inject(EventosService).buscar(this.eventoId));
  protected readonly campanhas = signal<EnvioEmail[]>([]);
  protected readonly carregando = signal(true);
  protected readonly nomeStatus = NOME_STATUS_ENVIO;
  protected readonly progresso = progresso;

  constructor() {
    this.service.listar(this.eventoId).subscribe({
      next: (l) => {
        this.campanhas.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected descrever(c: EnvioEmail): string {
    return descreverFiltro(c.filtro);
  }
}
