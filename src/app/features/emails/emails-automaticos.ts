import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { EmailAutomatico, FinalidadeEmailEvento } from '../../core/models/emails.models';
import { Evento } from '../../core/models/eventos.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EmailsService } from './emails.service';
import { PreviaEventoDialog } from './previa-evento-dialog';

/**
 * Aba "E-mails automáticos" do evento: liga e desliga cada e-mail, mostra de onde vem o template (do evento,
 * da unidade, do sistema ou o modelo antigo), personaliza para o evento, volta ao padrão, prévia e teste.
 */
@Component({
  selector: 'app-emails-automaticos',
  imports: [
    FormsModule,
    NgTemplateOutlet,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatTooltipModule,
  ],
  template: `
    <div class="topo-aba">
      <div>
        <h2>E-mails automáticos</h2>
        <p class="secundario">
          Cada e-mail usa o template personalizado deste evento; sem ele, o padrão da unidade ou do
          sistema.
        </p>
      </div>
    </div>

    @if (itens(); as lista) {
      <ul class="itens">
        @for (i of automaticos(); track i.finalidade) {
          <ng-container *ngTemplateOutlet="linha; context: { $implicit: i }" />
        }
      </ul>
      <h3>Bases para o envio manual</h3>
      <p class="secundario">
        Usadas quando a equipe envia comunicados aos participantes ou convites à equipe do evento.
      </p>
      <ul class="itens">
        @for (i of manuais(); track i.finalidade) {
          <ng-container *ngTemplateOutlet="linha; context: { $implicit: i }" />
        }
      </ul>
    } @else {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }

    <ng-template #linha let-i>
      <li class="item" [class.desligado]="i.automatico && !i.ativo">
        @if (i.automatico) {
          <mat-slide-toggle
            [checked]="i.ativo"
            (change)="ativar(i, $event.checked)"
            [disabled]="!podeEditar() || ocupado() === i.finalidade"
            [attr.aria-label]="'Enviar ' + i.rotulo"
          />
        } @else {
          <mat-icon class="icone-manual" aria-hidden="true">forward_to_inbox</mat-icon>
        }
        <div class="texto">
          <div class="cabeca">
            <strong>{{ i.rotulo }}</strong>
            @if (i.origem) {
              <span class="origem" [class]="'origem o-' + i.origem">{{ i.origemRotulo }}</span>
            } @else {
              <span class="origem o-NENHUM"
                >Sem template{{ i.automatico ? ': não é enviado' : '' }}</span
              >
            }
          </div>
          <span class="secundario">{{ i.descricao }}</span>
          @if (i.assunto) {
            <span class="assunto" [matTooltip]="i.templateNome ?? ''"
              >Assunto: {{ i.assunto }}</span
            >
          }
          @if (i.finalidade === 'LEMBRETE' && i.ativo) {
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="dias">
              <mat-label>Dias antes</mat-label>
              <input
                matInput
                type="number"
                min="1"
                max="30"
                [ngModel]="dias()"
                (change)="salvarDias($any($event.target).valueAsNumber)"
                [disabled]="!podeEditar()"
              />
            </mat-form-field>
          }
        </div>
        <div class="acoes">
          @if (i.origem) {
            <button
              mat-icon-button
              type="button"
              (click)="abrir(i, 'previa')"
              matTooltip="Prévia"
              aria-label="Prévia"
            >
              <mat-icon>visibility</mat-icon>
            </button>
          }
          @if (podeEditar()) {
            @if (i.personalizado) {
              <button mat-stroked-button type="button" (click)="editar(i)">
                <mat-icon>edit</mat-icon> Editar
              </button>
            } @else {
              <button
                mat-stroked-button
                type="button"
                (click)="personalizar(i)"
                [disabled]="ocupado() === i.finalidade"
              >
                <mat-icon>tune</mat-icon> Personalizar para este evento
              </button>
            }
            <button
              mat-icon-button
              type="button"
              [matMenuTriggerFor]="menu"
              aria-label="Mais opções"
            >
              <mat-icon>more_vert</mat-icon>
            </button>
            <mat-menu #menu="matMenu">
              <button
                mat-menu-item
                type="button"
                (click)="abrir(i, 'teste')"
                [disabled]="!i.origem"
              >
                <mat-icon>send</mat-icon> Enviar teste
              </button>
              @if (i.personalizado) {
                <button mat-menu-item type="button" (click)="voltar(i)">
                  <mat-icon>settings_backup_restore</mat-icon> Voltar ao padrão
                </button>
              }
            </mat-menu>
          }
        </div>
      </li>
    </ng-template>
  `,
  styleUrls: ['../eventos/abas.scss'],
  styles: `
    :host {
      padding: 0;
    }
    h2 {
      font: var(--mat-sys-title-medium);
      margin: 0;
    }
    h3 {
      font: var(--mat-sys-title-small);
      margin: 20px 0 2px;
    }
    .itens {
      list-style: none;
      padding: 0;
      margin: 8px 0 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 16px;
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      background: var(--nx-surface);
      &.desligado {
        background: var(--nx-bg);
        strong,
        .assunto {
          color: var(--nx-text-muted);
        }
      }
      mat-slide-toggle {
        margin-top: 2px;
      }
    }
    .icone-manual {
      color: var(--nx-text-muted);
      margin: 2px 6px 0;
    }
    .texto {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .cabeca {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .assunto {
      font: var(--mat-sys-body-small);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .origem {
      padding: 2px 8px;
      border-radius: 8px;
      font: var(--mat-sys-label-small);
      background: var(--nx-navy-50);
      color: var(--nx-navy);
      &.o-EVENTO {
        background: var(--nx-teal-50);
        color: var(--nx-teal-700);
      }
      &.o-LEGADO {
        background: var(--nx-neutral-100, #f1f3f7);
        color: var(--nx-text-muted);
      }
      &.o-NENHUM {
        background: var(--nx-danger-50, #fef3f2);
        color: var(--nx-danger-700, #b42318);
      }
    }
    .dias {
      width: 140px;
      margin-top: 6px;
    }
    .acoes {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    @media (max-width: 719px) {
      .item {
        flex-wrap: wrap;
      }
      .acoes {
        width: 100%;
      }
    }
  `,
})
export class EmailsAutomaticos {
  readonly evento = input.required<Evento>();
  readonly podeEditar = input(false);

  private readonly service = inject(EmailsService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly itens = signal<EmailAutomatico[] | null>(null);
  protected readonly dias = signal(2);
  protected readonly ocupado = signal<FinalidadeEmailEvento | null>(null);
  protected readonly automaticos = computed(() => (this.itens() ?? []).filter((i) => i.automatico));
  protected readonly manuais = computed(() => (this.itens() ?? []).filter((i) => !i.automatico));

  constructor() {
    effect(() => {
      const id = this.evento().id;
      untracked(() => this.carregar(id));
    });
  }

  private carregar(id: number): void {
    this.service.automaticos(id).subscribe((r) => {
      this.itens.set(r.itens);
      this.dias.set(r.lembreteDiasAntes);
    });
  }

  private trocar(novo: EmailAutomatico): void {
    this.itens.update((l) => (l ?? []).map((i) => (i.finalidade === novo.finalidade ? novo : i)));
  }

  protected ativar(i: EmailAutomatico, ativo: boolean): void {
    this.ocupado.set(i.finalidade);
    this.service.ativarAutomatico(this.evento().id, i.finalidade, ativo).subscribe({
      next: (r) => {
        this.trocar(r);
        this.ocupado.set(null);
        this.notificacao.sucesso(`${r.rotulo}: ${r.ativo ? 'ligado' : 'desligado'}.`);
      },
      error: () => {
        this.ocupado.set(null);
        this.trocar({ ...i });
      },
    });
  }

  protected salvarDias(valor: number): void {
    if (!(valor >= 1 && valor <= 30)) {
      this.notificacao.aviso('O lembrete deve sair entre 1 e 30 dias antes.');
      return;
    }
    this.service.diasLembrete(this.evento().id, valor).subscribe(() => {
      this.dias.set(valor);
      this.notificacao.sucesso(`Lembrete ${valor} dia(s) antes do início.`);
    });
  }

  protected abrir(i: EmailAutomatico, modo: 'previa' | 'teste'): void {
    this.dialog.open(PreviaEventoDialog, {
      data: { eventoId: this.evento().id, finalidade: i.finalidade, rotulo: i.rotulo, modo },
      width: modo === 'teste' ? '620px' : '960px',
      maxWidth: '96vw',
    });
  }

  /** Copia o template em uso para este evento e abre o editor. */
  protected personalizar(i: EmailAutomatico): void {
    this.ocupado.set(i.finalidade);
    this.service.personalizar(this.evento().id, i.finalidade).subscribe({
      next: () => {
        this.ocupado.set(null);
        this.editar(i);
      },
      error: () => this.ocupado.set(null),
    });
  }

  protected editar(i: EmailAutomatico): void {
    this.router.navigate([
      '/eventos',
      this.evento().id,
      'emails-automaticos',
      i.finalidade,
      'editor',
    ]);
  }

  protected voltar(i: EmailAutomatico): void {
    confirmar(this.dialog, {
      titulo: 'Voltar ao padrão?',
      mensagem: `O e-mail “${i.rotulo}” deste evento volta a usar o template padrão. A versão personalizada fica arquivada.`,
      confirmar: 'Voltar ao padrão',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.voltarAoPadrao(this.evento().id, i.finalidade)),
      )
      .subscribe((r) => {
        this.trocar(r);
        this.notificacao.sucesso(`${r.rotulo}: voltou ao ${r.origemRotulo.toLowerCase()}.`);
      });
  }
}
