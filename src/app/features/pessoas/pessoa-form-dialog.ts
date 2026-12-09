import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { debounceTime, distinctUntilChanged, filter, switchMap } from 'rxjs';
import {
  Pessoa,
  PessoaRequest,
  PessoaResumo,
  TipoPessoa,
} from '../../core/models/comissoes.models';
import { cpfValido, somenteDigitos } from '../../shared/formatos';
import { MascaraDirective } from '../../shared/mascara.directive';
import { NotificacaoService } from '../../shared/notificacao.service';
import { validadorCpf } from '../../shared/validadores';
import { PessoasService } from './pessoas.service';
import { TiposPessoaService } from '../tipos-pessoa/tipos-pessoa.service';

const TIPO_PADRAO = 'ADVOGADO';

export interface DadosPessoaForm {
  pessoa?: Pessoa | null;
  tipoSugerido?: TipoPessoa;
}

/** Resultado: a pessoa salva (ou uma ja existente que o usuario escolheu usar). */
export type ResultadoPessoaForm = PessoaResumo;

@Component({
  selector: 'app-pessoa-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MascaraDirective,
  ],
  templateUrl: './pessoa-form-dialog.html',
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(520px, 82vw);
      padding-top: 8px;
    }
    mat-dialog-content {
      overflow-x: hidden;
    }
    .linha {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .linha > * {
      flex: 1 1 180px;
    }
    .uf {
      flex: 0 0 90px !important;
    }
    .existente {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      padding: 12px;
      margin-bottom: 12px;
      border-radius: 12px;
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
    .existente span {
      flex: 1;
    }
  `,
})
export class PessoaFormDialog {
  private readonly dados = inject<DadosPessoaForm>(MAT_DIALOG_DATA);
  protected readonly pessoa = this.dados.pessoa ?? null;
  private readonly ref = inject(MatDialogRef<PessoaFormDialog, ResultadoPessoaForm>);
  private readonly service = inject(PessoasService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly tipos = inject(TiposPessoaService);

  protected readonly salvando = signal(false);
  protected readonly existente = signal<PessoaResumo | null>(null);

  protected readonly form = inject(FormBuilder).group({
    nomeCompleto: [this.pessoa?.nomeCompleto ?? '', Validators.required],
    tipo: [
      this.pessoa?.tipo ?? this.dados.tipoSugerido ?? (TIPO_PADRAO as TipoPessoa),
      Validators.required,
    ],
    cpf: [this.pessoa?.cpf ?? '', validadorCpf],
    oabNumero: [this.pessoa?.oabNumero ?? '', Validators.pattern(/^[0-9A-Za-z]*$/)],
    oabUf: [this.pessoa?.oabUf ?? 'DF', Validators.pattern(/^[A-Za-z]{2}$/)],
    licenciadoOab: [this.pessoa?.licenciadoOab ?? false],
    email: [this.pessoa?.email ?? '', Validators.email],
    telefone: [this.pessoa?.telefone ?? ''],
    instituicaoEnsino: [this.pessoa?.instituicaoEnsino ?? ''],
  });

  constructor() {
    // Ao digitar um CPF valido (ou OAB), verifica se a pessoa ja esta cadastrada
    if (!this.pessoa) {
      this.form.valueChanges
        .pipe(
          debounceTime(400),
          distinctUntilChanged(
            (a, b) => a.cpf === b.cpf && a.oabNumero === b.oabNumero && a.oabUf === b.oabUf,
          ),
          filter((v) => cpfValido(v.cpf) || !!v.oabNumero?.trim()),
          switchMap((v) =>
            cpfValido(v.cpf)
              ? this.service.porDocumento({ cpf: somenteDigitos(v.cpf) })
              : this.service.porDocumento({ oabNumero: v.oabNumero!.trim(), oabUf: v.oabUf }),
          ),
          takeUntilDestroyed(),
        )
        .subscribe((p) => this.existente.set(p));
    }
  }

  usarExistente(): void {
    this.ref.close(this.existente()!);
  }

  salvar(): void {
    const v = this.form.getRawValue();
    const cpf = somenteDigitos(v.cpf);
    const oab = v.oabNumero?.trim() ?? '';
    if (!cpf && !(this.tipos.exigeOab(v.tipo) && oab)) {
      this.form.controls.cpf.setErrors({ obrigatorio: true });
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const dados: PessoaRequest = {
      nomeCompleto: v.nomeCompleto!.trim(),
      tipo: v.tipo!,
      cpf: cpf || null,
      oabNumero: oab || null,
      oabUf: v.oabUf?.toUpperCase() || 'DF',
      licenciadoOab: !!v.licenciadoOab,
      email: v.email?.trim() || null,
      telefone: somenteDigitos(v.telefone) || null,
      instituicaoEnsino: this.tipos.estudante(v.tipo) ? v.instituicaoEnsino?.trim() || null : null,
    };
    this.salvando.set(true);
    const req = this.pessoa
      ? this.service.atualizar(this.pessoa.id, dados)
      : this.service.criar(dados);
    req.subscribe({
      next: (p) => {
        this.notificacao.sucesso(this.pessoa ? 'Cadastro atualizado.' : 'Pessoa cadastrada.');
        this.ref.close({
          id: p.id,
          nomeCompleto: p.nomeCompleto,
          cpfMascarado: null,
          oabNumero: p.oabNumero,
          oabUf: p.oabUf,
          tipo: p.tipo,
          licenciadoOab: p.licenciadoOab,
          email: p.email,
          telefone: p.telefone,
          ativo: p.ativo,
        });
      },
      error: () => this.salvando.set(false),
    });
  }
}
