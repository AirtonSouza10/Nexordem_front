import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Perfil } from '../../core/models/auth.models';
import {
  NOME_TIPO_UNIDADE,
  Unidade,
  Usuario,
  UsuarioRequest,
} from '../../core/models/cadastros.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadesService } from '../unidades/unidades.service';
import { GestoresService } from './gestores.service';

@Component({
  selector: 'app-gestor-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ usuario ? 'Editar gestor' : 'Novo gestor' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-gestor" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" maxlength="150" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>E-mail (login)</mat-label>
          <input matInput type="email" formControlName="email" maxlength="150" autocomplete="off" />
          @if (form.controls.email.hasError('required')) {
            <mat-error>Informe o e-mail</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error>E-mail inválido</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Perfil</mat-label>
          <mat-select formControlName="perfil">
            <mat-option value="GESTOR">Gestor</mat-option>
            <mat-option value="SUPER_ADMIN">Super administrador</mat-option>
            <mat-option value="EQUIPE_EVENTO"
              >Equipe de evento (só os eventos em que está na equipe)</mat-option
            >
            <mat-option value="MARKETING">Marketing (só o Mailing das suas unidades)</mat-option>
          </mat-select>
          @if (proprio) {
            <mat-hint>Você não pode alterar o seu próprio perfil.</mat-hint>
          }
        </mat-form-field>

        @if (
          form.controls.perfil.value === 'GESTOR' ||
          form.controls.perfil.value === 'PRESIDENTE_COMISSAO' ||
          form.controls.perfil.value === 'MARKETING'
        ) {
          <mat-form-field appearance="outline">
            <mat-label>Unidades que gerencia</mat-label>
            <mat-select formControlName="unidadeIds" multiple>
              @for (u of unidades(); track u.id) {
                <mat-option [value]="u.id">{{ u.nome }} ({{ nomeTipo[u.tipo] }})</mat-option>
              }
            </mat-select>
            <mat-hint>O gestor de uma sede também gerencia as subseções dela.</mat-hint>
            @if (form.controls.unidadeIds.hasError('required')) {
              <mat-error>Escolha pelo menos uma unidade</mat-error>
            }
          </mat-form-field>
        }

        <mat-form-field appearance="outline">
          <mat-label>{{ usuario ? 'Nova senha (opcional)' : 'Senha' }}</mat-label>
          <input
            matInput
            [type]="mostrarSenha() ? 'text' : 'password'"
            formControlName="senha"
            autocomplete="new-password"
          />
          <button
            mat-icon-button
            matSuffix
            type="button"
            (click)="mostrarSenha.set(!mostrarSenha())"
            [attr.aria-label]="mostrarSenha() ? 'Ocultar senha' : 'Mostrar senha'"
          >
            <mat-icon>{{ mostrarSenha() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          <mat-hint
            >Mínimo de 8 caracteres{{
              usuario ? '. Deixe em branco para manter a atual.' : ''
            }}</mat-hint
          >
          @if (form.controls.senha.hasError('required')) {
            <mat-error>Informe a senha</mat-error>
          } @else if (form.controls.senha.hasError('minlength')) {
            <mat-error>Mínimo de 8 caracteres</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-gestor" [disabled]="salvando()">
        Salvar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: min(440px, 80vw);
      padding-top: 8px;
    }
  `,
})
export class GestorFormDialog {
  protected readonly usuario = inject<Usuario | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<GestorFormDialog>);
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(GestoresService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly auth = inject(AuthService);

  protected readonly nomeTipo = NOME_TIPO_UNIDADE;
  protected readonly salvando = signal(false);
  protected readonly mostrarSenha = signal(false);
  protected readonly proprio = this.usuario?.id === this.auth.usuario()?.id;

  protected readonly unidades = toSignal(
    inject(UnidadesService)
      .ativas()
      .pipe(map((p) => p.content)),
    { initialValue: [] as Unidade[] },
  );

  protected readonly form = this.fb.group({
    nome: [this.usuario?.nome ?? '', Validators.required],
    email: [this.usuario?.email ?? '', [Validators.required, Validators.email]],
    perfil: [
      { value: this.usuario?.perfil ?? ('GESTOR' as Perfil), disabled: this.proprio },
      Validators.required,
    ],
    unidadeIds: [this.usuario?.unidades.map((u) => u.id) ?? ([] as number[])],
    senha: [
      '',
      this.usuario ? [Validators.minLength(8)] : [Validators.required, Validators.minLength(8)],
    ],
  });

  constructor() {
    this.ajustarUnidades(this.form.controls.perfil.value);
    this.form.controls.perfil.valueChanges.subscribe((p) => this.ajustarUnidades(p));
  }

  private ajustarUnidades(perfil: Perfil | null): void {
    const c = this.form.controls.unidadeIds;
    if (perfil === 'SUPER_ADMIN' || perfil === 'EQUIPE_EVENTO') {
      c.clearValidators();
    } else {
      c.setValidators(Validators.required);
    }
    c.updateValueAndValidity();
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados: UsuarioRequest = {
      nome: v.nome!.trim(),
      email: v.email!.trim().toLowerCase(),
      perfil: v.perfil!,
      senha: v.senha ? v.senha : null,
      unidadeIds:
        v.perfil === 'SUPER_ADMIN' || v.perfil === 'EQUIPE_EVENTO' ? [] : (v.unidadeIds ?? []),
    };
    this.salvando.set(true);
    const req = this.usuario
      ? this.service.atualizar(this.usuario.id, dados)
      : this.service.criar(dados);
    req.subscribe({
      next: (u) => {
        this.notificacao.sucesso(this.usuario ? 'Gestor atualizado.' : 'Gestor cadastrado.');
        this.ref.close(u);
      },
      error: () => this.salvando.set(false),
    });
  }
}
