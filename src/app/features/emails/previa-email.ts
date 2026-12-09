import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * Mostra o HTML de um e-mail num iframe isolado (sem scripts). O HTML ja vem limpo do backend
 * (lista branca de tags); o sandbox vazio impede qualquer execucao.
 */
@Component({
  selector: 'app-previa-email',
  template: `<iframe [srcdoc]="seguro()" sandbox="" title="Pré-visualização do e-mail"></iframe>`,
  styles: `
    :host {
      display: block;
    }
    iframe {
      width: 100%;
      height: var(--altura, 560px);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 12px;
      background: #f3f4f6;
    }
  `,
})
export class PreviaEmail {
  readonly html = input.required<string>();
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly seguro = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.html()));
}
