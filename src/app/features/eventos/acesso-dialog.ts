import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { debounceTime, filter, map, startWith, switchMap } from 'rxjs';
import { NOME_PERFIL } from '../../core/models/cadastros.models';
import { MembroEquipe, NOME_FUNCAO, UsuarioOpcao } from '../../core/models/eventos.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EventosService } from './eventos.service';

export interface DadosAcesso {
  eventoId: number;
  membro: MembroEquipe;
}

/** Liga um usuario do sistema ao organizador/check-in, ou cria um usuario so para eventos. */
@Component({
  selector: 'app-acesso-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" />
    }
    <h2 mat-dialog-title>Acesso ao sistema</h2>
    <mat-dialog-content>
      <div class="form">
        <p>
          <strong>{{ dados.membro.pessoaNome }}</strong> ({{ nomeFuncao[dados.membro.funcao] }})
          @if (dados.membro.funcao === 'ORGANIZADOR') {
            poderá gerenciar inscrições, presença, certificados e e-mails deste evento.
          } @else {
            poderá fazer o check-in dos participantes deste evento.
          }
        </p>
        @if (dados.membro.usuarioEmail) {
          <p class="atual">
            <mat-icon>key</mat-icon> Acesso atual: {{ dados.membro.usuarioNome }} ({{
              dados.membro.usuarioEmail
            }})
          </p>
        }
        <mat-button-toggle-group [formControl]="modo" class="modo">
          <mat-button-toggle value="novo">Criar acesso</mat-button-toggle>
          <mat-button-toggle value="existente">Usar usuário existente</mat-button-toggle>
        </mat-button-toggle-group>

        @if (modo.value === 'novo') {
          <form [formGroup]="novo" class="form">
            <mat-form-field appearance="outline">
              <mat-label>E-mail de login</mat-label>
              <input matInput formControlName="email" type="email" />
              @if (novo.controls.email.invalid) {
                <mat-error>Informe um e-mail válido</mat-error>
              }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Senha inicial</mat-label>
              <input matInput formControlName="senha" type="password" autocomplete="new-password" />
              <mat-hint
                >Mínimo de 8 caracteres. Passe a senha à pessoa por um canal seguro.</mat-hint
              >
              @if (novo.controls.senha.invalid) {
                <mat-error>Mínimo de 8 caracteres</mat-error>
              }
            </mat-form-field>
          </form>
        } @else {
          <mat-form-field appearance="outline">
            <mat-label>Buscar usuário por nome ou e-mail</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [formControl]="busca" [matAutocomplete]="auto" />
            <mat-autocomplete #auto="matAutocomplete" [displayWith]="exibir">
              @for (u of usuarios(); track u.id) {
                <mat-option [value]="u">
                  <div>{{ u.nome }}</div>
                  <small class="secundario">{{ u.email }} · {{ nomePerfil[u.perfil] }}</small>
                </mat-option>
              }
            </mat-autocomplete>
          </mat-form-field>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (dados.membro.usuarioId) {
        <button mat-button type="button" class="remover" (click)="enviar(null, null, null)">
          Remover acesso
        </button>
      }
      <span class="espaco"></span>
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="button" (click)="salvar()" [disabled]="salvando()">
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
    }
    .modo {
      margin: 8px 0 16px;
      align-self: flex-start;
      flex-wrap: wrap;
    }
    .atual {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--mat-sys-on-surface-variant);
    }
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .espaco {
      flex: 1;
    }
    .remover {
      color: var(--mat-sys-error);
    }
  `,
})
export class AcessoDialog {
  protected readonly dados = inject<DadosAcesso>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<AcessoDialog>);
  private readonly service = inject(EventosService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly nomeFuncao = NOME_FUNCAO;
  protected readonly nomePerfil = NOME_PERFIL;
  protected readonly salvando = signal(false);

  protected readonly modo = new FormControl<'novo' | 'existente'>('novo', { nonNullable: true });
  protected readonly novo = inject(FormBuilder).group({
    email: [this.dados.membro.email ?? '', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(8)]],
  });
  protected readonly busca = new FormControl<string | UsuarioOpcao>('');
  protected readonly escolhido = signal<UsuarioOpcao | null>(null);
  protected readonly usuarios = toSignal(
    this.busca.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      map((v) => (typeof v === 'string' ? v.trim() : '')),
      switchMap((t) => this.service.usuariosDisponiveis(this.dados.eventoId, t)),
    ),
    { initialValue: [] as UsuarioOpcao[] },
  );

  constructor() {
    this.busca.valueChanges
      .pipe(
        filter((v): v is UsuarioOpcao => typeof v === 'object' && v !== null),
        takeUntilDestroyed(),
      )
      .subscribe((u) => this.escolhido.set(u));
  }

  exibir = (u: UsuarioOpcao | string | null): string =>
    u && typeof u === 'object' ? `${u.nome} (${u.email})` : (u ?? '');

  salvar(): void {
    if (this.modo.value === 'novo') {
      if (this.novo.invalid) {
        this.novo.markAllAsTouched();
        return;
      }
      const v = this.novo.getRawValue();
      this.enviar(null, v.email!.trim(), v.senha!);
    } else {
      const u = this.escolhido();
      if (!u) return;
      this.enviar(u.id, null, null);
    }
  }

  enviar(usuarioId: number | null, email: string | null, senha: string | null): void {
    this.salvando.set(true);
    this.service
      .definirAcesso(this.dados.eventoId, this.dados.membro.id, { usuarioId, email, senha })
      .subscribe({
        next: (m) => {
          this.notificacao.sucesso(m.usuarioId ? 'Acesso definido.' : 'Acesso removido.');
          this.ref.close(m);
        },
        error: () => this.salvando.set(false),
      });
  }
}
