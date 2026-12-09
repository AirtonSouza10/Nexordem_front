import {
  Component,
  effect,
  ElementRef,
  input,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { IScannerControls } from '@zxing/browser';

/**
 * Le QR codes pela camera traseira (biblioteca ZXing, carregada so quando a camera liga).
 * Ignora a mesma leitura repetida por alguns segundos, para nao registrar duas vezes.
 * A camera so funciona em https ou em localhost.
 */
@Component({
  selector: 'app-leitor-qr',
  imports: [MatIconModule],
  template: `
    <div class="moldura">
      <video #video muted playsinline></video>
      @if (erro()) {
        <div class="sobre erro">
          <mat-icon>videocam_off</mat-icon><span>{{ erro() }}</span>
        </div>
      } @else if (iniciando()) {
        <div class="sobre"><mat-icon>photo_camera</mat-icon><span>Abrindo a câmera...</span></div>
      } @else {
        <div class="mira" aria-hidden="true"></div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .moldura {
      position: relative;
      width: 100%;
      aspect-ratio: 1;
      max-height: 60vh;
      overflow: hidden;
      border-radius: 16px;
      background: var(--nx-neutral-900);
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .sobre {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 24px;
      color: var(--nx-text-on-dark);
      text-align: center;
    }
    .sobre.erro {
      background: rgba(0, 0, 0, 0.75);
    }
    .mira {
      position: absolute;
      inset: 18%;
      border: 3px solid rgba(255, 255, 255, 0.85);
      border-radius: 16px;
      box-shadow: 0 0 0 100vmax rgba(0, 0, 0, 0.25);
    }
  `,
})
export class LeitorQr implements OnDestroy {
  /** Liga/desliga a camera. */
  readonly ativo = input(true);
  /** Enquanto true, leituras sao ignoradas (ex.: aguardando a resposta do servidor). */
  readonly pausado = input(false);
  readonly lido = output<string>();

  protected readonly erro = signal<string | null>(null);
  protected readonly iniciando = signal(false);
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private controles?: IScannerControls;
  private ultimo = { texto: '', em: 0 };
  private sequencia = 0;

  constructor() {
    effect(() => {
      if (this.ativo()) this.iniciar();
      else this.parar();
    });
  }

  ngOnDestroy(): void {
    this.parar();
  }

  private async iniciar(): Promise<void> {
    if (this.controles || this.iniciando()) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.erro.set('Este navegador não dá acesso à câmera. Use a busca por nome, CPF ou código.');
      return;
    }
    const minha = ++this.sequencia;
    this.iniciando.set(true);
    this.erro.set(null);
    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser');
      const leitor = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 150 });
      const controles = await leitor.decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' } }, audio: false },
        this.video().nativeElement,
        (resultado) => {
          if (resultado) this.aoLer(resultado.getText());
        },
      );
      if (minha !== this.sequencia || !this.ativo()) {
        controles.stop();
        return;
      }
      this.controles = controles;
    } catch (e) {
      const nome = (e as { name?: string })?.name;
      this.erro.set(
        nome === 'NotAllowedError'
          ? 'Permissão da câmera negada. Libere a câmera nas configurações do navegador.'
          : nome === 'NotFoundError'
            ? 'Nenhuma câmera encontrada neste aparelho.'
            : 'Não foi possível abrir a câmera. Ela só funciona em endereço seguro (https).',
      );
    } finally {
      this.iniciando.set(false);
    }
  }

  private parar(): void {
    this.sequencia++;
    this.controles?.stop();
    this.controles = undefined;
  }

  private aoLer(texto: string): void {
    if (this.pausado()) return;
    const agora = Date.now();
    if (texto === this.ultimo.texto && agora - this.ultimo.em < 4000) return;
    this.ultimo = { texto, em: agora };
    this.lido.emit(texto);
  }
}
