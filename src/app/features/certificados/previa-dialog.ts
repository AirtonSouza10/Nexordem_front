import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { VisualizadorPdf } from './visualizador-pdf';

/** PDF de um certificado (previa ou emitido) em uma janela. */
@Component({
  selector: 'app-previa-certificado-dialog',
  imports: [MatDialogModule, MatButtonModule, VisualizadorPdf],
  template: `
    <h2 mat-dialog-title>{{ dados.titulo }}</h2>
    <mat-dialog-content tabindex="0" [attr.aria-label]="dados.titulo">
      <app-visualizador-pdf [pdf]="dados.pdf" />
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Fechar</button>
    </mat-dialog-actions>
  `,
  styles: `
    app-visualizador-pdf {
      --altura: 70vh;
    }
  `,
})
export class PreviaCertificadoDialog {
  protected readonly dados = inject<{ titulo: string; pdf: Blob }>(MAT_DIALOG_DATA);
}
