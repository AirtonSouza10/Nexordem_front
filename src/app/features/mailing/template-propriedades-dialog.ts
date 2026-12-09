import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CATEGORIAS_TEMPLATE,
  CategoriaTemplate,
  ModoEdicao,
} from '../../core/models/mailing.models';

export interface PropriedadesTemplate {
  nome: string;
  descricao: string | null;
  categoria: CategoriaTemplate;
  modoEdicao: ModoEdicao;
  /** So na criacao e para o SUPER_ADMIN: vale para todas as unidades. */
  global: boolean;
}

export interface DadosPropriedadesTemplate {
  titulo: string;
  valores?: Partial<PropriedadesTemplate>;
  /** Mostra a opcao "global" (SUPER_ADMIN, na criacao). */
  permitirGlobal?: boolean;
  confirmar?: string;
}

/** Nome, descricao, categoria e modo de edicao de um template. */
@Component({
  selector: 'app-template-propriedades-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ dados.titulo }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-template" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" maxlength="120" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Descrição (opcional)</mat-label>
          <textarea matInput formControlName="descricao" maxlength="300" rows="2"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Tipo</mat-label>
          <mat-select formControlName="categoria">
            @for (c of categorias; track c.id) {
              <mat-option [value]="c.id">{{ c.rotulo }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <div class="modo">
          <span class="rotulo">Como quem usar o template vai editar</span>
          <mat-button-toggle-group formControlName="modoEdicao" aria-label="Modo de edição">
            <mat-button-toggle value="CONTEUDO_APENAS">Só o conteúdo</mat-button-toggle>
            <mat-button-toggle value="LIVRE">Edição livre</mat-button-toggle>
          </mat-button-toggle-group>
          <p class="dica">
            @if (form.controls.modoEdicao.value === 'CONTEUDO_APENAS') {
              O layout fica travado: dá para trocar só os textos, imagens e links marcados como
              editáveis (no editor, marque "Editável no modo conteúdo" em cada bloco).
            } @else {
              Quem usar o template pode mudar tudo: blocos, colunas e estilo.
            }
          </p>
        </div>
        @if (dados.permitirGlobal) {
          <mat-checkbox formControlName="global">Disponível para todas as unidades</mat-checkbox>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-template">
        {{ dados.confirmar ?? 'Salvar' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-top: 8px;
      min-width: min(480px, 80vw);
    }
    .modo {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 8px;
    }
    .rotulo {
      font-size: 13px;
      color: var(--nx-text-muted, var(--nx-slate));
    }
    .dica {
      margin: 0;
      font-size: 13px;
      color: var(--nx-text-muted, var(--nx-slate));
    }
  `,
})
export class TemplatePropriedadesDialog {
  protected readonly dados = inject<DadosPropriedadesTemplate>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<TemplatePropriedadesDialog, PropriedadesTemplate>);
  protected readonly categorias = CATEGORIAS_TEMPLATE;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: [this.dados.valores?.nome ?? '', [Validators.required, Validators.maxLength(120)]],
    descricao: [this.dados.valores?.descricao ?? ''],
    categoria: [this.dados.valores?.categoria ?? ('NEWSLETTER' as CategoriaTemplate)],
    modoEdicao: [this.dados.valores?.modoEdicao ?? ('CONTEUDO_APENAS' as ModoEdicao)],
    global: [this.dados.valores?.global ?? false],
  });

  protected salvar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({
      nome: v.nome.trim(),
      descricao: v.descricao.trim() || null,
      categoria: v.categoria,
      modoEdicao: v.modoEdicao,
      global: !!this.dados.permitirGlobal && v.global,
    });
  }
}
