import { Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TiposPessoaService } from '../tipos-pessoa/tipos-pessoa.service';
import {
  Cargo,
  NOME_CARGO,
  NOME_STATUS_CONTATO,
  StatusContato,
  TipoPessoa,
} from '../../core/models/comissoes.models';

export interface DadosDecisao {
  acao: 'aprovar' | 'rejeitar';
  titulo: string;
  descricao: string;
  /** Para aprovar uma inscricao so: permite trocar o cargo pedido. */
  tipoPessoa?: TipoPessoa;
  cargo?: Cargo;
}

export interface ResultadoDecisao {
  cargo?: Cargo;
  statusContato?: StatusContato;
  motivo?: string | null;
}

/** Confirmacao de aprovacao (com cargo opcional) ou de rejeicao (com motivo opcional). */
@Component({
  selector: 'app-decisao-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ dados.titulo }}</h2>
    <mat-dialog-content>
      <p>{{ dados.descricao }}</p>
      <form [formGroup]="form" class="form">
        @if (dados.acao === 'aprovar' && dados.tipoPessoa) {
          <mat-form-field appearance="outline">
            <mat-label>Cargo</mat-label>
            <mat-select formControlName="cargo">
              @for (c of cargos(); track c) {
                <mat-option [value]="c">{{ nomeCargo[c] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Status de contato (ficha)</mat-label>
            <mat-select formControlName="statusContato">
              @for (s of contatos; track s) {
                <mat-option [value]="s">{{ nomeContato[s] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
        @if (dados.acao === 'rejeitar') {
          <mat-form-field appearance="outline">
            <mat-label>Motivo (opcional)</mat-label>
            <textarea matInput formControlName="motivo" rows="3" maxlength="500"></textarea>
          </mat-form-field>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button
        mat-flat-button
        [class.perigo]="dados.acao === 'rejeitar'"
        (click)="confirmar()"
        cdkFocusInitial
      >
        {{ dados.acao === 'aprovar' ? 'Aprovar' : 'Rejeitar' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      width: min(420px, 80vw);
    }
    .perigo {
      --mat-button-filled-container-color: var(--mat-sys-error);
      --mat-button-filled-label-text-color: var(--mat-sys-on-error);
    }
  `,
})
export class DecisaoDialog {
  protected readonly dados = inject<DadosDecisao>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<DecisaoDialog, ResultadoDecisao>);
  protected readonly nomeCargo = NOME_CARGO;
  protected readonly nomeContato = NOME_STATUS_CONTATO;
  private readonly tipos = inject(TiposPessoaService);
  protected readonly cargos = computed(() => this.tipos.cargos(this.dados.tipoPessoa));
  protected readonly contatos: StatusContato[] = [
    'OK',
    'SEM_MARCACAO',
    'NAO_CONSTA_FICHAS',
    'SEM_CONTATO',
  ];

  protected readonly form = inject(FormBuilder).nonNullable.group({
    cargo: [this.dados.cargo as Cargo | undefined],
    statusContato: ['SEM_MARCACAO' as StatusContato],
    motivo: [''],
  });

  confirmar(): void {
    const v = this.form.getRawValue();
    this.ref.close(
      this.dados.acao === 'aprovar'
        ? { cargo: v.cargo, statusContato: v.statusContato }
        : { motivo: v.motivo.trim() || null },
    );
  }
}
