import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { PerguntaFormulario } from '../../core/models/inscricoes-evento.models';
import {
  CamposParticipante,
  CATEGORIAS_COM_OAB,
  dadosDoParticipante,
  exigirOab,
  grupoParticipante,
} from '../../shared/campos-participante';
import { CamposPerguntas, grupoPerguntas, respostasDo } from '../../shared/campos-perguntas';
import { NotificacaoService } from '../../shared/notificacao.service';
import { PrecosService } from '../precos/precos.service';
import { InscricoesEventoService } from './inscricoes-evento.service';

export interface DadosInscricaoManual {
  eventoId: number;
  gratuito: boolean;
}

/** A equipe inscreve alguem (balcao, convidado). Se o CPF ja existe, usa o cadastro da pessoa. */
@Component({
  selector: 'app-inscricao-manual-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatProgressBarModule,
    CamposParticipante,
    CamposPerguntas,
  ],
  template: `
    @if (salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>Nova inscrição</h2>
    <mat-dialog-content>
      <form [formGroup]="form" id="form-manual" (ngSubmit)="salvar()" class="form">
        <p class="secundario">
          Se o CPF já estiver cadastrado, a inscrição usa a ficha existente (sem alterar os dados).
        </p>
        <app-campos-participante [grupo]="form.controls.participante" [exigeOab]="exigeOab()" />
        <div class="linha">
          <mat-form-field appearance="outline">
            <mat-label>Categoria</mat-label>
            <mat-select formControlName="categoriaId">
              @for (c of precos.categoriasAtivas(); track c.id) {
                <mat-option [value]="c.id">{{ c.nome }}</mat-option>
              }
            </mat-select>
            <mat-error>Escolha a categoria</mat-error>
          </mat-form-field>
          @if (!dados.gratuito) {
            <mat-form-field appearance="outline">
              <mat-label>Cupom (opcional)</mat-label>
              <input matInput formControlName="cupom" maxlength="30" />
            </mat-form-field>
          }
        </div>
        @if (perguntas().length) {
          <h3>Perguntas do evento</h3>
          <app-campos-perguntas [perguntas]="perguntas()" [grupo]="respostas()" />
        }
        <mat-checkbox formControlName="comprovanteAprovado">
          Comprovante de categoria já conferido pela equipe
        </mat-checkbox>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="submit" form="form-manual" [disabled]="salvando()">
        Inscrever
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(600px, 84vw);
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
    h3 {
      font: var(--mat-sys-title-small);
      color: var(--nx-primary);
      margin: 8px 0;
    }
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--nx-text-muted);
      margin: 0 0 8px;
    }
  `,
})
export class InscricaoManualDialog {
  protected readonly dados = inject<DadosInscricaoManual>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<InscricaoManualDialog>);
  private readonly service = inject(InscricoesEventoService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly precos = inject(PrecosService);
  protected readonly salvando = signal(false);
  protected readonly perguntas = signal<PerguntaFormulario[]>([]);
  protected readonly respostas = signal(new FormGroup({}));

  protected readonly form = new FormGroup({
    participante: grupoParticipante(),
    categoriaId: new FormControl<number | null>(null, Validators.required),
    cupom: new FormControl('', { nonNullable: true }),
    comprovanteAprovado: new FormControl(true, { nonNullable: true }),
  });

  private readonly categoriaId = toSignal(this.form.controls.categoriaId.valueChanges, {
    initialValue: null,
  });
  protected readonly exigeOab = computed(() => {
    const c = this.precos.categoriasAtivas().find((x) => x.id === this.categoriaId());
    return !!c && CATEGORIAS_COM_OAB.includes(c.codigo);
  });

  constructor() {
    this.precos.carregarCategorias();
    this.form.controls.categoriaId.valueChanges.subscribe(() =>
      queueMicrotask(() => exigirOab(this.form.controls.participante, this.exigeOab())),
    );
    this.service.perguntas(this.dados.eventoId).subscribe((p) => {
      this.perguntas.set(p);
      this.respostas.set(grupoPerguntas(p));
    });
  }

  salvar(): void {
    if (this.form.invalid || this.respostas().invalid) {
      this.form.markAllAsTouched();
      this.respostas().markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.service
      .criar(this.dados.eventoId, {
        pessoaId: null,
        participante: dadosDoParticipante(this.form.controls.participante),
        categoriaId: v.categoriaId!,
        cupom: v.cupom.trim() || null,
        respostas: respostasDo(this.respostas()),
        comprovanteAprovado: v.comprovanteAprovado,
      })
      .subscribe({
        next: (r) => {
          this.notificacao.sucesso(`Inscrição ${r.codigo} criada.`);
          this.ref.close(r);
        },
        error: () => this.salvando.set(false),
      });
  }
}
