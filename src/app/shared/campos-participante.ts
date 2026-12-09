import { Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DadosParticipante } from '../core/models/inscricoes-evento.models';
import { somenteDigitos } from './formatos';
import { MascaraDirective } from './mascara.directive';
import { validadorCpf } from './validadores';

/** Categorias de advogado exigem o numero da OAB. */
export const CATEGORIAS_COM_OAB = ['ADVOGADO', 'ADVOGADO_JOVEM'];

const PADRAO_OAB = /^[0-9]{1,8}[A-Za-z]?$/;

export function grupoParticipante() {
  return new FormGroup({
    nomeCompleto: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    cpf: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, validadorCpf],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(150)],
    }),
    telefone: new FormControl('', { nonNullable: true }),
    oabNumero: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(PADRAO_OAB),
    }),
    oabUf: new FormControl('DF', {
      nonNullable: true,
      validators: Validators.pattern(/^[A-Za-z]{2}$/),
    }),
  });
}

export type GrupoParticipante = ReturnType<typeof grupoParticipante>;

/** Liga ou desliga a obrigatoriedade da OAB conforme a categoria escolhida. */
export function exigirOab(grupo: GrupoParticipante, exige: boolean): void {
  const c = grupo.controls.oabNumero;
  c.setValidators(
    exige ? [Validators.required, Validators.pattern(PADRAO_OAB)] : Validators.pattern(PADRAO_OAB),
  );
  c.updateValueAndValidity();
}

export function dadosDoParticipante(grupo: GrupoParticipante): DadosParticipante {
  const v = grupo.getRawValue();
  const oab = v.oabNumero.trim().toUpperCase();
  return {
    nomeCompleto: v.nomeCompleto.trim(),
    cpf: somenteDigitos(v.cpf),
    email: v.email.trim(),
    telefone: somenteDigitos(v.telefone) || null,
    oabNumero: oab || null,
    oabUf: oab ? v.oabUf.trim().toUpperCase() || 'DF' : null,
  };
}

/** Campos de identificacao do participante (nome, CPF, contato, OAB). */
@Component({
  selector: 'app-campos-participante',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MascaraDirective],
  template: `
    <div [formGroup]="grupo()" class="campos">
      <mat-form-field appearance="outline" class="inteiro">
        <mat-label>Nome completo</mat-label>
        <input matInput formControlName="nomeCompleto" maxlength="200" autocomplete="name" />
        <mat-error>Informe o nome completo</mat-error>
      </mat-form-field>
      <div class="linha">
        <mat-form-field appearance="outline">
          <mat-label>CPF</mat-label>
          <input
            matInput
            formControlName="cpf"
            appMascara="cpf"
            inputmode="numeric"
            placeholder="000.000.000-00"
          />
          @if (grupo().controls.cpf.hasError('cpf')) {
            <mat-error>CPF inválido</mat-error>
          } @else {
            <mat-error>Informe o CPF</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Telefone</mat-label>
          <input
            matInput
            formControlName="telefone"
            appMascara="telefone"
            inputmode="tel"
            autocomplete="tel"
            placeholder="(61) 90000-0000"
          />
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="inteiro" subscriptSizing="dynamic">
        <mat-label>E-mail</mat-label>
        <input matInput type="email" formControlName="email" maxlength="150" autocomplete="email" />
        <mat-hint>A confirmação e os avisos do evento chegam aqui</mat-hint>
        <mat-error>Informe um e-mail válido</mat-error>
      </mat-form-field>
      <div class="linha">
        <mat-form-field appearance="outline">
          <mat-label>Número da OAB{{ exigeOab() ? '' : ' (se tiver)' }}</mat-label>
          <input matInput formControlName="oabNumero" maxlength="9" [required]="exigeOab()" />
          @if (grupo().controls.oabNumero.hasError('required')) {
            <mat-error>Informe o número da OAB</mat-error>
          } @else {
            <mat-error>Somente números (ex.: 12345 ou 12345A)</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline" class="uf">
          <mat-label>UF</mat-label>
          <input matInput formControlName="oabUf" maxlength="2" />
        </mat-form-field>
      </div>
    </div>
  `,
  styles: `
    .campos {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .linha {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .linha > mat-form-field {
      flex: 1 1 200px;
    }
    .linha > .uf {
      flex: 0 0 90px;
    }
  `,
})
export class CamposParticipante {
  readonly grupo = input.required<GrupoParticipante>();
  readonly exigeOab = input(false);
}
