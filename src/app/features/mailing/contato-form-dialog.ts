import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  BaseLegalLgpd,
  CategoriaContato,
  Contato,
  DICA_BASE_LEGAL,
  NOME_BASE_LEGAL,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { ChipCategoria } from './chip-categoria';
import { MailingService } from './mailing.service';

export interface DadosContatoDialog {
  unidadeId: number;
  categorias: CategoriaContato[];
  contato?: Contato;
  categoriaId?: number | null;
}

const CHAVE = /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/;

@Component({
  selector: 'app-contato-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressBarModule,
    ChipCategoria,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Salvando" />
    }
    <h2 mat-dialog-title>{{ contato ? 'Editar contato' : 'Novo contato' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-contato" (ngSubmit)="salvar()" class="grade">
        <mat-form-field appearance="outline" class="largo">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" maxlength="200" />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline" class="largo">
          <mat-label>E-mail</mat-label>
          <input matInput type="email" formControlName="email" maxlength="150" />
          @if (form.controls.email.hasError('required')) {
            <mat-error>Informe o e-mail</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error>E-mail inválido</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline" class="largo">
          <mat-label>Categoria</mat-label>
          <mat-select formControlName="categoriaId">
            <mat-select-trigger>
              @if (categoriaEscolhida(); as c) {
                <app-chip-categoria [nome]="c.nome" [cor]="c.cor" />
              }
            </mat-select-trigger>
            @for (c of dados.categorias; track c.id) {
              <mat-option [value]="c.id">
                <app-chip-categoria [nome]="c.nome" [cor]="c.cor" />
              </mat-option>
            }
          </mat-select>
          <mat-hint>Cada contato pertence a uma única categoria.</mat-hint>
          @if (form.controls.categoriaId.hasError('required')) {
            <mat-error>Escolha a categoria</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Telefone</mat-label>
          <input matInput formControlName="telefone" maxlength="30" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Organização</mat-label>
          <input matInput formControlName="organizacao" maxlength="200" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Cargo</mat-label>
          <input matInput formControlName="cargo" maxlength="120" />
        </mat-form-field>
        <div class="cidade-uf">
          <mat-form-field appearance="outline">
            <mat-label>Cidade</mat-label>
            <input matInput formControlName="cidade" maxlength="120" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="uf">
            <mat-label>UF</mat-label>
            <input matInput formControlName="uf" maxlength="2" />
          </mat-form-field>
        </div>

        <fieldset class="largo extras" formArrayName="extras">
          <legend>
            Campos extras
            <mat-icon
              class="ajuda"
              [matTooltip]="dicaExtras"
              aria-label="Os campos extras viram variáveis no e-mail"
              >help_outline</mat-icon
            >
          </legend>
          @for (e of extras.controls; track e; let i = $index) {
            <div class="extra" [formGroupName]="i">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Campo</mat-label>
                <input matInput formControlName="chave" placeholder="areaDeAtuacao" />
                @if (e.controls.chave.hasError('pattern')) {
                  <mat-error>Letras, números e _</mat-error>
                }
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Valor</mat-label>
                <input matInput formControlName="valor" maxlength="500" />
              </mat-form-field>
              <button
                mat-icon-button
                type="button"
                (click)="extras.removeAt(i)"
                aria-label="Remover campo"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>
          }
          <button mat-button type="button" (click)="adicionarExtra()">
            <mat-icon>add</mat-icon> Adicionar campo
          </button>
        </fieldset>

        <fieldset class="largo lgpd">
          <legend>LGPD</legend>
          <mat-form-field appearance="outline">
            <mat-label>Base legal</mat-label>
            <mat-select formControlName="baseLegalLgpd">
              @for (b of bases; track b) {
                <mat-option [value]="b">{{ nomeBase[b] }}</mat-option>
              }
            </mat-select>
            @if (form.controls.baseLegalLgpd.value; as b) {
              <mat-hint>{{ dicaBase[b] }}</mat-hint>
            }
            @if (form.controls.baseLegalLgpd.hasError('required')) {
              <mat-error>Informe a base legal</mat-error>
            }
          </mat-form-field>
          @if (form.controls.baseLegalLgpd.value === 'CONSENTIMENTO' && !contato?.consentimentoEm) {
            <mat-checkbox formControlName="consentimentoRegistrado">
              Confirmo que o consentimento desta pessoa foi registrado
            </mat-checkbox>
          }
        </fieldset>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button type="submit" form="form-contato" [disabled]="salvando()">
        Salvar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .grade {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 12px;
      width: min(640px, 84vw);
    }
    .largo {
      grid-column: 1 / -1;
    }
    .cidade-uf {
      display: grid;
      grid-template-columns: 1fr 72px;
      gap: 12px;
    }
    fieldset {
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-md);
      padding: var(--nx-space-3) var(--nx-space-4);
      margin: var(--nx-space-2) 0;
    }
    legend {
      font-size: var(--nx-text-sm);
      font-weight: var(--nx-weight-semibold);
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 0 4px;
    }
    .ajuda {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: var(--nx-text-muted);
    }
    .extra {
      display: grid;
      grid-template-columns: 1fr 1.4fr auto;
      gap: 8px;
      align-items: center;
      margin-bottom: 8px;
    }
    .lgpd mat-form-field {
      width: 100%;
    }
    @media (max-width: 600px) {
      .grade {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class ContatoFormDialog {
  protected readonly dados = inject<DadosContatoDialog>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ContatoFormDialog>);
  private readonly service = inject(MailingService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly contato = this.dados.contato;
  protected readonly bases: BaseLegalLgpd[] = ['CONSENTIMENTO', 'LEGITIMO_INTERESSE', 'OUTRO'];
  protected readonly nomeBase = NOME_BASE_LEGAL;
  protected readonly dicaBase = DICA_BASE_LEGAL;
  protected readonly salvando = signal(false);
  protected readonly dicaExtras = 'Viram variáveis no e-mail: {{contato.nomeDoCampo}}';

  protected readonly form = this.fb.group({
    nome: [this.contato?.nome ?? '', [Validators.required, Validators.maxLength(200)]],
    email: [this.contato?.email ?? '', [Validators.required, Validators.email]],
    categoriaId: [
      this.contato?.categoriaId ?? this.dados.categoriaId ?? (null as number | null),
      Validators.required,
    ],
    telefone: [this.contato?.telefone ?? ''],
    organizacao: [this.contato?.organizacao ?? ''],
    cargo: [this.contato?.cargo ?? ''],
    cidade: [this.contato?.cidade ?? ''],
    uf: [this.contato?.uf ?? ''],
    baseLegalLgpd: [
      this.contato?.baseLegalLgpd ?? (null as BaseLegalLgpd | null),
      Validators.required,
    ],
    consentimentoRegistrado: [false],
    extras: this.fb.array(
      Object.entries(this.contato?.camposExtras ?? {}).map(([k, v]) => this.extra(k, v)),
    ),
  });

  private readonly categoriaId = signal(this.form.controls.categoriaId.value);
  protected readonly categoriaEscolhida = computed(() =>
    this.dados.categorias.find((c) => c.id === this.categoriaId()),
  );

  constructor() {
    this.form.controls.categoriaId.valueChanges.subscribe((v) => this.categoriaId.set(v));
  }

  protected get extras() {
    return this.form.controls.extras;
  }

  private extra(chave = '', valor = '') {
    return this.fb.group({
      chave: [chave, [Validators.pattern(CHAVE)]],
      valor: [valor],
    });
  }

  adicionarExtra(): void {
    this.extras.push(this.extra());
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (
      v.baseLegalLgpd === 'CONSENTIMENTO' &&
      !this.contato?.consentimentoEm &&
      !v.consentimentoRegistrado
    ) {
      this.notificacao.aviso('Confirme que o consentimento foi registrado.');
      return;
    }
    const camposExtras: Record<string, string> = {};
    for (const e of v.extras as { chave: string; valor: string }[]) {
      if (e.chave.trim()) camposExtras[e.chave.trim()] = e.valor;
    }
    const dados = {
      unidadeId: this.dados.unidadeId,
      categoriaId: v.categoriaId,
      nome: v.nome.trim(),
      email: v.email.trim(),
      telefone: v.telefone || null,
      organizacao: v.organizacao || null,
      cargo: v.cargo || null,
      cidade: v.cidade || null,
      uf: v.uf ? v.uf.toUpperCase() : null,
      pessoaId: this.contato?.pessoaId ?? null,
      camposExtras,
      baseLegalLgpd: v.baseLegalLgpd,
      consentimentoRegistrado: v.consentimentoRegistrado,
    };
    this.salvando.set(true);
    const req = this.contato
      ? this.service.atualizarContato(this.contato.id, dados)
      : this.service.criarContato(dados);
    req.subscribe({
      next: (c) => {
        this.notificacao.sucesso(this.contato ? 'Contato atualizado.' : 'Contato cadastrado.');
        this.ref.close(c);
      },
      error: () => this.salvando.set(false),
    });
  }
}
