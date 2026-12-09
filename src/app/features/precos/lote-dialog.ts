import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { LoteIngresso } from '../../core/models/eventos.models';
import { paraInputDataHora } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EventosService } from '../eventos/eventos.service';

export interface DadosLote {
  eventoId: number;
  lote: LoteIngresso | null;
}

@Component({
  selector: 'app-lote-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ l ? 'Editar lote' : 'Novo lote' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-lote" (ngSubmit)="salvar()" class="form">
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Nome</mat-label>
            <input matInput formControlName="nome" maxlength="80" placeholder="Ex.: 1º lote" />
            @if (form.controls.nome.hasError('required')) {
              <mat-error>Informe o nome</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Valor (R$)</mat-label>
            <input matInput type="number" min="0" step="0.01" formControlName="valor" />
            @if (form.controls.valor.invalid) {
              <mat-error>Informe o valor</mat-error>
            }
          </mat-form-field>
        </div>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Vale a partir de</mat-label>
            <input matInput type="datetime-local" formControlName="inicioVigencia" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Vale até</mat-label>
            <input matInput type="datetime-local" formControlName="fimVigencia" />
          </mat-form-field>
        </div>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Quantidade (opcional)</mat-label>
            <input matInput type="number" min="1" formControlName="quantidadeMaxima" />
            <mat-hint>Esgotado, passa para o próximo lote</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Ordem</mat-label>
            <input matInput type="number" formControlName="ordem" />
            <mat-hint>Dois lotes vigentes: vale o de menor ordem</mat-hint>
          </mat-form-field>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-lote" [disabled]="salvando()">Salvar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(560px, 82vw);
      padding-top: 8px;
    }
    .linha {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .linha > * {
      flex: 1 1 200px;
    }
  `,
})
export class LoteDialog {
  protected readonly dados = inject<DadosLote>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<LoteDialog>);
  private readonly service = inject(EventosService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly salvando = signal(false);

  protected readonly l = this.dados.lote;
  protected readonly form = inject(FormBuilder).group({
    nome: [this.l?.nome ?? '', Validators.required],
    valor: [this.l?.valor ?? (null as number | null), [Validators.required, Validators.min(0)]],
    inicioVigencia: [paraInputDataHora(this.l?.inicioVigencia)],
    fimVigencia: [paraInputDataHora(this.l?.fimVigencia)],
    quantidadeMaxima: [this.l?.quantidadeMaxima ?? (null as number | null), Validators.min(1)],
    ordem: [this.l?.ordem ?? (null as number | null)],
  });

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.service
      .salvarLote(this.dados.eventoId, this.l?.id ?? null, {
        nome: v.nome!.trim(),
        valor: v.valor!,
        inicioVigencia: v.inicioVigencia || null,
        fimVigencia: v.fimVigencia || null,
        quantidadeMaxima: v.quantidadeMaxima || null,
        ordem: v.ordem ?? null,
      })
      .subscribe({
        next: (r) => {
          this.notificacao.sucesso(this.l ? 'Lote atualizado.' : 'Lote criado.');
          this.ref.close(r);
        },
        error: () => this.salvando.set(false),
      });
  }
}
