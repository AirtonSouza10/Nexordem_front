import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { TipoPessoa, TipoPessoaInfo } from '../../core/models/comissoes.models';
import { ComissaoPublica } from '../../core/models/inscricoes.models';
import { somenteDigitos } from '../../shared/formatos';
import { MascaraDirective } from '../../shared/mascara.directive';
import { validadorCpf } from '../../shared/validadores';
import { LogoPublico } from '../agenda/logo-publico';
import { InscricoesService } from '../inscricoes/inscricoes.service';

/** Formulario publico (sem login) de inscricao em comissoes. */
@Component({
  selector: 'app-inscricao-publica',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MascaraDirective,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    LogoPublico,
  ],
  templateUrl: './inscricao-publica.html',
  styleUrl: './inscricao-publica.scss',
})
export class InscricaoPublica {
  private readonly service = inject(InscricoesService);

  protected readonly unidades = toSignal(this.service.unidadesPublicas(), { initialValue: [] });
  protected readonly comissoes = signal<ComissaoPublica[]>([]);
  protected readonly tipos = signal<TipoPessoaInfo[]>([]);
  protected readonly enviando = signal(false);
  protected readonly recebida = signal<string | null>(null);
  protected readonly maxComissoes = 3;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    unidadeId: [null as number | null, Validators.required],
    comissaoIds: [[] as number[], [Validators.required, Validators.minLength(1)]],
    tipo: ['ADVOGADO' as TipoPessoa, Validators.required],
    nomeCompleto: ['', [Validators.required, Validators.maxLength(200)]],
    cpf: ['', [Validators.required, validadorCpf]],
    oabNumero: ['', Validators.pattern(/^[0-9.\-]{1,20}$/)],
    oabUf: ['DF', Validators.pattern(/^[A-Za-z]{2}$/)],
    licenciadoOab: [false],
    instituicaoEnsino: ['', Validators.maxLength(200)],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telefone: ['', [Validators.required, Validators.minLength(14)]],
    consentimento: [false, Validators.requiredTrue],
    site: [''],
  });

  /** Logo do topo acompanha a unidade escolhida (sem escolha, o logo geral do cliente). */
  protected readonly unidadeDoLogo = toSignal(this.form.controls.unidadeId.valueChanges, {
    initialValue: null,
  });

  constructor() {
    this.form.controls.unidadeId.valueChanges.subscribe((id) => {
      this.form.controls.comissaoIds.setValue([]);
      this.comissoes.set([]);
      if (id) this.service.comissoesPublicas(id).subscribe((c) => this.comissoes.set(c));
    });
    this.form.controls.tipo.valueChanges.subscribe((tipo) => this.ajustarOab(tipo));
    this.service.tiposPublicos().subscribe((t) => {
      this.tipos.set(t);
      if (!t.some((x) => x.codigo === this.form.controls.tipo.value) && t.length) {
        this.form.controls.tipo.setValue(t[0].codigo);
      }
      this.ajustarOab(this.form.controls.tipo.value);
    });
  }

  protected info(codigo: TipoPessoa): TipoPessoaInfo | undefined {
    return this.tipos().find((t) => t.codigo === codigo);
  }

  protected exigeOab(codigo: TipoPessoa): boolean {
    return !!this.info(codigo)?.exigeOab;
  }

  protected cargoPadrao(codigo: TipoPessoa): string | undefined {
    return this.info(codigo)?.cargoPadrao;
  }

  private ajustarOab(tipo: TipoPessoa): void {
    const oab = this.form.controls.oabNumero;
    oab.setValidators(
      this.exigeOab(tipo)
        ? [Validators.required, Validators.pattern(/^[0-9.\-]{1,20}$/)]
        : Validators.pattern(/^[0-9.\-]{1,20}$/),
    );
    oab.updateValueAndValidity();
  }

  /** Limita a escolha a poucas comissoes, para manter as inscricoes realistas. */
  podeEscolher(id: number): boolean {
    const atuais = this.form.controls.comissaoIds.value;
    return atuais.includes(id) || atuais.length < this.maxComissoes;
  }

  enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.service
      .inscrever({
        ...v,
        unidadeId: v.unidadeId!,
        cpf: somenteDigitos(v.cpf),
        telefone: somenteDigitos(v.telefone),
        oabNumero: this.exigeOab(v.tipo) || v.licenciadoOab ? v.oabNumero || null : null,
        oabUf: v.oabUf || 'DF',
        instituicaoEnsino:
          this.cargoPadrao(v.tipo) === 'ESTUDANTE' ? v.instituicaoEnsino || null : null,
      })
      .subscribe({
        next: (r) => {
          this.enviando.set(false);
          this.recebida.set(r.mensagem);
        },
        error: () => this.enviando.set(false),
      });
  }

  novaInscricao(): void {
    this.form.reset({ tipo: this.tipos()[0]?.codigo ?? 'ADVOGADO', oabUf: 'DF', comissaoIds: [] });
    this.recebida.set(null);
  }
}
