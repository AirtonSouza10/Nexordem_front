import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FileUpload } from '../../../shared/ui';
import { EditorCertificadoService, FonteDisponivel } from './editor-certificado.service';

export interface DadosFonteDialog {
  unidadeId: number;
  unidadeNome: string;
  fontes: FonteDisponivel[];
}

/**
 * Envia uma fonte da unidade (TTF ou OTF) com o aceite da licenca; lista e remove as ja enviadas. Quem abre
 * recarrega a lista de fontes ao fechar.
 */
@Component({
  selector: 'app-fonte-dialog',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    FileUpload,
  ],
  template: `
    <h2 mat-dialog-title>Fontes de {{ dados.unidadeNome }}</h2>
    <mat-dialog-content>
      @if (enviadas().length) {
        <ul class="lista">
          @for (f of enviadas(); track f.id) {
            <li>
              <span [style.font-family]="f.familia">{{ f.familia }}</span>
              <small>{{ f.peso }} · {{ f.estilo === 'italic' ? 'itálico' : 'normal' }}</small>
              <button
                mat-icon-button
                type="button"
                (click)="excluir(f)"
                [attr.aria-label]="'Remover ' + f.familia + ' ' + f.peso"
              >
                <mat-icon>delete_outline</mat-icon>
              </button>
            </li>
          }
        </ul>
      }
      <p class="ajuda">
        Envie um arquivo por peso (normal, negrito...). Certificados já emitidos não mudam se a
        fonte for removida.
      </p>
      <div class="grade">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="largo">
          <mat-label>Nome da família</mat-label>
          <input matInput [(ngModel)]="familia" maxlength="60" placeholder="Ex.: Lora" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Peso</mat-label>
          <mat-select [(ngModel)]="peso">
            <mat-option [value]="300">Leve (300)</mat-option>
            <mat-option [value]="400">Normal (400)</mat-option>
            <mat-option [value]="500">Médio (500)</mat-option>
            <mat-option [value]="600">Seminegrito (600)</mat-option>
            <mat-option [value]="700">Negrito (700)</mat-option>
            <mat-option [value]="800">Extranegrito (800)</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Estilo</mat-label>
          <mat-select [(ngModel)]="estilo">
            <mat-option value="normal">Normal</mat-option>
            <mat-option value="italic">Itálico</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <app-file-upload
        aceitar=".ttf,.otf"
        [maxBytes]="5 * 1024 * 1024"
        [rotulo]="arquivo()?.name ?? 'Escolher arquivo TTF ou OTF'"
        dica="Até 5 MB."
        (selecionado)="escolheu($event)"
      />
      <mat-checkbox [(ngModel)]="aceite" class="aceite">
        Confirmo que a unidade tem licença para usar esta fonte em documentos impressos e PDFs
        distribuídos (incorporação no arquivo).
      </mat-checkbox>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Fechar</button>
      <button
        mat-flat-button
        type="button"
        (click)="enviar()"
        [disabled]="enviando() || !aceite || !arquivo() || !familia.trim()"
      >
        Enviar fonte
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .lista {
      list-style: none;
      margin: 0 0 12px;
      padding: 0;
    }
    .lista li {
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid var(--nx-border);
    }
    .lista span {
      font-size: 1.1rem;
      flex: 1;
    }
    .lista small {
      color: var(--nx-text-muted);
    }
    .ajuda {
      color: var(--nx-text-muted);
      font-size: 0.85rem;
    }
    .grade {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 12px;
    }
    .largo {
      grid-column: 1 / -1;
    }
    .aceite {
      display: block;
      margin-top: 12px;
    }
  `,
})
export class FonteDialog {
  protected readonly dados = inject<DadosFonteDialog>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<FonteDialog, boolean>);
  private readonly api = inject(EditorCertificadoService);

  protected familia = '';
  protected peso = 400;
  protected estilo: 'normal' | 'italic' = 'normal';
  protected aceite = false;
  protected readonly arquivo = signal<File | null>(null);
  protected readonly enviando = signal(false);
  protected readonly enviadas = signal(this.dados.fontes.filter((f) => !f.sistema));

  protected escolheu(f: File): void {
    this.arquivo.set(f);
    if (!this.familia) {
      this.familia = f.name
        .replace(/\.(ttf|otf)$/i, '')
        .replace(/[-_](regular|bold|italic|medium|light|semibold).*$/i, '')
        .replace(/[-_]+/g, ' ')
        .slice(0, 60);
    }
  }

  protected enviar(): void {
    const f = this.arquivo();
    if (!f) return;
    this.enviando.set(true);
    this.api
      .enviarFonte(this.dados.unidadeId, this.familia.trim(), this.peso, this.estilo, f)
      .subscribe({
        next: () => this.ref.close(true),
        error: () => this.enviando.set(false),
      });
  }

  protected excluir(f: FonteDisponivel): void {
    if (!f.id) return;
    this.api
      .excluirFonte(f.id)
      .subscribe(() => this.enviadas.update((l) => l.filter((x) => x.id !== f.id)));
  }
}
