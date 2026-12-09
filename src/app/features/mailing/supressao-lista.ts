import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  MotivoSupressao,
  NOME_MOTIVO_SUPRESSAO,
  Supressao,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, DataTable, PageHeader, StatusBadge } from '../../shared/ui';
import { MailingService } from './mailing.service';

@Component({
  selector: 'app-supressao-lista',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    PageHeader,
    DataTable,
    StatusBadge,
  ],
  template: `
    <app-page-header
      titulo="Lista de supressão"
      subtitulo="E-mails que nunca recebem campanhas desta unidade: descadastros, bounces permanentes, reclamações e inclusões manuais."
      voltar="/mailing/contatos"
      rotuloVoltar="Contatos"
    >
    </app-page-header>

    <form class="adicionar" [formGroup]="form" (ngSubmit)="adicionar()">
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="email">
        <mat-label>E-mail a bloquear</mat-label>
        <input matInput type="email" formControlName="email" />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Motivo</mat-label>
        <mat-select formControlName="motivo">
          @for (m of motivos; track m) {
            <mat-option [value]="m">{{ nomeMotivo[m] }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="obs">
        <mat-label>Observação (opcional)</mat-label>
        <input matInput formControlName="observacao" maxlength="300" />
      </mat-form-field>
      <button mat-flat-button type="submit" [disabled]="form.invalid || salvando()">
        <mat-icon>block</mat-icon> Adicionar
      </button>
    </form>

    <app-data-table
      placeholderBusca="Buscar e-mail"
      [carregando]="carregando()"
      [total]="total()"
      [pagina]="pagina()"
      [tamanho]="tamanho()"
      tituloVazio="Nenhum e-mail suprimido"
      descricaoVazio="Quem se descadastrar pelo link do e-mail entra aqui automaticamente."
      (busca)="buscar($event)"
      (paginar)="paginar($event)"
    >
      <table mat-table [dataSource]="dados()">
        <ng-container matColumnDef="email">
          <th mat-header-cell *matHeaderCellDef>E-mail</th>
          <td mat-cell *matCellDef="let s">
            {{ s.email }}
            @if (s.observacao) {
              <div class="secundario">{{ s.observacao }}</div>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="motivo">
          <th mat-header-cell *matHeaderCellDef>Motivo</th>
          <td mat-cell *matCellDef="let s">
            <app-status-badge [status]="tom[s.motivo]" [rotulo]="nomeMotivo[s.motivo]" />
          </td>
        </ng-container>
        <ng-container matColumnDef="data">
          <th mat-header-cell *matHeaderCellDef>Desde</th>
          <td mat-cell *matCellDef="let s">{{ s.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
        </ng-container>
        <ng-container matColumnDef="acoes">
          <th mat-header-cell *matHeaderCellDef class="acoes"></th>
          <td mat-cell *matCellDef="let s" class="acoes">
            @if (podeRemover) {
              <button
                mat-icon-button
                (click)="remover(s)"
                matTooltip="Remover da supressão"
                aria-label="Remover da supressão"
              >
                <mat-icon>delete</mat-icon>
              </button>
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
    .adicionar {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin-bottom: var(--nx-space-4);
      .email {
        flex: 1 1 260px;
      }
      .obs {
        flex: 1 1 220px;
      }
    }
  `,
})
export class SupressaoLista {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly podeRemover = inject(AuthService).temPerfil('SUPER_ADMIN', 'GESTOR');

  protected readonly colunas = ['email', 'motivo', 'data', 'acoes'];
  protected readonly motivos: MotivoSupressao[] = ['MANUAL', 'DESCADASTRO', 'BOUNCE', 'RECLAMACAO'];
  protected readonly nomeMotivo: Record<string, string> = NOME_MOTIVO_SUPRESSAO;
  protected readonly tom: Record<string, string> = {
    DESCADASTRO: 'INATIVO',
    BOUNCE: 'FALHA',
    RECLAMACAO: 'FALHA',
    MANUAL: 'PENDENTE',
  };

  protected readonly dados = signal<Supressao[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly tamanho = signal(20);
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  private termo = '';

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motivo: ['MANUAL' as MotivoSupressao],
    observacao: [''],
  });

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) untracked(() => this.carregar());
    });
  }

  carregar(): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.carregando.set(true);
    this.service.supressao(id, this.termo, this.pagina(), this.tamanho()).subscribe({
      next: (p) => {
        this.dados.set(p.content);
        this.total.set(p.page.totalElements);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  buscar(t: string): void {
    this.termo = t;
    this.pagina.set(0);
    this.carregar();
  }

  paginar(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.tamanho.set(e.pageSize);
    this.carregar();
  }

  adicionar(): void {
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.service
      .suprimir(this.unidadeAtual.id()!, v.email.trim(), v.motivo, v.observacao || null)
      .subscribe({
        next: () => {
          this.notificacao.sucesso('E-mail adicionado à supressão.');
          this.form.reset({ email: '', motivo: 'MANUAL', observacao: '' });
          this.salvando.set(false);
          this.carregar();
        },
        error: () => this.salvando.set(false),
      });
  }

  remover(s: Supressao): void {
    confirmar(this.dialog, {
      titulo: `Remover ${s.email} da supressão?`,
      mensagem:
        s.motivo === 'DESCADASTRO' || s.motivo === 'RECLAMACAO'
          ? 'Esta pessoa pediu para não receber e-mails. Só remova se houver um novo consentimento registrado.'
          : 'O e-mail volta a poder receber campanhas, se o contato estiver ativo.',
      confirmar: 'Remover',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.removerSupressao(s.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Removido da supressão.');
        this.carregar();
      });
  }
}
