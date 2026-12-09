import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Comissao } from '../../core/models/comissoes.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { ComissoesService } from './comissoes.service';

export interface DadosComissaoForm {
  unidadeId: number;
  unidadeNome: string;
  comissao?: Comissao | null;
}

@Component({
  selector: 'app-comissao-form-dialog',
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
    <h2 mat-dialog-title>{{ dados.comissao ? 'Editar comissão' : 'Nova comissão' }}</h2>
    <mat-dialog-content>
      <p class="unidade">
        Unidade: <strong>{{ dados.unidadeNome }}</strong>
      </p>
      <form [formGroup]="form" id="form-comissao" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome da comissão</mat-label>
          <input
            matInput
            formControlName="nome"
            maxlength="200"
            placeholder="Ex.: Tribunal do Júri"
          />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Descrição (opcional)</mat-label>
          <textarea matInput formControlName="descricao" rows="3" maxlength="2000"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-comissao" [disabled]="salvando()">
        Salvar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      min-width: min(460px, 80vw);
    }
    .unidade {
      margin: 0 0 12px;
      color: var(--nx-text-muted);
    }
  `,
})
export class ComissaoFormDialog {
  protected readonly dados = inject<DadosComissaoForm>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ComissaoFormDialog>);
  private readonly service = inject(ComissoesService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly salvando = signal(false);

  protected readonly form = inject(FormBuilder).group({
    nome: [this.dados.comissao?.nome ?? '', Validators.required],
    descricao: [this.dados.comissao?.descricao ?? ''],
  });

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const corpo = { nome: v.nome!.trim(), descricao: v.descricao?.trim() || null };
    this.salvando.set(true);
    const req = this.dados.comissao
      ? this.service.atualizar(this.dados.comissao.id, corpo)
      : this.service.criar(this.dados.unidadeId, corpo);
    req.subscribe({
      next: (c) => {
        this.notificacao.sucesso(
          this.dados.comissao ? 'Comissão atualizada.' : 'Comissão cadastrada.',
        );
        this.ref.close(c);
      },
      error: () => this.salvando.set(false),
    });
  }
}
