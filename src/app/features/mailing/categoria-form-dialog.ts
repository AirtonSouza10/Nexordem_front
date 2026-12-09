import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CategoriaContato, CORES_CATEGORIA } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { ChipCategoria } from './chip-categoria';
import { MailingService } from './mailing.service';

export interface DadosCategoriaDialog {
  unidadeId: number;
  categoria?: CategoriaContato;
}

@Component({
  selector: 'app-categoria-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    ChipCategoria,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Salvando" />
    }
    <h2 mat-dialog-title>{{ categoria ? 'Editar categoria' : 'Nova categoria' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-categoria" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input
            matInput
            formControlName="nome"
            maxlength="80"
            placeholder="Ex.: Previdenciário, Imprensa, Estudantes"
          />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Descrição (opcional)</mat-label>
          <textarea matInput formControlName="descricao" maxlength="300" rows="2"></textarea>
        </mat-form-field>

        <fieldset class="cores">
          <legend>Cor do chip</legend>
          <div class="paleta" role="radiogroup" aria-label="Cor da categoria">
            @for (c of cores; track c) {
              <button
                type="button"
                class="cor"
                role="radio"
                [attr.aria-checked]="form.controls.cor.value === c"
                [attr.aria-label]="'Cor ' + c"
                [style.background]="c"
                [class.marcada]="form.controls.cor.value === c"
                (click)="form.controls.cor.setValue(c)"
              >
                @if (form.controls.cor.value === c) {
                  <mat-icon aria-hidden="true">check</mat-icon>
                }
              </button>
            }
            <label class="personalizada">
              <input type="color" [value]="form.controls.cor.value" (input)="corLivre($event)" />
              Outra
            </label>
          </div>
          <div class="previa">
            Prévia:
            <app-chip-categoria
              [nome]="form.controls.nome.value || 'Categoria'"
              [cor]="form.controls.cor.value"
            />
          </div>
        </fieldset>

        @if (categoria) {
          <mat-checkbox formControlName="ativo"
            >Ativa (aparece para novos contatos e campanhas)</mat-checkbox
          >
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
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
      width: min(460px, 80vw);
    }
    .cores {
      border: 0;
      padding: 0;
      margin: 0 0 var(--nx-space-3);
    }
    legend {
      font-size: var(--nx-text-sm);
      font-weight: var(--nx-weight-semibold);
      margin-bottom: var(--nx-space-2);
    }
    .paleta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .cor {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
      display: grid;
      place-items: center;
      color: #fff;
      padding: 0;
      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
      &.marcada {
        box-shadow:
          0 0 0 2px var(--nx-surface),
          0 0 0 4px var(--nx-text);
      }
      &:focus-visible {
        outline: 2px solid var(--nx-focus, var(--nx-teal));
        outline-offset: 2px;
      }
    }
    .personalizada {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--nx-text-sm);
      input {
        width: 32px;
        height: 28px;
        border: 0;
        padding: 0;
        background: none;
      }
    }
    .previa {
      margin-top: var(--nx-space-3);
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
  `,
})
export class CategoriaFormDialog {
  private readonly dados = inject<DadosCategoriaDialog>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<CategoriaFormDialog>);
  private readonly service = inject(MailingService);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly categoria = this.dados.categoria;
  protected readonly cores = CORES_CATEGORIA;
  protected readonly salvando = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: [this.categoria?.nome ?? '', [Validators.required, Validators.maxLength(80)]],
    descricao: [this.categoria?.descricao ?? ''],
    cor: [this.categoria?.cor ?? CORES_CATEGORIA[0]],
    ativo: [this.categoria?.ativo ?? true],
  });

  corLivre(e: Event): void {
    this.form.controls.cor.setValue((e.target as HTMLInputElement).value.toUpperCase());
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados = {
      unidadeId: this.dados.unidadeId,
      nome: v.nome.trim(),
      descricao: v.descricao.trim() || null,
      cor: v.cor,
      ativo: v.ativo,
    };
    this.salvando.set(true);
    const req = this.categoria
      ? this.service.atualizarCategoria(this.categoria.id, dados)
      : this.service.criarCategoria(dados);
    req.subscribe({
      next: (c) => {
        this.notificacao.sucesso(this.categoria ? 'Categoria atualizada.' : 'Categoria criada.');
        this.ref.close(c);
      },
      error: () => this.salvando.set(false),
    });
  }
}
