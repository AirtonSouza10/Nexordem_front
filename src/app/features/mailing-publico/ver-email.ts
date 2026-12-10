import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { DomSanitizer, SafeHtml, Title } from '@angular/platform-browser';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { VersaoWeb } from '../../core/models/mailing.models';
import { MailingPublicoService } from '../mailing/mailing.service';

/**
 * "Ver no navegador" (/m/ver/:token): o e-mail como o destinatario recebeu, isolado num iframe sem scripts.
 */
@Component({
  selector: 'app-ver-email',
  imports: [MatProgressBarModule],
  template: `
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    @if (invalido()) {
      <p class="aviso">Este link não é válido ou o e-mail não está mais disponível.</p>
    } @else if (html(); as h) {
      <!-- sem allow-scripts: o HTML do e-mail nunca executa codigo -->
      <iframe
        [title]="assunto()"
        sandbox="allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
        [srcdoc]="h"
      ></iframe>
    }
  `,
  styles: `
    :host {
      display: block;
      height: 100vh;
      background: #f3f4f6;
    }
    iframe {
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
    }
    .aviso {
      max-width: 560px;
      margin: 64px auto;
      padding: 16px;
      text-align: center;
      font-family: var(--nx-font-body, sans-serif);
    }
  `,
})
export class VerEmail {
  readonly token = input.required<string>();
  private readonly service = inject(MailingPublicoService);
  private readonly titulo = inject(Title);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly html = signal<SafeHtml | null>(null);
  protected readonly assunto = signal('E-mail');
  protected readonly invalido = signal(false);
  protected readonly carregando = signal(true);

  constructor() {
    effect(() => {
      const t = this.token();
      untracked(() =>
        this.service.versaoWeb(t).subscribe({
          next: (e) => {
            this.mostrar(e);
            this.carregando.set(false);
          },
          error: () => {
            this.carregando.set(false);
            this.invalido.set(true);
          },
        }),
      );
    });
  }

  private mostrar(e: VersaoWeb): void {
    // links do e-mail abrem na janela inteira, nao dentro do iframe
    const html = e.html.includes('<head>')
      ? e.html.replace('<head>', '<head><base target="_top">')
      : '<base target="_top">' + e.html;
    this.html.set(this.sanitizer.bypassSecurityTrustHtml(html));
    this.assunto.set(e.assunto || 'E-mail');
    this.titulo.setTitle(this.assunto());
  }
}
