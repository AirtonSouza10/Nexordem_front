import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';
import { Comissao } from '../../core/models/comissoes.models';
import { ResultadoImportacao } from '../../core/models/inscricoes-evento.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { ComissoesService } from '../comissoes/comissoes.service';
import { PrecosService } from '../precos/precos.service';
import { InscricoesEventoService } from './inscricoes-evento.service';

export interface DadosLoteInscricoes {
  eventoId: number;
  unidadeId: number;
  comissaoId: number | null;
  modo: 'comissao' | 'planilha';
}

/** Inscricoes em lote: integrantes de uma comissao ou planilha .xlsx. Mostra o resultado linha a linha. */
@Component({
  selector: 'app-lote-inscricoes-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    @if (enviando()) {
      <mat-progress-bar mode="indeterminate" />
    }
    <h2 mat-dialog-title>
      {{ planilha ? 'Importar planilha' : 'Inscrever integrantes de comissão' }}
    </h2>
    <mat-dialog-content class="conteudo">
      @if (resultado(); as r) {
        <div class="resultado">
          <p>
            <strong>{{ r.criadas }}</strong> inscrição(ões) criada(s).
          </p>
          @if (r.jaInscritas) {
            <p>{{ r.jaInscritas }} pessoa(s) já estavam inscritas.</p>
          }
          @if (r.falhas.length) {
            <p class="erro">{{ r.falhas.length }} linha(s) não importada(s):</p>
            <ul class="falhas">
              @for (f of r.falhas; track $index) {
                <li>
                  <strong>{{ f.linha }}</strong
                  >: {{ f.motivo }}
                </li>
              }
            </ul>
          }
        </div>
      } @else {
        <form [formGroup]="form" class="form">
          @if (planilha) {
            <p class="secundario">
              Colunas reconhecidas (primeira linha): Nome, CPF, E-mail, Telefone, OAB, UF e
              Categoria. Nome, CPF e e-mail são obrigatórios. Sem coluna Categoria, vale a categoria
              escolhida abaixo. Até 2.000 linhas.
            </p>
          } @else {
            <mat-form-field appearance="outline">
              <mat-label>Comissão</mat-label>
              <mat-select formControlName="comissaoId">
                @for (c of comissoes(); track c.id) {
                  <mat-option [value]="c.id">{{ c.nome }}</mat-option>
                }
              </mat-select>
              <mat-hint>Somente integrantes aprovados</mat-hint>
              <mat-error>Escolha a comissão</mat-error>
            </mat-form-field>
          }
          <mat-form-field appearance="outline">
            <mat-label>Categoria{{ planilha ? ' padrão' : '' }}</mat-label>
            <mat-select formControlName="categoriaId">
              @for (c of precos.categoriasAtivas(); track c.id) {
                <mat-option [value]="c.id">{{ c.nome }}</mat-option>
              }
            </mat-select>
            <mat-error>Escolha a categoria</mat-error>
          </mat-form-field>
          @if (planilha) {
            <div class="arquivo">
              <button mat-stroked-button type="button" (click)="entrada.click()">
                <mat-icon>attach_file</mat-icon>
                {{ arquivo() ? 'Trocar arquivo' : 'Escolher planilha .xlsx' }}
              </button>
              @if (arquivo(); as a) {
                <span class="secundario">{{ a.name }}</span>
              }
              <input #entrada type="file" hidden accept=".xlsx" (change)="escolher($event)" />
            </div>
          } @else {
            <mat-checkbox formControlName="comprovanteAprovado">
              Considerar o comprovante de categoria já conferido
            </mat-checkbox>
          }
        </form>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (resultado()) {
        <button mat-flat-button [mat-dialog-close]="true">Fechar</button>
      } @else {
        <button mat-button mat-dialog-close type="button">Cancelar</button>
        <button mat-flat-button type="button" (click)="enviar()" [disabled]="enviando()">
          {{ planilha ? 'Importar' : 'Inscrever' }}
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .conteudo {
      width: min(560px, 84vw);
      overflow-wrap: anywhere;
    }
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-top: 8px;
    }
    .arquivo {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .erro {
      color: var(--mat-sys-error);
    }
    .falhas {
      max-height: 240px;
      overflow-y: auto;
      padding-left: 20px;
      margin: 0;
    }
  `,
})
export class LoteInscricoesDialog {
  protected readonly dados = inject<DadosLoteInscricoes>(MAT_DIALOG_DATA);
  private readonly service = inject(InscricoesEventoService);
  private readonly comissoesService = inject(ComissoesService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly precos = inject(PrecosService);
  protected readonly planilha = this.dados.modo === 'planilha';
  protected readonly enviando = signal(false);
  protected readonly arquivo = signal<File | null>(null);
  protected readonly comissoes = signal<Comissao[]>([]);
  protected readonly resultado = signal<ResultadoImportacao | null>(null);

  protected readonly form = new FormGroup({
    comissaoId: new FormControl<number | null>(
      this.dados.comissaoId,
      this.planilha ? [] : Validators.required,
    ),
    categoriaId: new FormControl<number | null>(null, this.planilha ? [] : Validators.required),
    comprovanteAprovado: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    this.precos.carregarCategorias();
    if (!this.planilha) {
      this.comissoesService
        .listar(this.dados.unidadeId, { ativo: true })
        .subscribe((p) => this.comissoes.set(p.content));
    }
  }

  escolher(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    this.arquivo.set(input.files?.[0] ?? null);
    input.value = '';
  }

  enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    let req: Observable<ResultadoImportacao>;
    if (this.planilha) {
      const a = this.arquivo();
      if (!a) {
        this.notificacao.aviso('Escolha a planilha.');
        return;
      }
      req = this.service.importar(this.dados.eventoId, a, v.categoriaId);
    } else {
      req = this.service.inscreverComissao(this.dados.eventoId, {
        comissaoId: v.comissaoId!,
        categoriaId: v.categoriaId!,
        comprovanteAprovado: v.comprovanteAprovado,
      });
    }
    this.enviando.set(true);
    req.subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.resultado.set(r);
      },
      error: () => this.enviando.set(false),
    });
  }
}
