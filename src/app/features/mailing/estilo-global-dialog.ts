import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ESTILO_PADRAO, EstiloGlobal, FONTES } from './email-editor/editor-config';

/** Estilo global do e-mail: largura, fundo, fonte e cores (ja vem com a identidade visual). */
@Component({
  selector: 'app-estilo-global-dialog',
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>Estilo do e-mail</h2>
    <mat-dialog-content class="grade">
      <mat-form-field appearance="outline">
        <mat-label>Largura</mat-label>
        <input matInput type="number" min="480" max="800" step="10" [(ngModel)]="e.largura" />
        <span matTextSuffix>px</span>
        <mat-hint>600px é o padrão dos clientes de e-mail</mat-hint>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Fonte</mat-label>
        <mat-select [(ngModel)]="e.fonte">
          @for (f of fontes; track f.valor) {
            <mat-option [value]="f.valor">{{ f.nome }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <label class="cor"> <input type="color" [(ngModel)]="e.fundo" /> Cor de fundo </label>
      <label class="cor"> <input type="color" [(ngModel)]="e.corTexto" /> Cor do texto </label>
      <label class="cor"> <input type="color" [(ngModel)]="e.corLinks" /> Cor dos links </label>
    </mat-dialog-content>
    <mat-dialog-actions>
      <button mat-button type="button" class="restaurar" (click)="restaurar()">
        Cores da marca
      </button>
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="button" (click)="aplicar()">Aplicar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .grade {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px 16px;
      align-items: start;
      min-width: min(480px, 80vw);
    }
    .cor {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 500;
      input {
        width: 40px;
        height: 32px;
        border: 1px solid var(--nx-neutral-300);
        border-radius: 8px;
        padding: 2px;
        background: none;
      }
    }
    .restaurar {
      margin-right: auto;
    }
  `,
})
export class EstiloGlobalDialog {
  private readonly ref = inject(MatDialogRef<EstiloGlobalDialog, EstiloGlobal>);
  protected e: EstiloGlobal = { ...inject<EstiloGlobal>(MAT_DIALOG_DATA) };
  protected readonly fontes = FONTES.some((f) => f.valor === this.e.fonte)
    ? FONTES
    : [{ nome: 'Atual', valor: this.e.fonte }, ...FONTES];

  protected restaurar(): void {
    this.e = { ...ESTILO_PADRAO };
  }

  protected aplicar(): void {
    const largura = Math.min(800, Math.max(480, Math.round(Number(this.e.largura) || 600)));
    this.ref.close({ ...this.e, largura });
  }
}
