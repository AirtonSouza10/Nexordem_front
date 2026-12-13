import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { EmpresaMaster, formatarCnpj, gerarSlug } from './master.models';
import { MasterService } from './master.service';

/** Cria ou edita uma empresa (razao social, nome de exibicao, identificador de URL e CNPJ). */
@Component({
  selector: 'app-empresa-form-dialog',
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
      <mat-progress-bar mode="indeterminate" aria-label="Salvando" />
    }
    <h2 mat-dialog-title>{{ empresa ? 'Editar empresa' : 'Nova empresa' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-empresa" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome de exibição</mat-label>
          <input matInput formControlName="nomeExibicao" maxlength="100" (input)="sugerirSlug()" />
          <mat-hint>Aparece no topo dos sistemas e nos e-mails.</mat-hint>
          @if (form.controls.nomeExibicao.hasError('required')) {
            <mat-error>Informe o nome de exibição</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Razão social</mat-label>
          <input matInput formControlName="nome" maxlength="150" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe a razão social</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Identificador</mat-label>
          <input matInput formControlName="slug" maxlength="60" (input)="slugEditado = true" />
          <mat-hint
            >Identifica a empresa nos endereços públicos. Não use espaços nem acentos.</mat-hint
          >
          @if (form.controls.slug.hasError('required')) {
            <mat-error>Informe o identificador</mat-error>
          } @else if (form.controls.slug.hasError('pattern')) {
            <mat-error>Use letras minúsculas, números e hífen</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>CNPJ (opcional)</mat-label>
          <input matInput formControlName="cnpj" maxlength="18" inputmode="numeric" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancelar</button>
      <button mat-flat-button type="submit" form="form-empresa" [disabled]="salvando()">
        {{ empresa ? 'Salvar' : 'Criar empresa' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: var(--nx-space-2);
      min-width: min(460px, 80vw);
      padding-top: var(--nx-space-2);
    }
  `,
})
export class EmpresaFormDialog {
  protected readonly empresa = inject<EmpresaMaster | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EmpresaFormDialog, EmpresaMaster>);
  private readonly service = inject(MasterService);
  protected readonly salvando = signal(false);
  protected slugEditado = !!this.empresa;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nomeExibicao: [this.empresa?.nomeExibicao ?? '', Validators.required],
    nome: [this.empresa?.nome ?? '', Validators.required],
    slug: [
      this.empresa?.slug ?? '',
      [Validators.required, Validators.pattern(/^[a-z0-9]+(-[a-z0-9]+)*$/)],
    ],
    cnpj: [formatarCnpj(this.empresa?.cnpj ?? null)],
  });

  sugerirSlug(): void {
    if (!this.slugEditado) {
      this.form.controls.slug.setValue(gerarSlug(this.form.controls.nomeExibicao.value));
    }
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    const dto = this.form.getRawValue();
    const req = this.empresa
      ? this.service.atualizar(this.empresa.id, dto)
      : this.service.criar(dto);
    req.subscribe({
      next: (e) => this.ref.close(e),
      error: () => this.salvando.set(false),
    });
  }
}
