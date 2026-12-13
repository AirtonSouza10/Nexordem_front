import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { LiberacaoSistema, SistemaCatalogo, SistemaRequest } from './master.models';

const ESTILO_FORM = `
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--nx-space-2);
    min-width: min(440px, 80vw);
    padding-top: var(--nx-space-2);
  }
  .linha {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--nx-space-3);
  }
  .erro {
    color: var(--nx-error-text);
    font-size: var(--nx-text-sm);
    margin: 0;
  }
  @media (max-width: 599.98px) {
    .linha {
      grid-template-columns: 1fr;
    }
  }
`;

export interface Vigencia {
  inicio: string | null;
  fim: string | null;
}

/** Libera um sistema para a empresa, com vigencia opcional (inicio e fim). */
@Component({
  selector: 'app-vigencia-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Liberar {{ sistema.nome }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-vigencia" (ngSubmit)="salvar()" class="form">
        <p>Deixe as datas em branco para liberar sem prazo.</p>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Início</mat-label>
            <input matInput type="date" formControlName="inicio" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Fim</mat-label>
            <input matInput type="date" formControlName="fim" />
          </mat-form-field>
        </div>
        @if (invalida) {
          <p class="erro" role="alert">O fim da vigência não pode ser antes do início.</p>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancelar</button>
      <button mat-flat-button type="submit" form="form-vigencia">Liberar</button>
    </mat-dialog-actions>
  `,
  styles: ESTILO_FORM,
})
export class VigenciaDialog {
  protected readonly sistema = inject<LiberacaoSistema>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<VigenciaDialog, Vigencia>);
  protected invalida = false;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    inicio: [this.sistema.inicio ?? ''],
    fim: [this.sistema.fim ?? ''],
  });

  salvar(): void {
    const { inicio, fim } = this.form.getRawValue();
    this.invalida = !!inicio && !!fim && fim < inicio;
    if (!this.invalida) {
      this.ref.close({ inicio: inicio || null, fim: fim || null });
    }
  }
}

export interface DadosAdministrador {
  /** Sem usuario: cria um administrador. Com usuario: so redefine a senha. */
  nome?: string;
}

export interface NovoAdministrador {
  nome: string;
  email: string;
  senha: string;
}

/** Cria o administrador da empresa ou redefine a senha de um existente. */
@Component({
  selector: 'app-administrador-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>
      {{ redefinir ? 'Redefinir senha de ' + dados.nome : 'Novo administrador da empresa' }}
    </h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-admin" (ngSubmit)="salvar()" class="form">
        @if (!redefinir) {
          <mat-form-field appearance="outline">
            <mat-label>Nome</mat-label>
            <input matInput formControlName="nome" maxlength="150" />
            @if (form.controls.nome.hasError('required')) {
              <mat-error>Informe o nome</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>E-mail</mat-label>
            <input matInput type="email" formControlName="email" maxlength="150" />
            @if (form.controls.email.hasError('required')) {
              <mat-error>Informe o e-mail</mat-error>
            } @else if (form.controls.email.hasError('email')) {
              <mat-error>E-mail inválido</mat-error>
            }
          </mat-form-field>
        }
        <mat-form-field appearance="outline">
          <mat-label>{{ redefinir ? 'Nova senha' : 'Senha inicial' }}</mat-label>
          <input matInput type="password" formControlName="senha" autocomplete="new-password" />
          <mat-hint>Mínimo de 8 caracteres.</mat-hint>
          @if (form.controls.senha.hasError('required')) {
            <mat-error>Informe a senha</mat-error>
          } @else if (form.controls.senha.hasError('minlength')) {
            <mat-error>Use pelo menos 8 caracteres</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancelar</button>
      <button mat-flat-button type="submit" form="form-admin">
        {{ redefinir ? 'Redefinir senha' : 'Criar administrador' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: ESTILO_FORM,
})
export class AdministradorDialog {
  protected readonly dados = inject<DadosAdministrador>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<AdministradorDialog, NovoAdministrador>);
  protected readonly redefinir = !!this.dados.nome;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: ['', this.redefinir ? [] : [Validators.required]],
    email: ['', this.redefinir ? [] : [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(8)]],
  });

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ref.close(this.form.getRawValue());
  }
}

/** Edita um sistema do catalogo (nome, descricoes, icone, cor, ordem, ativo, landing). */
@Component({
  selector: 'app-sistema-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSlideToggleModule,
  ],
  template: `
    <h2 mat-dialog-title>Editar sistema</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-sistema" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" maxlength="100" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Descrição curta</mat-label>
          <input matInput formControlName="descricaoCurta" maxlength="200" />
          <mat-hint>Aparece no cartão do sistema.</mat-hint>
          @if (form.controls.descricaoCurta.hasError('required')) {
            <mat-error>Informe a descrição curta</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Descrição longa</mat-label>
          <textarea matInput formControlName="descricaoLonga" rows="4" maxlength="2000"></textarea>
          <mat-hint>Usada na página pública de apresentação.</mat-hint>
        </mat-form-field>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Ícone</mat-label>
            <input matInput formControlName="icone" maxlength="60" />
            <mat-hint>Nome do ícone Material, ex.: event</mat-hint>
            @if (form.controls.icone.hasError('pattern')) {
              <mat-error>Use letras minúsculas, números e _</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Cor</mat-label>
            <input matInput formControlName="cor" maxlength="7" />
            <mat-hint>Hexadecimal, ex.: #0B7A75</mat-hint>
            @if (form.controls.cor.hasError('pattern')) {
              <mat-error>Use o formato #RRGGBB</mat-error>
            }
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Ordem de exibição</mat-label>
          <input matInput type="number" formControlName="ordem" min="0" />
        </mat-form-field>
        <mat-slide-toggle formControlName="ativo">Sistema ativo</mat-slide-toggle>
        <mat-slide-toggle formControlName="naLanding">Mostrar na página pública</mat-slide-toggle>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancelar</button>
      <button mat-flat-button type="submit" form="form-sistema">Salvar</button>
    </mat-dialog-actions>
  `,
  styles: ESTILO_FORM,
})
export class SistemaDialog {
  protected readonly sistema = inject<SistemaCatalogo>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<SistemaDialog, SistemaRequest>);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: [this.sistema.nome, Validators.required],
    descricaoCurta: [this.sistema.descricaoCurta, Validators.required],
    descricaoLonga: [this.sistema.descricaoLonga ?? ''],
    icone: [this.sistema.icone, [Validators.required, Validators.pattern(/^[a-z0-9_]+$/)]],
    cor: [this.sistema.cor, [Validators.required, Validators.pattern(/^#[0-9A-Fa-f]{6}$/)]],
    ordem: [this.sistema.ordem, [Validators.required, Validators.min(0)]],
    ativo: [this.sistema.ativo],
    naLanding: [this.sistema.naLanding],
  });

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ref.close({ ...v, descricaoLonga: v.descricaoLonga || null });
  }
}
