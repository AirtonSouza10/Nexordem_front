import { Component, computed, DestroyRef, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

/** Mostra um PDF (gerado na API) dentro da pagina. */
@Component({
  selector: 'app-visualizador-pdf',
  template: `
    @if (url(); as u) {
      <iframe [src]="u" title="Pré-visualização do certificado"></iframe>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    iframe {
      width: 100%;
      height: var(--altura, 70vh);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 12px;
      background: var(--mat-sys-surface-container);
    }
  `,
})
export class VisualizadorPdf {
  readonly pdf = input<Blob | null>(null);
  private readonly sanitizer = inject(DomSanitizer);
  private ultimo: string | null = null;

  protected readonly url = computed<SafeResourceUrl | null>(() => {
    const b = this.pdf();
    this.liberar();
    if (!b) return null;
    this.ultimo = URL.createObjectURL(b);
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.ultimo + '#view=FitH');
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.liberar());
  }

  private liberar(): void {
    const u = this.ultimo;
    this.ultimo = null;
    if (u) setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
}
