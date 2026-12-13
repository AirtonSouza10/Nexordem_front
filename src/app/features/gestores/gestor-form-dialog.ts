import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Perfil } from '../../core/models/auth.models';
import {
  NOME_TIPO_UNIDADE,
  SistemaDisponivel,
  Unidade,
  Usuario,
  UsuarioRequest,
} from '../../core/models/cadastros.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadesService } from '../unidades/unidades.service';
import { GestoresService } from './gestores.service';

/** Sistema atual: e nele que valem as unidades. */
export const SISTEMA_GESTAO = 'GESTAO_COMISSOES_EVENTOS';

/** Perfis dentro de um sistema, com o que cada um enxerga. */
export const ROTULO_PERFIL_SISTEMA: Partial<Record<Perfil, string>> = {
  GESTOR: 'Gestor',
  PRESIDENTE_COMISSAO: 'Presidente de comissão',
  EQUIPE_EVENTO: 'Equipe de evento (só os eventos em que está na equipe)',
  MARKETING: 'Marketing (só o Mailing das suas unidades)',
};

/** Perfis do sistema atual que trabalham por unidade. */
const PERFIS_COM_UNIDADE: Perfil[] = ['GESTOR', 'PRESIDENTE_COMISSAO', 'MARKETING'];

type AcessoForm = FormGroup<{ ligado: FormControl<boolean>; perfil: FormControl<Perfil | null> }>;

/** Cria ou edita um usuario da empresa: dados, administrador, acesso aos sistemas e unidades. */
@Component({
  selector: 'app-gestor-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ usuario ? 'Editar usuário' : 'Novo usuário' }}</h2>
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

        <div class="admin">
          <mat-slide-toggle formControlName="administrador"
            >Administrador da empresa</mat-slide-toggle
          >
          <p class="ajuda">
            @if (proprio) {
              Você não pode tirar o seu próprio acesso de administrador.
            } @else {
              Gerencia os usuários e as unidades e acessa todos os sistemas liberados.
            }
          </p>
        </div>

        @if (!administrador()) {
          <fieldset class="sistemas">
            <legend>Acesso aos sistemas</legend>
            @for (s of sistemas(); track s.codigo) {
              <div class="sistema" [formGroup]="acesso(s.codigo)">
                <span class="icone" [style.background]="s.cor" aria-hidden="true">
                  <mat-icon>{{ s.icone }}</mat-icon>
                </span>
                <mat-slide-toggle formControlName="ligado" class="nome-sistema">{{
                  s.nome
                }}</mat-slide-toggle>
                @if (acesso(s.codigo).controls.ligado.value) {
                  <mat-form-field appearance="outline" class="perfil" subscriptSizing="dynamic">
                    <mat-label>Perfil</mat-label>
                    <mat-select formControlName="perfil">
                      @for (p of s.perfis; track p) {
                        <mat-option [value]="p">{{ rotuloPerfil[p] ?? p }}</mat-option>
                      }
                    </mat-select>
                    @if (acesso(s.codigo).controls.perfil.hasError('required')) {
                      <mat-error>Escolha o perfil</mat-error>
                    }
                  </mat-form-field>
                }
              </div>
            } @empty {
              <p class="ajuda">Nenhum sistema liberado para a empresa.</p>
            }
            @if (semAcesso()) {
              <p class="erro" role="alert">Dê acesso a pelo menos um sistema.</p>
            }
          </fieldset>
        }

        @if (precisaUnidades()) {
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
      min-width: min(480px, 80vw);
      padding-top: 8px;
    }
    .admin {
      margin-bottom: var(--nx-space-2);
    }
    .ajuda {
      margin: var(--nx-space-1) 0 0;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .erro {
      margin: var(--nx-space-2) 0 0;
      font-size: var(--nx-text-sm);
      color: var(--nx-error-text);
    }
    .sistemas {
      margin: 0 0 var(--nx-space-3);
      padding: var(--nx-space-3) var(--nx-space-4) var(--nx-space-4);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-md);
    }
    legend {
      padding: 0 var(--nx-space-1);
      font-weight: var(--nx-weight-semibold);
    }
    .sistema {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--nx-space-2) var(--nx-space-3);
      padding: var(--nx-space-2) 0;
    }
    .sistema + .sistema {
      border-top: 1px solid var(--nx-border);
    }
    .icone {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: var(--nx-radius-sm);
      color: #fff;
      mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
    }
    .nome-sistema {
      flex: 1 1 180px;
    }
    .perfil {
      flex: 1 1 100%;
    }
  `,
})
export class GestorFormDialog {
  protected readonly usuario = inject<Usuario | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<GestorFormDialog>);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly service = inject(GestoresService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly auth = inject(AuthService);

  protected readonly nomeTipo = NOME_TIPO_UNIDADE;
  protected readonly rotuloPerfil = ROTULO_PERFIL_SISTEMA;
  protected readonly salvando = signal(false);
  protected readonly mostrarSenha = signal(false);
  protected readonly semAcesso = signal(false);
  protected readonly proprio = this.usuario?.id === this.auth.usuario()?.id;

  protected readonly unidades = toSignal(
    inject(UnidadesService)
      .ativas()
      .pipe(map((p) => p.content)),
    { initialValue: [] as Unidade[] },
  );

  protected readonly sistemas = signal<SistemaDisponivel[]>([]);

  protected readonly form = this.fb.group({
    nome: [this.usuario?.nome ?? '', Validators.required],
    email: [this.usuario?.email ?? '', [Validators.required, Validators.email]],
    administrador: [{ value: this.ehAdministrador(), disabled: this.proprio }],
    acessos: this.fb.record<AcessoForm>({}),
    unidadeIds: [this.usuario?.unidades.map((u) => u.id) ?? ([] as number[])],
    senha: [
      '',
      this.usuario ? [Validators.minLength(8)] : [Validators.required, Validators.minLength(8)],
    ],
  });

  /** Valor do formulario como sinal, para recalcular a secao de unidades. */
  private readonly valor = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  protected readonly administrador = computed(
    () => this.valor().administrador ?? this.form.controls.administrador.value,
  );

  /** Perfil no sistema atual (decide as unidades); nulo sem acesso a ele. */
  private readonly perfilGestao = computed<Perfil | null>(() => {
    if (this.administrador()) return 'SUPER_ADMIN';
    const a = this.valor().acessos?.[SISTEMA_GESTAO];
    return a?.ligado ? (a.perfil ?? null) : null;
  });

  protected readonly precisaUnidades = computed(() => {
    const p = this.perfilGestao();
    return !!p && PERFIS_COM_UNIDADE.includes(p);
  });

  constructor() {
    this.service.sistemasDisponiveis().subscribe((lista) => {
      for (const s of lista) {
        const atual = this.usuario?.acessos?.find((a) => a.sistema === s.codigo);
        const perfil =
          atual && s.perfis.includes(atual.perfil)
            ? atual.perfil
            : !this.usuario?.acessos && s.codigo === SISTEMA_GESTAO
              ? this.perfilLegado(s)
              : null;
        const ligado = atual ? atual.ativo : !this.usuario && lista.length === 1;
        const g: AcessoForm = this.fb.group({
          ligado: [ligado],
          perfil: [perfil ?? (ligado ? s.perfis[0] : null)],
        });
        g.controls.ligado.valueChanges.subscribe((on) => {
          const c = g.controls.perfil;
          c.setValidators(on ? Validators.required : null);
          if (on && !c.value) c.setValue(s.perfis[0] ?? null);
          c.updateValueAndValidity();
          this.semAcesso.set(false);
        });
        if (ligado) g.controls.perfil.setValidators(Validators.required);
        this.form.controls.acessos.addControl(s.codigo, g);
      }
      this.sistemas.set(lista);
    });
  }

  protected acesso(codigo: string): AcessoForm {
    return this.form.controls.acessos.controls[codigo];
  }

  /** Usuario de antes do hub (sem acessos na resposta): o perfil unico vale para o sistema atual. */
  private perfilLegado(s: SistemaDisponivel): Perfil | null {
    const p = this.usuario?.perfil;
    return p && s.perfis.includes(p) ? p : null;
  }

  private ehAdministrador(): boolean {
    return this.usuario
      ? (this.usuario.administrador ?? this.usuario.perfil === 'SUPER_ADMIN')
      : false;
  }

  salvar(): void {
    const unidades = this.form.controls.unidadeIds;
    unidades.setValidators(this.precisaUnidades() ? Validators.required : null);
    unidades.updateValueAndValidity();
    const v = this.form.getRawValue();
    const acessos = Object.entries(v.acessos)
      .filter(([, a]) => a.ligado && a.perfil)
      .map(([sistema, a]) => ({ sistema, perfil: a.perfil as Perfil }));
    this.semAcesso.set(!v.administrador && acessos.length === 0);
    if (this.form.invalid || this.semAcesso()) {
      this.form.markAllAsTouched();
      return;
    }
    const dados: UsuarioRequest = {
      nome: v.nome.trim(),
      email: v.email.trim().toLowerCase(),
      senha: v.senha ? v.senha : null,
      administrador: v.administrador,
      acessos: v.administrador ? [] : acessos,
      unidadeIds: this.precisaUnidades() ? v.unidadeIds : [],
    };
    this.salvando.set(true);
    const req = this.usuario
      ? this.service.atualizar(this.usuario.id, dados)
      : this.service.criar(dados);
    req.subscribe({
      next: (u) => {
        this.notificacao.sucesso(this.usuario ? 'Usuário atualizado.' : 'Usuário cadastrado.');
        this.ref.close(u);
      },
      error: () => this.salvando.set(false),
    });
  }
}
