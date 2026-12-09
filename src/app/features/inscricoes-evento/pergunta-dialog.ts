import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import {
  NOME_TIPO_PERGUNTA,
  PerguntaFormulario,
  TipoPergunta,
} from '../../core/models/inscricoes-evento.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { InscricoesEventoService } from './inscricoes-evento.service';

export interface DadosPergunta {
  eventoId: number;
  pergunta: PerguntaFormulario | null;
}

@Component({
  selector: 'app-pergunta-dialog',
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
    <h2 mat-dialog-title>{{ p ? 'Editar pergunta' : 'Nova pergunta' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-pergunta" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Pergunta</mat-label>
          <input
            matInput
            formControlName="rotulo"
            maxlength="200"
            placeholder="Ex.: Tamanho da camiseta"
          />
          @if (form.controls.rotulo.hasError('required')) {
            <mat-error>Escreva a pergunta</mat-error>
          }
        </mat-form-field>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Tipo de resposta</mat-label>
            <mat-select formControlName="tipo">
              @for (t of tipos; track t) {
                <mat-option [value]="t">{{ nomeTipo[t] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Ordem</mat-label>
            <input matInput type="number" formControlName="ordem" />
          </mat-form-field>
        </div>
        @if (temOpcoes()) {
          <mat-form-field appearance="outline">
            <mat-label>Opções (uma por linha)</mat-label>
            <textarea matInput formControlName="opcoes" rows="5"></textarea>
            <mat-hint>Ao menos duas opções</mat-hint>
            @if (form.controls.opcoes.hasError('poucas')) {
              <mat-error>Informe ao menos duas opções</mat-error>
            }
          </mat-form-field>
        }
        <mat-checkbox formControlName="obrigatoria">Resposta obrigatória</mat-checkbox>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-pergunta" [disabled]="salvando()">
        Salvar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(520px, 82vw);
      padding-top: 8px;
    }
    .linha {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .linha > * {
      flex: 1 1 180px;
    }
  `,
})
export class PerguntaDialog {
  protected readonly dados = inject<DadosPergunta>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<PerguntaDialog>);
  private readonly service = inject(InscricoesEventoService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly salvando = signal(false);
  protected readonly nomeTipo = NOME_TIPO_PERGUNTA;
  protected readonly tipos = Object.keys(NOME_TIPO_PERGUNTA) as TipoPergunta[];

  protected readonly p = this.dados.pergunta;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    rotulo: [this.p?.rotulo ?? '', [Validators.required, Validators.maxLength(200)]],
    tipo: [this.p?.tipo ?? ('TEXTO' as TipoPergunta)],
    opcoes: [(this.p?.opcoes ?? []).join('\n')],
    obrigatoria: [this.p?.obrigatoria ?? false],
    ordem: [this.p?.ordem ?? (null as number | null)],
  });

  protected temOpcoes(): boolean {
    const t = this.form.controls.tipo.value;
    return t === 'SELECAO' || t === 'MULTIPLA';
  }

  salvar(): void {
    const v = this.form.getRawValue();
    const opcoes = this.temOpcoes()
      ? [
          ...new Set(
            v.opcoes
              .split('\n')
              .map((o) => o.trim())
              .filter(Boolean),
          ),
        ]
      : [];
    if (this.temOpcoes() && opcoes.length < 2)
      this.form.controls.opcoes.setErrors({ poucas: true });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.service
      .salvarPergunta(this.dados.eventoId, this.p?.id ?? null, {
        rotulo: v.rotulo.trim(),
        tipo: v.tipo,
        opcoes,
        obrigatoria: v.obrigatoria,
        ordem: v.ordem ?? null,
      })
      .subscribe({
        next: (r) => {
          this.notificacao.sucesso(this.p ? 'Pergunta atualizada.' : 'Pergunta criada.');
          this.ref.close(r);
        },
        error: () => this.salvando.set(false),
      });
  }
}
