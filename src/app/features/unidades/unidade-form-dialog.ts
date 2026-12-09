import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { TipoUnidade } from '../../core/models/auth.models';
import { Unidade, UnidadeRequest } from '../../core/models/cadastros.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadesService } from './unidades.service';

@Component({
  selector: 'app-unidade-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ unidade ? 'Editar unidade' : 'Nova unidade' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-unidade" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" maxlength="150" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Tipo</mat-label>
          <mat-select formControlName="tipo">
            @if (isAdmin) {
              <mat-option value="SEDE">Sede</mat-option>
            }
            <mat-option value="SUBSECAO">Subseção</mat-option>
          </mat-select>
        </mat-form-field>

        @if (form.controls.tipo.value === 'SUBSECAO') {
          <mat-form-field appearance="outline">
            <mat-label>Sede (unidade pai)</mat-label>
            <mat-select formControlName="unidadePaiId">
              @for (s of sedes(); track s.id) {
                <mat-option [value]="s.id">{{ s.nome }}</mat-option>
              }
            </mat-select>
            @if (form.controls.unidadePaiId.hasError('required')) {
              <mat-error>Escolha a sede</mat-error>
            }
          </mat-form-field>
        }

        <div class="linha">
          <mat-form-field appearance="outline" class="cidade">
            <mat-label>Cidade</mat-label>
            <input matInput formControlName="cidade" maxlength="100" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="uf">
            <mat-label>UF</mat-label>
            <input matInput formControlName="uf" maxlength="2" class="maiusculo" />
            @if (form.controls.uf.hasError('pattern')) {
              <mat-error>UF inválida</mat-error>
            }
          </mat-form-field>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-unidade" [disabled]="salvando()">
        Salvar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      min-width: min(420px, 80vw);
      padding-top: 8px;
    }
    .linha {
      display: flex;
      gap: 12px;
    }
    .cidade {
      flex: 1;
    }
    .uf {
      width: 90px;
    }
    .maiusculo {
      text-transform: uppercase;
    }
  `,
})
export class UnidadeFormDialog {
  protected readonly unidade = inject<Unidade | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<UnidadeFormDialog>);
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(UnidadesService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly auth = inject(AuthService);

  protected readonly isAdmin = this.auth.temPerfil('SUPER_ADMIN');
  protected readonly salvando = signal(false);

  private readonly todasSedes = toSignal(this.service.ativas('SEDE').pipe(map((p) => p.content)), {
    initialValue: [] as Unidade[],
  });

  /** Admin escolhe qualquer sede; gestor apenas as sedes as quais esta vinculado. */
  protected readonly sedes = computed(() => {
    const ids = new Set(
      (this.auth.usuario()?.unidades ?? []).filter((u) => u.tipo === 'SEDE').map((u) => u.id),
    );
    return this.todasSedes().filter((s) => this.isAdmin || ids.has(s.id));
  });

  protected readonly form = this.fb.group({
    nome: [this.unidade?.nome ?? '', Validators.required],
    tipo: [this.unidade?.tipo ?? ('SUBSECAO' as TipoUnidade), Validators.required],
    unidadePaiId: [this.unidade?.unidadePaiId ?? null],
    cidade: [this.unidade?.cidade ?? ''],
    uf: [this.unidade?.uf ?? 'DF', [Validators.required, Validators.pattern(/^[A-Za-z]{2}$/)]],
  });

  constructor() {
    this.ajustarValidadorPai(this.form.controls.tipo.value);
    this.form.controls.tipo.valueChanges.subscribe((t) => this.ajustarValidadorPai(t));
  }

  private ajustarValidadorPai(tipo: TipoUnidade | null): void {
    const pai = this.form.controls.unidadePaiId;
    if (tipo === 'SUBSECAO') {
      pai.setValidators(Validators.required);
    } else {
      pai.clearValidators();
      pai.setValue(null);
    }
    pai.updateValueAndValidity();
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados: UnidadeRequest = {
      nome: v.nome!.trim(),
      tipo: v.tipo!,
      unidadePaiId: v.tipo === 'SUBSECAO' ? v.unidadePaiId : null,
      cidade: v.cidade?.trim() || null,
      uf: v.uf!.toUpperCase(),
    };
    this.salvando.set(true);
    const req = this.unidade
      ? this.service.atualizar(this.unidade.id, dados)
      : this.service.criar(dados);
    req.subscribe({
      next: (u) => {
        this.notificacao.sucesso(this.unidade ? 'Unidade atualizada.' : 'Unidade cadastrada.');
        this.ref.close(u);
      },
      error: () => this.salvando.set(false),
    });
  }
}
