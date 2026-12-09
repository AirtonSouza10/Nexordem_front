import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CategoriaParticipante } from '../../core/models/eventos.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { PrecosService } from './precos.service';

@Component({
  selector: 'app-categoria-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatButtonModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ c ? 'Editar categoria' : 'Nova categoria' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-categoria" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" maxlength="80" placeholder="Ex.: Professor(a)" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Descrição (aparece na inscrição)</mat-label>
          <textarea matInput formControlName="descricao" rows="2" maxlength="300"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ordem na lista</mat-label>
          <input matInput type="number" formControlName="ordem" />
        </mat-form-field>
        <mat-checkbox formControlName="exigeComprovante">
          Exige comprovante (ex.: carteira de estudante, declaração)
        </mat-checkbox>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-categoria" [disabled]="salvando()">
        Salvar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(480px, 82vw);
      padding-top: 8px;
    }
  `,
})
export class CategoriaDialog {
  protected readonly c = inject<CategoriaParticipante | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<CategoriaDialog>);
  private readonly service = inject(PrecosService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly salvando = signal(false);

  protected readonly form = inject(FormBuilder).group({
    nome: [this.c?.nome ?? '', Validators.required],
    descricao: [this.c?.descricao ?? ''],
    ordem: [this.c?.ordem ?? (null as number | null)],
    exigeComprovante: [this.c?.exigeComprovante ?? false],
  });

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.service
      .salvarCategoria(this.c?.id ?? null, {
        nome: v.nome!.trim(),
        descricao: v.descricao?.trim() || null,
        ordem: v.ordem ?? null,
        exigeComprovante: !!v.exigeComprovante,
      })
      .subscribe({
        next: (r) => {
          this.notificacao.sucesso(this.c ? 'Categoria atualizada.' : 'Categoria criada.');
          this.ref.close(r);
        },
        error: () => this.salvando.set(false),
      });
  }
}
