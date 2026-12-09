import { Component, input } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { PerguntaFormulario, Respostas } from '../core/models/inscricoes-evento.models';

const listaObrigatoria: ValidatorFn = (c) =>
  Array.isArray(c.value) && c.value.length ? null : { required: true };

/** Monta um FormGroup com um controle por pergunta (chave = id da pergunta). */
export function grupoPerguntas(perguntas: PerguntaFormulario[]): FormGroup {
  const controles: Record<string, FormControl> = {};
  for (const p of perguntas) {
    const inicial = p.tipo === 'MULTIPLA' ? [] : p.tipo === 'SIM_NAO' ? null : '';
    const validadores: ValidatorFn[] = [];
    if (p.obrigatoria)
      validadores.push(p.tipo === 'MULTIPLA' ? listaObrigatoria : Validators.required);
    if (p.tipo === 'TEXTO') validadores.push(Validators.maxLength(1000));
    controles[String(p.id)] = new FormControl<unknown>(inicial, validadores);
  }
  return new FormGroup(controles);
}

/** Respostas preenchidas, no formato aceito pela API ({id: valor}). */
export function respostasDo(grupo: FormGroup): Respostas | null {
  const saida: Respostas = {};
  for (const [id, valor] of Object.entries(grupo.getRawValue() as Record<string, unknown>)) {
    if (valor === null || valor === '' || (Array.isArray(valor) && !valor.length)) continue;
    saida[Number(id)] = valor as Respostas[number];
  }
  return Object.keys(saida).length ? saida : null;
}

/** Campos das perguntas personalizadas do formulario de inscricao. */
@Component({
  selector: 'app-campos-perguntas',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatCheckboxModule,
  ],
  template: `
    <div [formGroup]="grupo()" class="perguntas">
      @for (p of perguntas(); track p.id) {
        @switch (p.tipo) {
          @case ('SIM_NAO') {
            <div class="campo-livre">
              <span class="rotulo">{{ p.rotulo }}{{ p.obrigatoria ? ' *' : '' }}</span>
              <mat-radio-group [formControlName]="'' + p.id">
                <mat-radio-button [value]="true">Sim</mat-radio-button>
                <mat-radio-button [value]="false">Não</mat-radio-button>
              </mat-radio-group>
              @if (invalido(p.id)) {
                <span class="erro">Responda esta pergunta</span>
              }
            </div>
          }
          @case ('SELECAO') {
            <mat-form-field appearance="outline">
              <mat-label>{{ p.rotulo }}</mat-label>
              <mat-select [formControlName]="'' + p.id" [required]="p.obrigatoria">
                @if (!p.obrigatoria) {
                  <mat-option value="">Sem resposta</mat-option>
                }
                @for (o of p.opcoes; track o) {
                  <mat-option [value]="o">{{ o }}</mat-option>
                }
              </mat-select>
              <mat-error>Escolha uma opção</mat-error>
            </mat-form-field>
          }
          @case ('MULTIPLA') {
            <mat-form-field appearance="outline">
              <mat-label>{{ p.rotulo }}</mat-label>
              <mat-select [formControlName]="'' + p.id" multiple [required]="p.obrigatoria">
                @for (o of p.opcoes; track o) {
                  <mat-option [value]="o">{{ o }}</mat-option>
                }
              </mat-select>
              <mat-hint>Pode marcar mais de uma</mat-hint>
              <mat-error>Escolha ao menos uma opção</mat-error>
            </mat-form-field>
          }
          @case ('NUMERO') {
            <mat-form-field appearance="outline">
              <mat-label>{{ p.rotulo }}</mat-label>
              <input
                matInput
                type="number"
                [formControlName]="'' + p.id"
                [required]="p.obrigatoria"
              />
              <mat-error>Informe um número</mat-error>
            </mat-form-field>
          }
          @default {
            <mat-form-field appearance="outline">
              <mat-label>{{ p.rotulo }}</mat-label>
              <input
                matInput
                [formControlName]="'' + p.id"
                maxlength="1000"
                [required]="p.obrigatoria"
              />
              <mat-error>Responda esta pergunta</mat-error>
            </mat-form-field>
          }
        }
      }
    </div>
  `,
  styles: `
    .perguntas {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .campo-livre {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: 16px;
    }
    .rotulo {
      font: var(--mat-sys-body-medium);
    }
    mat-radio-group {
      display: flex;
      gap: 16px;
    }
    .erro {
      color: var(--mat-sys-error);
      font: var(--mat-sys-body-small);
    }
  `,
})
export class CamposPerguntas {
  readonly perguntas = input.required<PerguntaFormulario[]>();
  readonly grupo = input.required<FormGroup>();

  protected invalido(id: number): boolean {
    const c = this.grupo().get(String(id));
    return !!c && c.invalid && c.touched;
  }
}
