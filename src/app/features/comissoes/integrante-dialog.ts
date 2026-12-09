import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { debounceTime, filter, map, of, startWith, switchMap } from 'rxjs';
import {
  Cargo,
  Comissao,
  NOME_CARGO,
  NOME_STATUS_CONTATO,
  PessoaResumo,
  StatusContato,
  TipoPessoa,
  Vinculo,
} from '../../core/models/comissoes.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { PessoaFormDialog } from '../pessoas/pessoa-form-dialog';
import { PessoasService } from '../pessoas/pessoas.service';
import { TiposPessoaService } from '../tipos-pessoa/tipos-pessoa.service';
import { ComissoesService } from './comissoes.service';

export interface DadosIntegrante {
  comissao: Comissao;
  vinculo?: Vinculo | null;
  cargosOcupados: Cargo[];
  cargoSugerido?: Cargo;
}

@Component({
  selector: 'app-integrante-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: './integrante-dialog.html',
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: min(500px, 82vw);
      padding-top: 8px;
    }
    .pessoa {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      margin-bottom: 12px;
      border-radius: 12px;
      background: var(--mat-sys-surface-container);
    }
    .pessoa div {
      flex: 1;
    }
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .nova {
      align-self: flex-start;
      margin-bottom: 8px;
    }
  `,
})
export class IntegranteDialog {
  protected readonly dados = inject<DadosIntegrante>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<IntegranteDialog>);
  private readonly dialog = inject(MatDialog);
  private readonly service = inject(ComissoesService);
  private readonly pessoas = inject(PessoasService);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeCargo = NOME_CARGO;
  protected readonly tipos = inject(TiposPessoaService);
  protected readonly nomeContato = NOME_STATUS_CONTATO;
  protected readonly statusContato = Object.keys(NOME_STATUS_CONTATO) as StatusContato[];
  protected readonly edicao = !!this.dados.vinculo;
  protected readonly salvando = signal(false);

  protected readonly pessoa = signal<{
    id: number;
    nome: string;
    tipo: TipoPessoa;
    doc: string;
  } | null>(
    this.dados.vinculo
      ? {
          id: this.dados.vinculo.pessoaId,
          nome: this.dados.vinculo.pessoaNome,
          tipo: this.dados.vinculo.pessoaTipo,
          doc: this.documento(this.dados.vinculo),
        }
      : null,
  );

  protected readonly busca = new FormControl<string | PessoaResumo>('');
  protected readonly sugestoes = toSignal(
    this.busca.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      map((v) => (typeof v === 'string' ? v.trim() : '')),
      switchMap((t) =>
        t.length < 2
          ? of([] as PessoaResumo[])
          : this.pessoas.listar({ termo: t, ativo: true, size: 10 }).pipe(map((p) => p.content)),
      ),
    ),
    { initialValue: [] as PessoaResumo[] },
  );

  protected readonly form = inject(FormBuilder).group({
    cargo: [
      this.dados.vinculo?.cargo ?? this.dados.cargoSugerido ?? (null as Cargo | null),
      Validators.required,
    ],
    statusContato: [this.dados.vinculo?.statusContato ?? ('SEM_MARCACAO' as StatusContato)],
    observacoes: [this.dados.vinculo?.observacoes ?? ''],
  });

  /** Cargos possiveis para o tipo da pessoa, sem os cargos de diretoria ja ocupados. */
  protected readonly cargos = computed(() => {
    const p = this.pessoa();
    if (!p) return [] as Cargo[];
    const ocupados = new Set(
      this.dados.cargosOcupados.filter((c) => c !== this.dados.vinculo?.cargo),
    );
    return this.tipos.cargos(p.tipo).filter((c) => !ocupados.has(c));
  });

  constructor() {
    this.busca.valueChanges
      .pipe(
        filter((v): v is PessoaResumo => typeof v === 'object' && v !== null),
        takeUntilDestroyed(),
      )
      .subscribe((p) => this.escolher(p));
  }

  exibir = (p: PessoaResumo | string | null): string =>
    p && typeof p === 'object' ? p.nomeCompleto : (p ?? '');

  documento(p: { oabNumero: string | null; oabUf: string; cpfMascarado: string | null }): string {
    return [
      p.oabNumero ? `OAB ${p.oabNumero}/${p.oabUf}` : null,
      p.cpfMascarado ? `CPF ${p.cpfMascarado}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
  }

  escolher(p: PessoaResumo): void {
    this.pessoa.set({ id: p.id, nome: p.nomeCompleto, tipo: p.tipo, doc: this.documento(p) });
    const permitidos = this.cargos();
    const atual = this.form.controls.cargo.value;
    if (!atual || !permitidos.includes(atual)) {
      this.form.controls.cargo.setValue(permitidos.length === 1 ? permitidos[0] : null);
    }
  }

  trocarPessoa(): void {
    this.pessoa.set(null);
    this.busca.setValue('');
  }

  cadastrarPessoa(): void {
    const sugerido = this.dados.cargoSugerido;
    const tipo: TipoPessoa | undefined = this.tipos.porCargo(sugerido);
    this.dialog
      .open(PessoaFormDialog, { data: { tipoSugerido: tipo } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((p: PessoaResumo) => this.escolher(p));
  }

  salvar(): void {
    const p = this.pessoa();
    if (!p || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const corpo = {
      cargo: v.cargo!,
      statusContato: v.statusContato,
      observacoes: v.observacoes?.trim() || null,
    };
    this.salvando.set(true);
    const req = this.dados.vinculo
      ? this.service.atualizarVinculo(this.dados.vinculo.id, corpo)
      : this.service.adicionarIntegrante(this.dados.comissao.id, { pessoaId: p.id, ...corpo });
    req.subscribe({
      next: (r) => {
        this.notificacao.sucesso(
          this.dados.vinculo ? 'Integrante atualizado.' : 'Integrante adicionado.',
        );
        this.ref.close(r);
      },
      error: () => this.salvando.set(false),
    });
  }
}
