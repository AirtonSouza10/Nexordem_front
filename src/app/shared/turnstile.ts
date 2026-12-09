import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
  afterNextRender,
} from '@angular/core';

interface Turnstile {
  render(el: HTMLElement, opcoes: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let carregando: Promise<void> | null = null;

function carregarScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  carregando ??= new Promise<void>((ok, erro) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      carregando = null;
      erro(new Error('Falha ao carregar o captcha'));
    };
    document.head.appendChild(s);
  });
  return carregando;
}

/** Widget do Cloudflare Turnstile. Emite o token (ou null quando expira). */
@Component({
  selector: 'app-turnstile',
  template: `<div #alvo></div>`,
})
export class TurnstileWidget {
  readonly chave = input.required<string>();
  readonly token = output<string | null>();
  private readonly alvo = viewChild.required<ElementRef<HTMLElement>>('alvo');
  private widgetId: string | null = null;

  constructor() {
    afterNextRender(() => {
      carregarScript()
        .then(() => {
          this.widgetId = window.turnstile!.render(this.alvo().nativeElement, {
            sitekey: this.chave(),
            language: 'pt-br',
            callback: (t: string) => this.token.emit(t),
            'expired-callback': () => this.token.emit(null),
            'error-callback': () => this.token.emit(null),
          });
        })
        .catch(() => this.token.emit(null));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.widgetId && window.turnstile) window.turnstile.remove(this.widgetId);
    });
  }

  /** Pede um novo desafio (o token vale uma vez). */
  reiniciar(): void {
    if (this.widgetId && window.turnstile) window.turnstile.reset(this.widgetId);
    this.token.emit(null);
  }
}
