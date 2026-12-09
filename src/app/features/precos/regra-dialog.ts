import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Comissao } from '../../core/models/comissoes.models';
import {
  CriterioDesconto,
  NOME_CRITERIO,
  NOME_TIPO_DESCONTO,
  RegraDesconto,
  RegraRequest,
  TipoDesconto,
} from '../../core/models/eventos.models';
import { cpfValido, formatarCpf, paraInputDataHora, somenteDigitos } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { ComissoesService } from '../comissoes/comissoes.service';
import { EventosService } from '../eventos/eventos.service';
import { PrecosService } from './precos.service';

export interface DadosRegra {
  regra: RegraDesconto | null;
  /** Regra de um evento (eventoId e unidadeId do evento) ou desconto padrao (eventoId nulo). */
  eventoId: number | null;
  unidadeId: number | null;
}

const AJUDA_CRITERIO: Record<CriterioDesconto, string> = {
  CATEGORIA: 'Vale para quem se inscreve na categoria escolhida.',
  CUPOM: 'Vale para quem digitar o código na inscrição.',
  MEMBRO_COMISSAO: 'Vale para integrantes aprovados de comissões da unidade do evento.',
  LISTA_CPF: 'Vale só para os CPFs informados (convidados, parceiros...).',
  PRIMEIROS_N: 'Vale para as N primeiras inscrições confirmadas.',
};

@Component({
  selector: 'app-regra-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatProgressBarModule,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>{{ r ? 'Editar desconto' : 'Novo desconto' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-regra" (ngSubmit)="salvar()" class="form">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input
            matInput
            formControlName="nome"
            maxlength="120"
            placeholder="Ex.: Estudantes com 50%"
          />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome</mat-error>
          }
        </mat-form-field>

        @if (modelo) {
          <mat-form-field appearance="outline">
            <mat-label>Disponível para</mat-label>
            <mat-select formControlName="unidadeId">
              @if (superAdmin) {
                <mat-option [value]="null">Todas as unidades</mat-option>
              }
              @for (u of unidades(); track u.id) {
                <mat-option [value]="u.id">{{ u.nome }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }

        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Tipo</mat-label>
            <mat-select formControlName="tipo">
              @for (t of tipos; track t) {
                <mat-option [value]="t">{{ nomeTipo[t] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          @if (tipo() !== 'ISENCAO') {
            <mat-form-field appearance="outline">
              <mat-label>{{ tipo() === 'PERCENTUAL' ? 'Percentual (%)' : 'Valor (R$)' }}</mat-label>
              <input matInput type="number" min="0.01" step="0.01" formControlName="valor" />
              @if (form.controls.valor.invalid) {
                <mat-error>{{
                  tipo() === 'PERCENTUAL' ? 'De 0,01 a 100' : 'Informe o valor'
                }}</mat-error>
              }
            </mat-form-field>
          }
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Quem recebe</mat-label>
          <mat-select formControlName="criterio">
            @for (c of criterios; track c) {
              <mat-option [value]="c">{{ nomeCriterio[c] }}</mat-option>
            }
          </mat-select>
          <mat-hint>{{ ajuda[criterio() ?? 'CATEGORIA'] }}</mat-hint>
        </mat-form-field>

        @switch (criterio()) {
          @case ('CATEGORIA') {
            <mat-form-field appearance="outline">
              <mat-label>Categoria</mat-label>
              <mat-select formControlName="categoriaId">
                @for (c of precos.categoriasAtivas(); track c.id) {
                  <mat-option [value]="c.id">{{ c.nome }}</mat-option>
                }
                @if (r?.categoriaId && !categoriaAtiva(r!.categoriaId!)) {
                  <mat-option [value]="r!.categoriaId">{{ r!.categoriaNome }} (inativa)</mat-option>
                }
              </mat-select>
            </mat-form-field>
          }
          @case ('CUPOM') {
            <mat-form-field appearance="outline">
              <mat-label>Código do cupom</mat-label>
              <input matInput formControlName="codigoCupom" maxlength="30" class="maiusculas" />
              <mat-hint>3 a 30 letras, números, _ ou -</mat-hint>
              @if (form.controls.codigoCupom.invalid) {
                <mat-error>Use 3 a 30 letras, números, _ ou -</mat-error>
              }
            </mat-form-field>
          }
          @case ('MEMBRO_COMISSAO') {
            <mat-form-field appearance="outline">
              <mat-label>Comissão</mat-label>
              <mat-select formControlName="comissaoId">
                <mat-option [value]="null">Qualquer comissão da unidade</mat-option>
                @for (c of comissoes(); track c.id) {
                  <mat-option [value]="c.id">{{ c.nome }}</mat-option>
                }
              </mat-select>
              @if (modelo && !form.controls.unidadeId.value) {
                <mat-hint>Para escolher uma comissão, escolha antes a unidade.</mat-hint>
              }
            </mat-form-field>
          }
          @case ('LISTA_CPF') {
            <mat-form-field appearance="outline">
              <mat-label>CPFs (um por linha, ou separados por vírgula)</mat-label>
              <textarea matInput formControlName="cpfs" rows="5"></textarea>
              <mat-hint>{{ resumoCpfs() }}</mat-hint>
            </mat-form-field>
          }
          @case ('PRIMEIROS_N') {
            <mat-form-field appearance="outline">
              <mat-label>Quantas inscrições</mat-label>
              <input matInput type="number" min="1" formControlName="limiteUsos" />
            </mat-form-field>
          }
        }

        @if (criterio() !== 'PRIMEIROS_N') {
          <mat-form-field appearance="outline">
            <mat-label>Limite de usos (opcional)</mat-label>
            <input matInput type="number" min="1" formControlName="limiteUsos" />
            <mat-hint
              >Vazio: sem limite{{
                r ? ' · já usado ' + r.usosRealizados + ' vez(es)' : ''
              }}</mat-hint
            >
          </mat-form-field>
        }

        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Vale a partir de</mat-label>
            <input matInput type="datetime-local" formControlName="inicioVigencia" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Vale até</mat-label>
            <input matInput type="datetime-local" formControlName="fimVigencia" />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Prioridade</mat-label>
          <input matInput type="number" formControlName="prioridade" />
          <mat-hint>Desempata regras com o mesmo benefício (maior vence).</mat-hint>
        </mat-form-field>

        @if (tipo() !== 'ISENCAO') {
          <mat-checkbox formControlName="cumulativa">
            Cumulativa (soma com outros descontos cumulativos)
          </mat-checkbox>
        }
        <mat-checkbox formControlName="exigeComprovante"
          >Exige comprovante na inscrição</mat-checkbox
        >
        <mat-checkbox formControlName="ativo">Ativa</mat-checkbox>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-regra" [disabled]="salvando()">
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
    .maiusculas {
      text-transform: uppercase;
    }
  `,
})
export class RegraDialog {
  protected readonly dados = inject<DadosRegra>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<RegraDialog>);
  private readonly eventos = inject(EventosService);
  protected readonly precos = inject(PrecosService);
  private readonly comissoesService = inject(ComissoesService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidades = inject(UnidadeAtualService).unidades;
  protected readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly r = this.dados.regra;
  protected readonly modelo = this.dados.eventoId == null;
  protected readonly tipos = Object.keys(NOME_TIPO_DESCONTO) as TipoDesconto[];
  protected readonly criterios = Object.keys(NOME_CRITERIO) as CriterioDesconto[];
  protected readonly nomeTipo = NOME_TIPO_DESCONTO;
  protected readonly nomeCriterio = NOME_CRITERIO;
  protected readonly ajuda = AJUDA_CRITERIO;
  protected readonly salvando = signal(false);

  protected readonly form = inject(FormBuilder).group({
    nome: [this.r?.nome ?? '', Validators.required],
    unidadeId: [
      this.modelo
        ? this.r
          ? this.r.unidadeId
          : this.superAdmin
            ? null
            : this.dados.unidadeId
        : null,
    ],
    tipo: [this.r?.tipo ?? ('PERCENTUAL' as TipoDesconto), Validators.required],
    valor: [this.r?.valor ?? (null as number | null)],
    criterio: [this.r?.criterio ?? ('CATEGORIA' as CriterioDesconto), Validators.required],
    categoriaId: [this.r?.categoriaId ?? (null as number | null)],
    codigoCupom: [this.r?.codigoCupom ?? '', Validators.pattern(/^([A-Za-z0-9_-]{3,30})?$/)],
    comissaoId: [this.r?.comissaoId ?? (null as number | null)],
    cpfs: [(this.r?.cpfs ?? []).map(formatarCpf).join('\n')],
    limiteUsos: [this.r?.limiteUsos ?? (null as number | null), Validators.min(1)],
    inicioVigencia: [paraInputDataHora(this.r?.inicioVigencia)],
    fimVigencia: [paraInputDataHora(this.r?.fimVigencia)],
    prioridade: [this.r?.prioridade ?? 0],
    cumulativa: [this.r?.cumulativa ?? false],
    exigeComprovante: [this.r?.exigeComprovante ?? false],
    ativo: [this.r?.ativo ?? true],
  });

  protected readonly tipo = toSignal(this.form.controls.tipo.valueChanges, {
    initialValue: this.form.controls.tipo.value,
  });
  protected readonly criterio = toSignal(this.form.controls.criterio.valueChanges, {
    initialValue: this.form.controls.criterio.value!,
  });
  protected readonly cpfsTexto = toSignal(this.form.controls.cpfs.valueChanges, {
    initialValue: this.form.controls.cpfs.value,
  });
  protected readonly comissoes = signal<Comissao[]>([]);

  constructor() {
    this.precos.carregarCategorias();
    const unidade$ = this.modelo
      ? this.form.controls.unidadeId.valueChanges.pipe(
          startWith(this.form.controls.unidadeId.value),
        )
      : of(this.dados.unidadeId);
    unidade$
      .pipe(
        switchMap((id) => (id ? this.comissoesService.listar(id, { ativo: true }) : of(null))),
        takeUntilDestroyed(),
      )
      .subscribe((p) => {
        this.comissoes.set(p?.content ?? []);
        const c = this.form.controls.comissaoId.value;
        if (c && !this.comissoes().some((x) => x.id === c))
          this.form.controls.comissaoId.setValue(null);
      });
  }

  categoriaAtiva(id: number): boolean {
    return this.precos.categoriasAtivas().some((c) => c.id === id);
  }

  private listaCpfs(): string[] {
    return (this.cpfsTexto() ?? '')
      .split(/[\s,;]+/)
      .map((c) => c.trim())
      .filter(Boolean);
  }

  resumoCpfs(): string {
    const l = this.listaCpfs();
    const invalidos = l.filter((c) => !cpfValido(c)).length;
    return `${l.length} CPF(s)` + (invalidos ? ` · ${invalidos} inválido(s)` : '');
  }

  salvar(): void {
    const v = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (
      v.tipo !== 'ISENCAO' &&
      (!v.valor || v.valor <= 0 || (v.tipo === 'PERCENTUAL' && v.valor > 100))
    ) {
      this.form.controls.valor.setErrors({ invalido: true });
      this.form.controls.valor.markAsTouched();
      return;
    }
    const cpfs = v.criterio === 'LISTA_CPF' ? this.listaCpfs() : [];
    if (cpfs.some((c) => !cpfValido(c))) {
      this.notificacao.aviso('Corrija os CPFs inválidos da lista.');
      return;
    }
    const corpo: RegraRequest = {
      nome: v.nome!.trim(),
      tipo: v.tipo!,
      valor: v.tipo === 'ISENCAO' ? null : v.valor,
      criterio: v.criterio!,
      categoriaId: v.criterio === 'CATEGORIA' ? v.categoriaId : null,
      codigoCupom: v.criterio === 'CUPOM' ? v.codigoCupom?.trim().toUpperCase() || null : null,
      comissaoId: v.criterio === 'MEMBRO_COMISSAO' ? v.comissaoId : null,
      limiteUsos: v.limiteUsos || null,
      inicioVigencia: v.inicioVigencia || null,
      fimVigencia: v.fimVigencia || null,
      exigeComprovante: !!v.exigeComprovante,
      cumulativa: v.tipo !== 'ISENCAO' && !!v.cumulativa,
      prioridade: v.prioridade ?? 0,
      ativo: !!v.ativo,
      cpfs: cpfs.map(somenteDigitos),
      unidadeId: this.modelo ? v.unidadeId : null,
    };
    this.salvando.set(true);
    const id = this.r?.id ?? null;
    const req = this.modelo
      ? this.precos.salvarModelo(id, corpo)
      : this.eventos.salvarRegra(this.dados.eventoId!, id, corpo);
    req.subscribe({
      next: (res) => {
        this.notificacao.sucesso(this.r ? 'Desconto atualizado.' : 'Desconto criado.');
        this.ref.close(res);
      },
      error: () => this.salvando.set(false),
    });
  }
}
