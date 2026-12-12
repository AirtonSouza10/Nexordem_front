import { Component, effect, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  CertificadoTemplate,
  EditorCertificadoService,
} from '../editor-certificado/editor-certificado.service';

/** URLs das miniaturas ja baixadas nesta sessao (por modelo e versao). */
const CACHE = new Map<string, Promise<string>>();

/** Primeira pagina do modelo (JPEG gerado na API a partir do PDF). */
@Component({
  selector: 'app-miniatura-template',
  imports: [MatIconModule],
  template: `
    @if (url(); as u) {
      <img [src]="u" [alt]="'Miniatura do modelo ' + template().nome" loading="lazy" />
    } @else if (falhou()) {
      <mat-icon aria-hidden="true">broken_image</mat-icon>
    } @else {
      <span class="carregando" aria-hidden="true"></span>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      place-items: center;
      box-sizing: border-box;
      background: var(--nx-surface-muted);
      color: var(--nx-text-muted);
      overflow: hidden;
    }
    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      box-shadow: 0 1px 4px rgb(0 0 0 / 18%);
      background: #fff;
    }
    .carregando {
      width: 60%;
      height: 60%;
      border-radius: 4px;
      background: linear-gradient(90deg, transparent, rgb(255 255 255 / 55%), transparent)
        var(--nx-border);
      background-size: 200% 100%;
      animation: brilho 1.2s linear infinite;
    }
    @keyframes brilho {
      from {
        background-position: 200% 0;
      }
      to {
        background-position: -200% 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .carregando {
        animation: none;
      }
    }
  `,
})
export class MiniaturaTemplate {
  readonly template = input.required<Pick<CertificadoTemplate, 'id' | 'versaoAtual' | 'nome'>>();

  protected readonly url = signal<string | null>(null);
  protected readonly falhou = signal(false);
  private readonly api = inject(EditorCertificadoService);
  private atual = '';

  constructor() {
    effect(() => {
      const t = this.template();
      const chave = `${t.id}:${t.versaoAtual}`;
      this.url.set(null);
      this.falhou.set(false);
      let p = CACHE.get(chave);
      if (!p) {
        p = new Promise<string>((ok, erro) =>
          this.api.miniatura(t).subscribe({ next: (b) => ok(URL.createObjectURL(b)), error: erro }),
        );
        CACHE.set(chave, p);
        p.catch(() => CACHE.delete(chave));
      }
      this.atual = chave;
      p.then(
        (u) => this.atual === chave && this.url.set(u),
        () => this.atual === chave && this.falhou.set(true),
      );
    });
  }
}
