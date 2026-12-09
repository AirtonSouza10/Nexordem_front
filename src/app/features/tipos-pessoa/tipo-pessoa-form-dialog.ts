import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Cargo, TipoPessoaInfo } from '../../core/models/comissoes.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { TiposPessoaService } from './tipos-pessoa.service';

@Component({
  selector: 'app-tipo-pessoa-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ tipo ? 'Editar tipo de pessoa' : 'Novo tipo de pessoa' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-tipo" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" maxlength="80" placeholder="Ex.: Consultor(a)" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Participa da comissão como</mat-label>
          <mat-select formControlName="cargoPadrao">
            <mat-option value="MEMBRO">Membro (exige OAB)</mat-option>
            <mat-option value="ESTUDANTE">Estudante</mat-option>
            <mat-option value="OUVINTE">Ouvinte</mat-option>
          </mat-select>
          @if (emUso) {
            <mat-hint>Já há pessoas com este tipo: a regra não pode mudar.</mat-hint>
          }
        </mat-form-field>

        <mat-checkbox formControlName="permiteDiretoria"
          >Pode ocupar cargo na diretoria</mat-checkbox
        >
        <mat-checkbox formControlName="publico"
          >Aparece no formulário público de inscrição</mat-checkbox
        >
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button type="submit" form="form-tipo" [disabled]="salvando()">Salvar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(440px, 80vw);
    }
  `,
})
export class TipoPessoaFormDialog {
  protected readonly tipo = inject<TipoPessoaInfo | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<TipoPessoaFormDialog>);
  private readonly service = inject(TiposPessoaService);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly salvando = signal(false);
  protected readonly emUso = !!this.tipo && this.tipo.pessoas > 0;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: [this.tipo?.nome ?? '', [Validators.required, Validators.maxLength(80)]],
    cargoPadrao: [this.tipo?.cargoPadrao ?? ('MEMBRO' as Cargo)],
    permiteDiretoria: [this.tipo?.permiteDiretoria ?? false],
    publico: [this.tipo?.publico ?? true],
  });

  constructor() {
    if (this.emUso) {
      this.form.controls.cargoPadrao.disable();
      this.form.controls.permiteDiretoria.disable();
    }
    this.ajustarDiretoria(this.form.controls.cargoPadrao.value);
    this.form.controls.cargoPadrao.valueChanges.subscribe((c) => this.ajustarDiretoria(c));
  }

  /** Diretoria so faz sentido para quem participa como membro. */
  private ajustarDiretoria(cargo: Cargo): void {
    const ctrl = this.form.controls.permiteDiretoria;
    if (cargo !== 'MEMBRO') {
      ctrl.setValue(false);
      ctrl.disable({ emitEvent: false });
    } else if (!this.emUso) {
      ctrl.enable({ emitEvent: false });
    }
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados = { ...v, nome: v.nome.trim() };
    this.salvando.set(true);
    const req = this.tipo ? this.service.atualizar(this.tipo.id, dados) : this.service.criar(dados);
    req.subscribe({
      next: (t) => {
        this.notificacao.sucesso(this.tipo ? 'Tipo atualizado.' : 'Tipo cadastrado.');
        this.ref.close(t);
      },
      error: () => this.salvando.set(false),
    });
  }
}
