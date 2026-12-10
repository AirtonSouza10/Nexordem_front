import { DatePipe, DecimalPipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { filter, merge, switchMap } from 'rxjs';
import {
  Campanha,
  CampanhaEnvio,
  ConfiguracaoMailing,
  InteracaoEnvio,
  ROTULO_INTERACAO,
  ROTULO_STATUS_CAMPANHA,
  ROTULO_STATUS_ENVIO,
  StatusEnvioCampanha,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import {
  confirmar,
  DataTable,
  FiltroChips,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../shared/ui';
import { CampanhaRelatorio } from './campanha-relatorio';
import { MailingService } from './mailing.service';
import { PreviaEmailDialog } from './previa-email-dialog';

const INTERVALO_MS = 3000;

/** Andamento de uma campanha disparada: progresso ao vivo, pausar/retomar/cancelar e destinatarios. */
@Component({
  selector: 'app-campanha-acompanhamento',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    MatTooltipModule,
    PageHeader,
    CampanhaRelatorio,
    DataTable,
    FiltroChips,
    StatCard,
    StatusBadge,
  ],
  template: `
    @let c = campanha();
    <app-page-header
      [titulo]="c.nome"
      [subtitulo]="c.assunto"
      voltar="/mailing/campanhas"
      rotuloVoltar="Campanhas"
    >
      <app-status-badge acoes [status]="c.status" [rotulo]="rotuloStatus[c.status]" />
      @if (c.status === 'ENVIANDO') {
        <button acoes mat-stroked-button type="button" (click)="acao('pausar')">
          <mat-icon>pause</mat-icon> Pausar
        </button>
      }
      @if (c.status === 'PAUSADA') {
        <button acoes mat-flat-button type="button" (click)="acao('retomar')">
          <mat-icon>play_arrow</mat-icon> Retomar
        </button>
      }
      @if (c.status === 'ENVIANDO' || c.status === 'PAUSADA') {
        <button acoes mat-button type="button" class="perigo" (click)="cancelar()">
          Cancelar envio
        </button>
      }
      <button acoes mat-stroked-button type="button" (click)="previa()" [disabled]="!c.html">
        <mat-icon>visibility</mat-icon> Ver e-mail
      </button>
      @if (podeReenviar()) {
        <button
          acoes
          mat-stroked-button
          type="button"
          (click)="reenviarNaoAbriram()"
          matTooltip="Novo rascunho com o mesmo e-mail, só para quem recebeu e não abriu"
        >
          <mat-icon>forward_to_inbox</mat-icon> Reenviar a quem não abriu
        </button>
      }
      <button acoes mat-stroked-button type="button" (click)="duplicar()">
        <mat-icon>content_copy</mat-icon> Duplicar
      </button>
    </app-page-header>

    <section class="progresso" aria-live="polite">
      <div class="linha">
        <strong>{{ percentual() }}%</strong>
        <span>
          @switch (c.status) {
            @case ('ENVIANDO') {
              Enviando em lotes ·
              {{ c.pendentes | number }} na fila
              @if (config(); as cfg) {
                · até {{ cfg.limitePorMinuto | number }} por minuto
              }
            }
            @case ('PAUSADA') {
              Pausada {{ c.pausadaEm ? 'às ' + (c.pausadaEm | date: 'HH:mm') : '' }} ·
              {{ c.pendentes | number }} esperando
            }
            @case ('CANCELADA') {
              Cancelada
              {{ c.concluidaEm ? 'em ' + (c.concluidaEm | date: 'dd/MM/yyyy HH:mm') : '' }}
            }
            @default {
              Concluída em {{ c.concluidaEm | date: 'dd/MM/yyyy HH:mm' }}
            }
          }
        </span>
        <span class="inicio">Início {{ c.iniciadaEm | date: 'dd/MM/yyyy HH:mm' }}</span>
      </div>
      <mat-progress-bar
        [mode]="c.status === 'ENVIANDO' && percentual() === 0 ? 'indeterminate' : 'determinate'"
        [value]="percentual()"
        [attr.aria-label]="'Progresso do envio: ' + percentual() + '%'"
      />
    </section>

    <div class="numeros">
      <app-stat-card
        rotulo="Destinatários"
        [valor]="c.totalDestinatarios"
        icone="group"
        tom="navy"
      />
      <app-stat-card
        rotulo="Enviados"
        [valor]="c.totalEnviados"
        icone="mark_email_read"
        tom="sucesso"
      />
      @if (c.rastrearAberturas || c.rastrearCliques) {
        <app-stat-card
          rotulo="Abriram"
          [valor]="taxa(c.totalAberturas) + '%'"
          icone="drafts"
          tom="teal"
          [legenda]="(c.totalAberturas | number) + ' pessoas'"
        />
      }
      @if (c.rastrearCliques) {
        <app-stat-card
          rotulo="Clicaram"
          [valor]="taxa(c.totalCliques) + '%'"
          icone="ads_click"
          tom="teal"
          [legenda]="(c.totalCliques | number) + ' pessoas'"
        />
      }
      @if (c.pendentes) {
        <app-stat-card rotulo="Na fila" [valor]="c.pendentes" icone="schedule" tom="info" />
      }
      <app-stat-card rotulo="Falhas" [valor]="c.totalFalhas" icone="error" tom="erro" />
      <app-stat-card
        rotulo="Fora da lista"
        [valor]="c.totalIgnorados"
        icone="person_off"
        tom="alerta"
        legenda="Descadastrados, supressão ou repetidos"
      />
      <app-stat-card
        rotulo="Saíram da lista"
        [valor]="c.totalDescadastros"
        icone="unsubscribe"
        tom="navy"
        legenda="Pelo link deste e-mail"
      />
    </div>

    <app-campanha-relatorio [campanha]="c" />

    <div class="titulo-secao">
      <h2>Destinatários</h2>
      <button mat-stroked-button type="button" (click)="exportar()">
        <mat-icon>download</mat-icon> Exportar planilha
      </button>
    </div>
    <app-data-table
      placeholderBusca="Buscar por nome ou e-mail"
      [carregando]="carregando()"
      [total]="total()"
      [pagina]="pagina()"
      [tamanho]="tamanho()"
      tituloVazio="Ninguém nesta situação"
      descricaoVazio="Troque o filtro para ver os outros destinatários."
      (busca)="buscar($event)"
      (paginar)="paginar($event)"
    >
      <ng-container filtros>
        <app-filtro-chips [formControl]="status" rotulo="Situação" [opcoes]="opcoesStatus" />
        @if (c.rastrearAberturas || c.rastrearCliques) {
          <app-filtro-chips
            [formControl]="interacao"
            rotulo="Interação"
            rotuloTodos="Todas"
            [opcoes]="opcoesInteracao"
          />
        }
      </ng-container>
      <table mat-table [dataSource]="envios()">
        <ng-container matColumnDef="destinatario">
          <th mat-header-cell *matHeaderCellDef>Destinatário</th>
          <td mat-cell *matCellDef="let e">
            {{ e.nome || e.email }}
            @if (e.nome) {
              <div class="secundario">{{ e.email }}</div>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Situação</th>
          <td mat-cell *matCellDef="let e">
            <app-status-badge [status]="e.status" [rotulo]="rotuloEnvio[e.status]" />
          </td>
        </ng-container>
        <ng-container matColumnDef="detalhe">
          <th mat-header-cell *matHeaderCellDef>Detalhe</th>
          <td mat-cell *matCellDef="let e">
            @if (e.enviadoEm) {
              Enviado {{ e.enviadoEm | date: 'dd/MM HH:mm:ss' }}
            } @else if (e.erro) {
              <span [matTooltip]="e.erro">{{ e.erro }}</span>
            }
            @if (e.tentativas > 1) {
              <span class="secundario"> · {{ e.tentativas }} tentativas</span>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="interacao">
          <th mat-header-cell *matHeaderCellDef>Interação</th>
          <td mat-cell *matCellDef="let e">
            @if (e.clicadoEm) {
              <span class="interacao"
                ><mat-icon>ads_click</mat-icon> Clicou {{ e.totalCliques }}×</span
              >
            }
            @if (e.abertoEm) {
              <span
                class="interacao"
                [matTooltip]="'Primeira abertura ' + (e.abertoEm | date: 'dd/MM HH:mm')"
              >
                <mat-icon>drafts</mat-icon> Abriu {{ e.totalAberturas }}×
              </span>
            }
            @if (e.descadastradoEm) {
              <span class="interacao"><mat-icon>unsubscribe</mat-icon> Saiu da lista</span>
            }
            @if (e.bounceEm) {
              <span class="interacao"><mat-icon>report</mat-icon> Bounce</span>
            }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="colunas"></tr>
        <tr mat-row *matRowDef="let row; columns: colunas"></tr>
      </table>
    </app-data-table>
  `,
  styleUrl: '../../shared/lista.scss',
  styles: `
    .progresso {
      margin-bottom: var(--nx-space-4);
      padding: var(--nx-space-4);
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      background: var(--nx-surface);
      .linha {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 12px;
        margin-bottom: 10px;
      }
      strong {
        font-family: var(--nx-font-display);
        font-size: 28px;
        color: var(--nx-navy);
      }
      .inicio {
        margin-left: auto;
        color: var(--nx-slate);
        font-size: 13px;
      }
    }
    .numeros {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
      margin-bottom: var(--nx-space-6);
    }
    .titulo-secao {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--nx-space-3);
      h2 {
        margin: 0;
        font-size: 17px;
        color: var(--nx-navy);
      }
    }
    .interacao {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-right: 10px;
      font-size: var(--nx-text-sm);
      mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        color: var(--nx-teal-700);
      }
    }
    .perigo {
      color: var(--nx-error-text);
    }
  `,
})
export class CampanhaAcompanhamento {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);

  readonly campanha = input.required<Campanha>();
  readonly atualizada = output<Campanha>();

  protected readonly rotuloStatus = ROTULO_STATUS_CAMPANHA;
  protected readonly rotuloEnvio: Record<string, string> = ROTULO_STATUS_ENVIO;
  protected readonly colunas = ['destinatario', 'status', 'interacao', 'detalhe'];
  protected readonly opcoesInteracao = (Object.keys(ROTULO_INTERACAO) as InteracaoEnvio[]).map(
    (i) => ({ valor: i, rotulo: ROTULO_INTERACAO[i] }),
  );
  protected readonly interacao = new FormControl<InteracaoEnvio | null>(null);
  protected readonly opcoesStatus = (Object.keys(ROTULO_STATUS_ENVIO) as StatusEnvioCampanha[]).map(
    (s) => ({ valor: s, rotulo: ROTULO_STATUS_ENVIO[s] }),
  );
  protected readonly status = new FormControl<StatusEnvioCampanha | null>(null);
  protected readonly config = signal<ConfiguracaoMailing | null>(null);

  protected readonly envios = signal<CampanhaEnvio[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly tamanho = signal(20);
  protected readonly carregando = signal(false);
  private termo = '';
  private relogio?: ReturnType<typeof setInterval>;

  protected readonly percentual = computed(() => {
    const c = this.campanha();
    if (!c.totalDestinatarios) return 100;
    return Math.min(
      100,
      Math.round((100 * (c.totalDestinatarios - c.pendentes)) / Math.max(1, c.totalDestinatarios)),
    );
  });

  constructor() {
    let carregouId: number | null = null;
    effect(() => {
      const c = this.campanha();
      untracked(() => {
        if (carregouId !== c.id) {
          carregouId = c.id;
          this.carregarEnvios();
          this.service.configuracao(c.unidadeId).subscribe((cfg) => this.config.set(cfg));
        }
        this.ajustarRelogio(c);
      });
    });
    merge(this.status.valueChanges, this.interacao.valueChanges).subscribe(() => {
      this.pagina.set(0);
      this.carregarEnvios();
    });
    inject(DestroyRef).onDestroy(() => clearInterval(this.relogio));
  }

  /** Atualiza a cada 3 s enquanto ainda ha envio em andamento. */
  private ajustarRelogio(c: Campanha): void {
    const ativo = c.status === 'ENVIANDO' || (c.pendentes > 0 && c.status !== 'PAUSADA');
    if (ativo && !this.relogio) {
      this.relogio = setInterval(() => this.atualizar(), INTERVALO_MS);
    } else if (!ativo && this.relogio) {
      clearInterval(this.relogio);
      this.relogio = undefined;
    }
  }

  private atualizar(): void {
    if (document.hidden) return;
    this.service.campanha(this.campanha().id).subscribe((c) => {
      this.atualizada.emit(c);
      this.carregarEnvios(true);
    });
  }

  protected carregarEnvios(silencioso = false): void {
    if (!silencioso) this.carregando.set(true);
    this.service
      .destinatariosCampanha(this.campanha().id, {
        status: this.status.value,
        interacao: this.interacao.value,
        termo: this.termo,
        page: this.pagina(),
        size: this.tamanho(),
      })
      .subscribe({
        next: (p) => {
          this.envios.set(p.content);
          this.total.set(p.page.totalElements);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }

  protected buscar(t: string): void {
    this.termo = t;
    this.pagina.set(0);
    this.carregarEnvios();
  }

  protected paginar(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.tamanho.set(e.pageSize);
    this.carregarEnvios();
  }

  protected acao(a: 'pausar' | 'retomar'): void {
    this.service.acaoCampanha(this.campanha().id, a).subscribe((c) => {
      this.notificacao.sucesso(a === 'pausar' ? 'Envio pausado.' : 'Envio retomado.');
      this.atualizada.emit(c);
      this.carregarEnvios(true);
    });
  }

  protected cancelar(): void {
    const c = this.campanha();
    confirmar(this.dialog, {
      titulo: 'Cancelar envio',
      mensagem: `Quem ainda não recebeu “${c.nome}” não vai mais receber (${c.pendentes.toLocaleString('pt-BR')} na fila). Os já enviados não voltam.`,
      confirmar: 'Cancelar envio',
      cancelar: 'Voltar',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.acaoCampanha(c.id, 'cancelar')),
      )
      .subscribe((n) => {
        this.notificacao.sucesso('Envio cancelado.');
        this.atualizada.emit(n);
        this.carregarEnvios(true);
      });
  }

  /** Concluida, com aberturas rastreadas e alguem que ainda nao abriu. */
  protected podeReenviar(): boolean {
    const c = this.campanha();
    return (
      (c.status === 'CONCLUIDA' || c.status === 'CONCLUIDA_COM_FALHAS') &&
      c.rastrearAberturas &&
      c.totalEnviados > c.totalAberturas
    );
  }

  protected reenviarNaoAbriram(): void {
    const c = this.campanha();
    confirmar(this.dialog, {
      titulo: 'Reenviar a quem não abriu?',
      mensagem:
        'Vamos criar um rascunho com o mesmo conteúdo, só para quem recebeu e não abriu nem clicou. Troque o assunto antes de enviar e não reenvie mais de uma vez: insistir demais aumenta as marcações de spam.',
      confirmar: 'Criar rascunho',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.acaoCampanha(c.id, 'reenviar-nao-abriram')),
      )
      .subscribe((n) => {
        this.notificacao.sucesso(`Rascunho criado para ${n.contatos.length} contatos.`);
        this.router.navigate(['/mailing/campanhas', n.id]);
      });
  }

  protected duplicar(): void {
    this.service.acaoCampanha(this.campanha().id, 'duplicar').subscribe((n) => {
      this.notificacao.sucesso('Campanha duplicada como rascunho.');
      this.router.navigate(['/mailing/campanhas', n.id]);
    });
  }

  protected previa(): void {
    const c = this.campanha();
    if (!c.html) return;
    this.dialog.open(PreviaEmailDialog, {
      data: {
        unidadeId: c.unidadeId,
        assunto: c.assunto ?? '',
        preHeader: c.preHeader,
        html: c.html,
      },
      width: '960px',
      maxWidth: '96vw',
    });
  }

  /** Percentual sobre os enviados, com uma casa. */
  protected taxa(n: number): string {
    const enviados = this.campanha().totalEnviados;
    if (!enviados) return '0';
    return (Math.round((1000 * n) / enviados) / 10).toLocaleString('pt-BR');
  }

  protected exportar(): void {
    this.service.exportarDestinatarios(this.campanha().id, {
      status: this.status.value,
      interacao: this.interacao.value,
      termo: this.termo,
    });
  }
}
