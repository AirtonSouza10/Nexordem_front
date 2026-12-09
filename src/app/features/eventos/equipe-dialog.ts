import { Component, inject, signal } from '@angular/core';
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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import {
  catchError,
  combineLatest,
  debounceTime,
  filter,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import { PessoaResumo } from '../../core/models/comissoes.models';
import {
  EquipeRequest,
  Evento,
  FuncaoEquipe,
  MembroEquipe,
  NOME_FUNCAO,
  SessaoEvento,
} from '../../core/models/eventos.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { PessoaFormDialog } from '../pessoas/pessoa-form-dialog';
import { PessoasService } from '../pessoas/pessoas.service';
import { EventosService } from './eventos.service';

export interface DadosEquipe {
  evento: Evento;
  sessoes: SessaoEvento[];
  membro: MembroEquipe | null;
  funcaoSugerida?: FuncaoEquipe;
}

interface PessoaEscolhida {
  id: number;
  nome: string;
  doc: string;
}

/** Adiciona alguem a equipe reaproveitando o cadastro de pessoas (busca por nome, CPF ou OAB). */
@Component({
  selector: 'app-equipe-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ dados.membro ? 'Editar integrante' : 'Adicionar à equipe' }}</h2>
    <mat-dialog-content>
      <div class="form">
        @if (pessoa(); as p) {
          <div class="pessoa">
            <mat-icon>person</mat-icon>
            <div>
              <strong>{{ p.nome }}</strong>
              <div class="secundario">{{ p.doc }}</div>
            </div>
            @if (!dados.membro) {
              <button mat-button type="button" (click)="trocar()">Trocar</button>
            }
          </div>
        } @else {
          <mat-form-field appearance="outline">
            <mat-label>Buscar pessoa por nome, CPF ou OAB</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [formControl]="busca" [matAutocomplete]="auto" />
            <mat-autocomplete #auto="matAutocomplete" [displayWith]="exibir">
              @for (s of sugestoes(); track s.id) {
                <mat-option [value]="s">
                  <div>{{ s.nomeCompleto }}</div>
                  <small class="secundario"
                    >{{ s.tipoNome }}{{ documento(s) ? ' · ' + documento(s) : '' }}</small
                  >
                </mat-option>
              }
            </mat-autocomplete>
            <mat-hint>CPF completo ou número da OAB acham pessoas de qualquer unidade</mat-hint>
          </mat-form-field>
          <button mat-stroked-button type="button" class="nova" (click)="cadastrar()">
            <mat-icon>person_add</mat-icon> Cadastrar nova pessoa
          </button>
        }

        <form [formGroup]="form" id="form-equipe" (ngSubmit)="salvar()" class="form">
          <div class="linha">
            <mat-form-field appearance="outline">
              <mat-label>Função</mat-label>
              <mat-select formControlName="funcao">
                @for (f of funcoes; track f) {
                  <mat-option [value]="f">{{ nomeFuncao[f] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            @if (form.controls.funcao.value === 'OUTRO') {
              <mat-form-field appearance="outline">
                <mat-label>Qual função?</mat-label>
                <input matInput formControlName="funcaoDescricao" maxlength="100" />
                @if (form.controls.funcaoDescricao.hasError('required')) {
                  <mat-error>Descreva a função</mat-error>
                }
              </mat-form-field>
            }
          </div>
          @if (dados.sessoes.length) {
            <mat-form-field appearance="outline">
              <mat-label>Sessão</mat-label>
              <mat-select formControlName="sessaoId">
                <mat-option [value]="null">Evento todo</mat-option>
                @for (s of dados.sessoes; track s.id) {
                  <mat-option [value]="s.id">{{ s.titulo }}</mat-option>
                }
              </mat-select>
              <mat-hint>Para palestrante de um painel ou aula específica</mat-hint>
            </mat-form-field>
          }
          <mat-form-field appearance="outline">
            <mat-label>Minicurrículo</mat-label>
            <textarea matInput formControlName="miniCurriculo" rows="4" maxlength="5000"></textarea>
          </mat-form-field>
          <mat-slide-toggle formControlName="exibirNaPaginaPublica"
            >Mostrar na página pública do evento</mat-slide-toggle
          >
        </form>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-equipe" [disabled]="salvando() || !pessoa()">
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
    .pessoa {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      margin-bottom: 12px;
      border-radius: 12px;
      background: var(--nx-surface-muted);
    }
    .pessoa div {
      flex: 1;
    }
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--nx-text-muted);
    }
    .nova {
      align-self: flex-start;
      margin-bottom: 8px;
    }
  `,
})
export class EquipeDialog {
  protected readonly dados = inject<DadosEquipe>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EquipeDialog>);
  private readonly dialog = inject(MatDialog);
  private readonly service = inject(EventosService);
  private readonly pessoas = inject(PessoasService);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeFuncao = NOME_FUNCAO;
  protected readonly funcoes = Object.keys(NOME_FUNCAO) as FuncaoEquipe[];
  protected readonly salvando = signal(false);

  private readonly m = this.dados.membro;
  protected readonly pessoa = signal<PessoaEscolhida | null>(
    this.m
      ? {
          id: this.m.pessoaId,
          nome: this.m.pessoaNome,
          doc: [this.m.pessoaTipoNome, this.documento(this.m)].filter(Boolean).join(' · '),
        }
      : null,
  );

  protected readonly busca = new FormControl<string | PessoaResumo>('');
  protected readonly sugestoes = toSignal(
    this.busca.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      map((v) => (typeof v === 'string' ? v.trim() : '')),
      switchMap((t) => {
        if (t.length < 2) return of([] as PessoaResumo[]);
        const digitos = t.replace(/\D/g, '');
        const porNome = this.pessoas
          .listar({ termo: t, ativo: true, size: 10 })
          .pipe(map((p) => p.content));
        // documento exato procura em todo o cadastro (palestrantes de outras unidades)
        const porDoc =
          digitos.length === 11
            ? this.pessoas.porDocumento({ cpf: digitos })
            : digitos.length >= 3 && digitos === t.replace(/[.\-/\s]/g, '')
              ? this.pessoas.porDocumento({ oabNumero: digitos })
              : of(null);
        return combineLatest([porNome, porDoc.pipe(catchError(() => of(null)))]).pipe(
          map(([lista, exata]) =>
            exata && !lista.some((p) => p.id === exata.id) ? [exata, ...lista] : lista,
          ),
        );
      }),
    ),
    { initialValue: [] as PessoaResumo[] },
  );

  protected readonly form = inject(FormBuilder).group({
    funcao: [
      this.m?.funcao ?? this.dados.funcaoSugerida ?? ('PALESTRANTE' as FuncaoEquipe),
      Validators.required,
    ],
    funcaoDescricao: [this.m?.funcaoDescricao ?? ''],
    sessaoId: [this.m?.sessaoId ?? (null as number | null)],
    miniCurriculo: [this.m?.miniCurriculo ?? ''],
    exibirNaPaginaPublica: [this.m?.exibirNaPaginaPublica ?? true],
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
    this.pessoa.set({
      id: p.id,
      nome: p.nomeCompleto,
      doc: [p.tipoNome, this.documento(p)].filter(Boolean).join(' · '),
    });
  }

  trocar(): void {
    this.pessoa.set(null);
    this.busca.setValue('');
  }

  cadastrar(): void {
    this.dialog
      .open(PessoaFormDialog, { data: { tipoSugerido: 'ADVOGADO' } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((p: PessoaResumo) => this.escolher(p));
  }

  salvar(): void {
    const p = this.pessoa();
    const v = this.form.getRawValue();
    if (v.funcao === 'OUTRO' && !v.funcaoDescricao?.trim()) {
      this.form.controls.funcaoDescricao.setErrors({ required: true });
    }
    if (!p || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const corpo: EquipeRequest = {
      pessoaId: p.id,
      funcao: v.funcao!,
      funcaoDescricao: v.funcao === 'OUTRO' ? v.funcaoDescricao!.trim() : null,
      sessaoId: v.sessaoId,
      miniCurriculo: v.miniCurriculo?.trim() || null,
      exibirNaPaginaPublica: !!v.exibirNaPaginaPublica,
      ordem: this.m?.ordem ?? null,
    };
    this.salvando.set(true);
    const id = this.dados.evento.id;
    const req = this.m
      ? this.service.atualizarEquipe(id, this.m.id, corpo)
      : this.service.adicionarEquipe(id, corpo);
    req.subscribe({
      next: (r) => {
        this.notificacao.sucesso(
          this.m ? 'Integrante atualizado.' : 'Integrante adicionado à equipe.',
        );
        this.ref.close(r);
      },
      error: () => this.salvando.set(false),
    });
  }
}
