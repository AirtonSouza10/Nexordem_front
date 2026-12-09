import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface DadosMotivo {
  titulo: string;
  mensagem: string;
  confirmar: string;
}

/** Pede um motivo (cancelamento, revogacao...). Fecha com o texto ou nada. */
@Component({
  selector: 'app-motivo-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ dados.titulo }}</h2>
    <mat-dialog-content>
      <p>{{ dados.mensagem }}</p>
      <mat-form-field appearance="outline" class="campo">
        <mat-label>Motivo</mat-label>
        <textarea matInput [formControl]="motivo" rows="3" maxlength="500"></textarea>
        @if (motivo.hasError('required') && motivo.touched) {
          <mat-error>Informe o motivo</mat-error>
        }
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Voltar</button>
      <button mat-flat-button class="perigo" type="button" (click)="ok()">
        {{ dados.confirmar }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .campo {
      width: min(460px, 80vw);
    }
    .perigo {
      --mat-button-filled-container-color: var(--mat-sys-error);
      --mat-button-filled-label-text-color: var(--mat-sys-on-error);
    }
  `,
})
export class MotivoDialog {
  protected readonly dados = inject<DadosMotivo>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<MotivoDialog>);
  protected readonly motivo = new FormControl('', [Validators.required, Validators.maxLength(500)]);

  ok(): void {
    const m = this.motivo.value?.trim();
    if (!m) {
      this.motivo.setValue('');
      this.motivo.markAsTouched();
      return;
    }
    this.ref.close(m);
  }
}
