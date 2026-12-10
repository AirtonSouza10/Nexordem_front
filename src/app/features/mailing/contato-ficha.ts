import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  Contato,
  HistoricoContato,
  ROTULO_STATUS_ENVIO,
  NOME_BASE_LEGAL,
  NOME_ORIGEM,
  NOME_STATUS_CONTATO,
  StatusContato,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { confirmar, StatusBadge } from '../../shared/ui';
import { ChipCategoria } from './chip-categoria';
import { ContatoFormDialog } from './contato-form-dialog';
import { ExcluirTitularDialog } from './excluir-titular-dialog';
import { MailingService } from './mailing.service';

@Component({
  selector: 'app-contato-ficha',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    StatusBadge,
    ChipCategoria,
  ],
  template: `
    <a class="voltar" routerLink="/mailing/contatos"
      ><mat-icon aria-hidden="true">arrow_back</mat-icon>Contatos</a
    >
    @if (contato(); as c) {
      <header class="cabecalho-detalhe">
        <div class="cabecalho">
          <div class="titulos">
            <h1>{{ c.nome }}</h1>
            <div class="meta">
              <span class="secundario">{{ c.email }}</span>
              <app-chip-categoria [nome]="c.categoriaNome" [cor]="c.categoriaCor" />
              <app-status-badge [status]="c.status" [rotulo]="nomeStatus[c.status]" />
              @if (c.suprimido) {
                <app-status-badge status="CANCELADO" rotulo="Na lista de supressão" />
              }
            </div>
          </div>
          <div class="botoes">
            @if (admin) {
              <a
                mat-button
                routerLink="/auditoria"
                [queryParams]="{ entidade: 'Contato', entidadeId: c.id }"
              >
                <mat-icon>history</mat-icon> Histórico
              </a>
            }
            <button mat-stroked-button [matMenuTriggerFor]="menuStatus">
              <mat-icon>toggle_on</mat-icon> Status
            </button>
            <mat-menu #menuStatus="matMenu">
              @if (c.status !== 'ATIVO') {
                <button mat-menu-item (click)="reativar(c)">
                  <mat-icon>settings_backup_restore</mat-icon> Reativar
                </button>
              }
              @if (c.status !== 'DESCADASTRADO') {
                <button mat-menu-item (click)="mudar(c, 'DESCADASTRADO')">
                  <mat-icon>unsubscribe</mat-icon> Descadastrar
                </button>
              }
              @if (c.status !== 'BOUNCE') {
                <button mat-menu-item (click)="mudar(c, 'BOUNCE')">
                  <mat-icon>report</mat-icon> Marcar como bounce
                </button>
              }
              @if (c.status !== 'INVALIDO') {
                <button mat-menu-item (click)="mudar(c, 'INVALIDO')">
                  <mat-icon>error_outline</mat-icon> Marcar como inválido
                </button>
              }
            </mat-menu>
            @if (podeVerPessoas) {
              <button mat-stroked-button [matMenuTriggerFor]="menuLgpd">
                <mat-icon>shield_person</mat-icon> LGPD
              </button>
              <mat-menu #menuLgpd="matMenu">
                <button mat-menu-item (click)="exportarTitular(c)">
                  <mat-icon>download</mat-icon> Exportar dados do titular
                </button>
                <button mat-menu-item (click)="excluirTitular(c)">
                  <mat-icon>delete_forever</mat-icon> Excluir a pedido do titular
                </button>
              </mat-menu>
            }
            <button mat-stroked-button class="perigo" (click)="excluir(c)">
              <mat-icon>delete</mat-icon> Excluir
            </button>
            <button mat-flat-button (click)="editar(c)"><mat-icon>edit</mat-icon> Editar</button>
          </div>
        </div>
      </header>

      <div class="grade">
        <section class="cartao">
          <h2>Dados</h2>
          <dl>
            <dt>Telefone</dt>
            <dd>{{ c.telefone || '—' }}</dd>
            <dt>Organização</dt>
            <dd>{{ c.organizacao || '—' }}</dd>
            <dt>Cargo</dt>
            <dd>{{ c.cargo || '—' }}</dd>
            <dt>Cidade/UF</dt>
            <dd>{{ c.cidade || '—' }}{{ c.uf ? ' / ' + c.uf : '' }}</dd>
            @for (e of extras(c); track e[0]) {
              <dt>
                <code>{{ e[0] }}</code>
              </dt>
              <dd>{{ e[1] || '—' }}</dd>
            }
          </dl>
        </section>
        <section class="cartao">
          <h2>Origem e LGPD</h2>
          <dl>
            <dt>Origem</dt>
            <dd>
              {{ nomeOrigem[c.origem] }}
              @if (c.pessoaId && podeVerPessoas) {
                · <a [routerLink]="['/pessoas', c.pessoaId]">ver pessoa</a>
              }
            </dd>
            <dt>Base legal</dt>
            <dd>{{ nomeBase[c.baseLegalLgpd] }}</dd>
            <dt>Consentimento em</dt>
            <dd>{{ c.consentimentoEm ? (c.consentimentoEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</dd>
            @if (c.descadastradoEm) {
              <dt>Descadastrado em</dt>
              <dd>
                {{ c.descadastradoEm | date: 'dd/MM/yyyy HH:mm' }}
                @if (c.motivoDescadastro) {
                  <div class="secundario">Motivo: {{ c.motivoDescadastro }}</div>
                }
              </dd>
            }
            <dt>Cadastrado em</dt>
            <dd>{{ c.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
          </dl>
        </section>
        <section class="cartao historico">
          <h2>Campanhas recebidas</h2>
          @if (historico().length) {
            <ul>
              @for (h of historico(); track h.campanhaId) {
                <li>
                  <a [routerLink]="['/mailing/campanhas', h.campanhaId]">{{ h.campanha }}</a>
                  <span class="secundario">
                    @if (h.enviadoEm) {
                      Enviado {{ h.enviadoEm | date: 'dd/MM/yyyy HH:mm' }}
                    } @else {
                      {{ rotuloEnvio[h.status] }}
                    }
                  </span>
                  <span class="sinais">
                    @if (h.abertoEm) {
                      <span><mat-icon>drafts</mat-icon> Abriu {{ h.totalAberturas }}×</span>
                    }
                    @if (h.clicadoEm) {
                      <span><mat-icon>ads_click</mat-icon> Clicou {{ h.totalCliques }}×</span>
                    }
                    @if (h.descadastradoEm) {
                      <span><mat-icon>unsubscribe</mat-icon> Saiu da lista por este e-mail</span>
                    }
                    @if (h.bounceEm) {
                      <span><mat-icon>report</mat-icon> Bounce</span>
                    }
                  </span>
                </li>
              }
            </ul>
          } @else {
            <p class="secundario">Este contato ainda não recebeu campanhas.</p>
          }
        </section>
      </div>
    }
  `,
  styleUrl: '../../shared/detalhe.scss',
  styles: `
    .botoes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .historico {
      grid-column: 1 / -1;
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 12px;
        padding: 8px 0;
        border-bottom: 1px solid var(--nx-border);
      }
      .sinais {
        display: flex;
        gap: 12px;
        margin-left: auto;
        font-size: var(--nx-text-sm);
      }
      mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        vertical-align: -3px;
        color: var(--nx-teal-700);
      }
    }
    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
      gap: var(--nx-space-4);
    }
    .cartao {
      background: var(--nx-surface);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-lg);
      padding: var(--nx-space-5) var(--nx-space-6);
    }
    h2 {
      font-size: var(--nx-text-lg);
      margin: 0 0 var(--nx-space-3);
    }
    dl {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 8px 16px;
      margin: 0;
    }
    dt {
      color: var(--nx-text-muted);
      font-size: var(--nx-text-sm);
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    button.perigo {
      color: var(--nx-error-text);
    }
  `,
})
export class ContatoFicha {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly admin = this.auth.temPerfil('SUPER_ADMIN');
  protected readonly podeVerPessoas = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR');
  protected readonly nomeStatus = NOME_STATUS_CONTATO;
  protected readonly nomeOrigem = NOME_ORIGEM;
  protected readonly nomeBase = NOME_BASE_LEGAL;
  protected readonly contato = signal<Contato | null>(null);
  protected readonly historico = signal<HistoricoContato[]>([]);
  protected readonly rotuloEnvio: Record<string, string> = ROTULO_STATUS_ENVIO;

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.service.contato(this.id).subscribe((c) => this.contato.set(c));
    this.service.historicoContato(this.id).subscribe((h) => this.historico.set(h));
  }

  extras(c: Contato): [string, string][] {
    return Object.entries(c.camposExtras ?? {});
  }

  editar(c: Contato): void {
    this.service
      .categorias(c.unidadeId)
      .pipe(
        switchMap((categorias) =>
          this.dialog
            .open(ContatoFormDialog, { data: { unidadeId: c.unidadeId, categorias, contato: c } })
            .afterClosed(),
        ),
        filter(Boolean),
      )
      .subscribe((novo) => this.contato.set(novo as Contato));
  }

  mudar(c: Contato, status: StatusContato): void {
    const textos: Record<string, string> = {
      DESCADASTRADO:
        'O contato deixa de receber campanhas e o e-mail entra na lista de supressão da unidade. Para voltar, será preciso registrar um novo consentimento.',
      BOUNCE: 'O e-mail entra na lista de supressão (bounce) e deixa de receber campanhas.',
      INVALIDO: 'O contato deixa de receber campanhas até ser reativado.',
    };
    confirmar(this.dialog, {
      titulo: `${status === 'DESCADASTRADO' ? 'Descadastrar' : 'Alterar status de'} ${c.nome}?`,
      mensagem: textos[status],
      confirmar: 'Confirmar',
      perigo: status !== 'INVALIDO',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatus(c.id, status)),
      )
      .subscribe((n) => {
        this.contato.set(n);
        this.notificacao.sucesso('Status atualizado.');
      });
  }

  reativar(c: Contato): void {
    const precisaConsentimento = c.status === 'DESCADASTRADO';
    confirmar(this.dialog, {
      titulo: `Reativar ${c.nome}?`,
      mensagem: precisaConsentimento
        ? 'Este contato pediu para não receber e-mails. Só reative se ele deu um NOVO consentimento, que será registrado com a data de hoje (base legal: consentimento).'
        : 'O contato volta a receber campanhas.',
      confirmar: precisaConsentimento ? 'Registrar consentimento e reativar' : 'Reativar',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatus(c.id, 'ATIVO', null, precisaConsentimento)),
      )
      .subscribe((n) => {
        this.contato.set(n);
        this.notificacao.sucesso('Contato reativado.');
      });
  }

  excluir(c: Contato): void {
    confirmar(this.dialog, {
      titulo: `Excluir ${c.nome}?`,
      mensagem: 'O contato sai da base do mailing. Esta ação não pode ser desfeita.',
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirContato(c.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Contato excluído.');
        this.router.navigate(['/mailing/contatos']);
      });
  }

  /** LGPD: baixa em JSON tudo o que o sistema guarda sobre o contato (fica na auditoria). */
  exportarTitular(c: Contato): void {
    this.service.exportarTitular(c.id);
  }

  /** LGPD: apaga o contato e anonimiza o historico de envios. */
  excluirTitular(c: Contato): void {
    this.dialog
      .open(ExcluirTitularDialog, { data: { nome: c.nome, email: c.email }, width: '520px' })
      .afterClosed()
      .pipe(
        filter((r): r is { manterBloqueio: boolean } => !!r),
        switchMap((r) => this.service.excluirTitular(c.id, r.manterBloqueio)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Dados do titular excluídos.');
        this.router.navigate(['/mailing/contatos']);
      });
  }
}
