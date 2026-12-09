import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Evento, SessaoEvento, SessaoRequest } from '../../core/models/eventos.models';
import { formatarCargaHoraria, paraInputDataHora } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EventosService } from './eventos.service';

export interface DadosSessao {
  evento: Evento;
  sessao: SessaoEvento | null;
}

@Component({
  selector: 'app-sessao-dialog',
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
    <h2 mat-dialog-title>{{ dados.sessao ? 'Editar sessão' : 'Nova sessão' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-sessao" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Título</mat-label>
          <input
            matInput
            formControlName="titulo"
            maxlength="200"
            placeholder="Ex.: Aula 1 — Recursos"
          />
          @if (form.controls.titulo.hasError('required')) {
            <mat-error>Informe o título</mat-error>
          }
        </mat-form-field>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Início</mat-label>
            <input matInput type="datetime-local" formControlName="inicio" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Término</mat-label>
            <input matInput type="datetime-local" formControlName="fim" />
          </mat-form-field>
        </div>
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Carga horária (horas)</mat-label>
            <input matInput type="number" min="0" step="0.5" formControlName="horas" />
            <mat-hint>Vazio: duração da sessão ({{ duracao() }})</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Local (se diferente do evento)</mat-label>
            <input matInput formControlName="local" maxlength="200" />
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Descrição / conteúdo</mat-label>
          <textarea matInput formControlName="descricao" rows="3" maxlength="5000"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-sessao" [disabled]="salvando()">
        Salvar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(560px, 82vw);
      padding-top: 8px;
    }
    .linha {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .linha > * {
      flex: 1 1 200px;
    }
  `,
})
export class SessaoDialog {
  protected readonly dados = inject<DadosSessao>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<SessaoDialog>);
  private readonly service = inject(EventosService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly salvando = signal(false);

  private readonly s = this.dados.sessao;
  protected readonly form = inject(FormBuilder).group({
    titulo: [this.s?.titulo ?? '', Validators.required],
    inicio: [
      paraInputDataHora(this.s?.inicio ?? this.dados.evento.dataInicio),
      Validators.required,
    ],
    fim: [paraInputDataHora(this.s?.fim ?? this.dados.evento.dataFim), Validators.required],
    horas: [this.s ? this.s.cargaHoraria / 60 : (null as number | null), Validators.min(0)],
    local: [this.s?.local ?? ''],
    descricao: [this.s?.descricao ?? ''],
  });

  duracao(): string {
    const { inicio, fim } = this.form.getRawValue();
    if (!inicio || !fim) return '—';
    const min = (new Date(fim).getTime() - new Date(inicio).getTime()) / 60000;
    return min > 0 ? formatarCargaHoraria(Math.round(min)) : '—';
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const corpo: SessaoRequest = {
      titulo: v.titulo!.trim(),
      inicio: v.inicio!,
      fim: v.fim!,
      cargaHoraria: v.horas == null ? null : Math.round(v.horas * 60),
      local: v.local?.trim() || null,
      descricao: v.descricao?.trim() || null,
      ordem: this.s?.ordem ?? null,
    };
    this.salvando.set(true);
    const id = this.dados.evento.id;
    const req = this.s
      ? this.service.atualizarSessao(id, this.s.id, corpo)
      : this.service.criarSessao(id, corpo);
    req.subscribe({
      next: (r) => {
        this.notificacao.sucesso(this.s ? 'Sessão atualizada.' : 'Sessão adicionada.');
        this.ref.close(r);
      },
      error: () => this.salvando.set(false),
    });
  }
}
