import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { CategoriaContato } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { MailingService } from './mailing.service';

export interface DadosExcluirCategoria {
  categoria: CategoriaContato;
  outras: CategoriaContato[];
}

/** Excluir categoria: com contatos, exige escolher para onde eles vao (cada contato tem sempre uma). */
@Component({
  selector: 'app-excluir-categoria-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>Excluir “{{ c.nome }}”?</h2>
    <mat-dialog-content class="conteudo">
      @if (c.totalContatos > 0) {
        @if (dados.outras.length) {
          <p>
            Esta categoria tem <strong>{{ c.totalContatos }}</strong> contato(s). Como cada contato
            pertence a exatamente uma categoria, escolha para onde eles serão movidos.
          </p>
          <mat-form-field appearance="outline">
            <mat-label>Mover os contatos para</mat-label>
            <mat-select [formControl]="destino">
              @for (o of dados.outras; track o.id) {
                <mat-option [value]="o.id">{{ o.nome }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        } @else {
          <p>
            Esta categoria tem {{ c.totalContatos }} contato(s) e não há outra categoria para
            movê-los. Crie outra categoria antes de excluir esta.
          </p>
        }
      } @else {
        <p>A categoria não tem contatos. Esta ação não pode ser desfeita.</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button
        mat-flat-button
        class="perigo"
        [disabled]="excluindo() || (c.totalContatos > 0 && !destino.value)"
        (click)="excluir()"
      >
        {{ c.totalContatos > 0 ? 'Mover e excluir' : 'Excluir' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .conteudo {
      width: min(460px, 80vw);
    }
    mat-form-field {
      width: 100%;
    }
    button.perigo {
      --mat-button-filled-container-color: var(--nx-error);
      --mat-button-filled-label-text-color: var(--nx-text-on-dark);
    }
  `,
})
export class ExcluirCategoriaDialog {
  protected readonly dados = inject<DadosExcluirCategoria>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ExcluirCategoriaDialog>);
  private readonly service = inject(MailingService);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly c = this.dados.categoria;
  protected readonly destino = new FormControl<number | null>(null);
  protected readonly excluindo = signal(false);

  excluir(): void {
    this.excluindo.set(true);
    this.service.excluirCategoria(this.c.id, this.destino.value).subscribe({
      next: () => {
        this.notificacao.sucesso('Categoria excluída.');
        this.ref.close(true);
      },
      error: () => this.excluindo.set(false),
    });
  }
}
