import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import {
  FormaPagamento,
  InscricaoEvento,
  NOME_FORMA_PAGAMENTO,
} from '../../core/models/inscricoes-evento.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { InscricoesEventoService } from './inscricoes-evento.service';

/** A equipe registra um pagamento recebido (entra confirmado). */
@Component({
  selector: 'app-pagamento-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>Registrar pagamento</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-pagamento" (ngSubmit)="salvar()" class="form">
        <p class="secundario">{{ i.nome }} · {{ i.codigo }}</p>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Valor recebido</mat-label>
            <span matTextPrefix>R$&nbsp;</span>
            <input matInput type="number" min="0" step="0.01" formControlName="valor" />
            @if (form.controls.valor.invalid) {
              <mat-error>Informe o valor</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Forma</mat-label>
            <mat-select formControlName="forma">
              @for (f of formas; track f) {
                <mat-option [value]="f">{{ nomeForma[f] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Observação (opcional)</mat-label>
          <input matInput formControlName="observacao" maxlength="500" />
        </mat-form-field>
        <div class="arquivo">
          <button mat-stroked-button type="button" (click)="entrada.click()">
            <mat-icon>attach_file</mat-icon>
            {{ arquivo() ? 'Trocar comprovante' : 'Anexar comprovante (opcional)' }}
          </button>
          @if (arquivo(); as a) {
            <span class="secundario">{{ a.name }}</span>
          }
          <input
            #entrada
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp,application/pdf"
            (change)="escolher($event)"
          />
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-pagamento" [disabled]="salvando()">
        Registrar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(520px, 82vw);
      padding-top: 8px;
    }
    .linha {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .linha > * {
      flex: 1 1 180px;
    }
    .arquivo {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      overflow-wrap: anywhere;
    }
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--nx-text-muted);
      margin: 0 0 8px;
    }
  `,
})
export class PagamentoDialog {
  protected readonly i = inject<InscricaoEvento>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<PagamentoDialog>);
  private readonly service = inject(InscricoesEventoService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly salvando = signal(false);
  protected readonly arquivo = signal<File | null>(null);
  protected readonly nomeForma = NOME_FORMA_PAGAMENTO;
  protected readonly formas = (Object.keys(NOME_FORMA_PAGAMENTO) as FormaPagamento[]).filter(
    (f) => f !== 'ISENTO',
  );

  protected readonly form = inject(FormBuilder).nonNullable.group({
    valor: [this.saldo(), [Validators.required, Validators.min(0)]],
    forma: ['PIX' as FormaPagamento],
    observacao: [''],
  });

  /** Sugere o que falta pagar. */
  private saldo(): number {
    const pago = this.i.pagamentos
      .filter((p) => p.status === 'CONFIRMADO')
      .reduce((s, p) => s + p.valor, 0);
    return Math.max(0, Math.round((this.i.valorFinal - pago) * 100) / 100);
  }

  escolher(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    this.arquivo.set(input.files?.[0] ?? null);
    input.value = '';
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.service
      .registrarPagamento(
        this.i.eventoId,
        this.i.id,
        { valor: v.valor, forma: v.forma, observacao: v.observacao.trim() || null },
        this.arquivo(),
      )
      .subscribe({
        next: (r) => {
          this.notificacao.sucesso('Pagamento registrado.');
          this.ref.close(r);
        },
        error: () => this.salvando.set(false),
      });
  }
}
