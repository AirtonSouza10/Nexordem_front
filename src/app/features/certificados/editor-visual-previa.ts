import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { DesignCertificado, FundoPagina } from './render/design-certificado';
import { DesignCertificadoService } from './render/design-certificado.service';
import { renderizarCertificado } from './render/render-certificado';
import { VisualizadorPdf } from './visualizador-pdf';

/**
 * Prova de conceito do editor visual (fase 5): o mesmo design desenhado no navegador (funcao de render do
 * editor) e no PDF (Chromium do backend), lado a lado, para conferir a fidelidade.
 */
@Component({
  selector: 'app-editor-visual-previa',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    VisualizadorPdf,
  ],
  template: `
    <div class="cabecalho">
      <a mat-icon-button routerLink="/modelos-certificado" aria-label="Voltar aos modelos"
        ><mat-icon>arrow_back</mat-icon></a
      >
      <div>
        <h1>Editor visual: prova de fidelidade</h1>
        <p class="ajuda">
          O mesmo certificado desenhado aqui no navegador e no PDF gerado pelo servidor. Mude o nome
          para ver o ajuste automático e envie um PDF para usar como fundo.
        </p>
      </div>
    </div>

    <div class="controles">
      <mat-form-field appearance="outline" class="nome" subscriptSizing="dynamic">
        <mat-label>Nome do participante</mat-label>
        <input matInput [(ngModel)]="nome" (keyup.enter)="atualizar()" maxlength="200" />
      </mat-form-field>
      <button mat-stroked-button type="button" (click)="atualizar()">
        <mat-icon>refresh</mat-icon> Atualizar
      </button>
      <button mat-stroked-button type="button" (click)="arquivo.click()">
        <mat-icon>upload_file</mat-icon> Fundo em PDF
      </button>
      <input
        #arquivo
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        hidden
        (change)="enviarFundo(arquivo)"
      />
      @if (fundoEnviado()) {
        <button mat-button type="button" (click)="tirarFundo()">
          <mat-icon>layers_clear</mat-icon> Tirar fundo
        </button>
      }
      <span class="espaco"></span>
      <mat-button-toggle-group
        [value]="visao()"
        (change)="visao.set($event.value)"
        aria-label="O que mostrar"
        hideSingleSelectionIndicator
      >
        <mat-button-toggle value="lado">Lado a lado</mat-button-toggle>
        <mat-button-toggle value="previa">Só prévia</mat-button-toggle>
        <mat-button-toggle value="pdf">Só PDF</mat-button-toggle>
      </mat-button-toggle-group>
      <button mat-flat-button type="button" (click)="baixar()" [disabled]="!pdf()">
        <mat-icon>download</mat-icon> Baixar PDF
      </button>
    </div>

    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Gerando" />
    }
    @if (erro()) {
      <p class="erro" role="alert">{{ erro() }}</p>
    }

    <div class="comparacao" [class]="visao()">
      <section class="painel previa-painel" aria-labelledby="titulo-previa">
        <h2 id="titulo-previa">Prévia no navegador</h2>
        <div class="moldura" #moldura>
          <div class="escala" [style.transform]="'scale(' + escala() + ')'" #alvo></div>
        </div>
        @if (tempoPrevia() !== null) {
          <p class="meta">Desenhada em {{ tempoPrevia() }} ms</p>
        }
      </section>
      <section class="painel pdf-painel" aria-labelledby="titulo-pdf">
        <h2 id="titulo-pdf">PDF do servidor (Chromium)</h2>
        <app-visualizador-pdf [pdf]="pdf()" />
        <p class="so-celular">
          No celular o PDF abre fora da página.
          <button mat-stroked-button type="button" (click)="abrir()" [disabled]="!pdf()">
            <mat-icon>open_in_new</mat-icon> Abrir PDF
          </button>
        </p>
        @if (tempoPdf() !== null) {
          <p class="meta">Gerado em {{ tempoPdf() }} ms (com o envio)</p>
        }
      </section>
    </div>
  `,
  styles: `
    .cabecalho {
      display: flex;
      gap: 8px;
      align-items: flex-start;
    }
    h1 {
      margin: 4px 0;
    }
    .ajuda {
      color: var(--nx-text-muted);
      margin: 0 0 12px;
    }
    .controles {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      margin-bottom: 12px;
    }
    .nome {
      flex: 1 1 320px;
      max-width: 520px;
    }
    .espaco {
      flex: 1;
    }
    .erro {
      color: var(--nx-danger, #b91c1c);
    }
    .comparacao {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 16px;
      --altura: 0;
    }
    .comparacao.previa,
    .comparacao.pdf {
      grid-template-columns: minmax(0, 1fr);
    }
    .painel {
      min-width: 0;
    }
    .comparacao.previa .pdf-painel,
    .comparacao.pdf .previa-painel {
      display: none;
    }
    .painel h2 {
      font-size: 0.95rem;
      margin: 0 0 8px;
      color: var(--nx-text-muted);
    }
    .moldura {
      width: 100%;
      aspect-ratio: 297 / 210;
      overflow: hidden;
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      background: var(--nx-surface-muted);
    }
    .escala {
      transform-origin: 0 0;
      width: max-content;
    }
    app-visualizador-pdf {
      --altura: 34vw;
    }
    .comparacao.pdf app-visualizador-pdf {
      --altura: 72vh;
    }
    @media (max-width: 1023px) {
      app-visualizador-pdf {
        --altura: 75vw;
      }
    }
    .so-celular {
      display: none;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      color: var(--nx-text-muted);
    }
    @media (max-width: 599px) {
      app-visualizador-pdf {
        display: none;
      }
      .so-celular {
        display: flex;
      }
    }
    .meta {
      font-size: 0.8rem;
      color: var(--nx-text-muted);
      margin: 6px 0 0;
    }
    @media (max-width: 1023px) {
      .comparacao {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class EditorVisualPrevia {
  private readonly api = inject(DesignCertificadoService);
  private readonly moldura = viewChild.required<ElementRef<HTMLElement>>('moldura');
  private readonly alvo = viewChild.required<ElementRef<HTMLElement>>('alvo');

  protected nome = 'Maria Aparecida Souza';
  protected readonly visao = signal<'lado' | 'previa' | 'pdf'>('lado');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly pdf = signal<Blob | null>(null);
  protected readonly tempoPrevia = signal<number | null>(null);
  protected readonly tempoPdf = signal<number | null>(null);
  protected readonly fundoEnviado = signal<FundoPagina | null>(null);
  private readonly larguraMoldura = signal(0);
  private readonly larguraPaginaMm = signal(297);
  private design: DesignCertificado | null = null;
  private fundoOriginal: FundoPagina | null = null;

  /** Pagina A4 (297 mm = 1122,5 px) reduzida para caber na moldura. */
  protected readonly escala = computed(() => {
    const w = this.larguraMoldura();
    return w > 0 ? w / ((this.larguraPaginaMm() / 25.4) * 96) : 0.5;
  });

  constructor() {
    const obs = new ResizeObserver((e) => this.larguraMoldura.set(e[0].contentRect.width));
    queueMicrotask(() => obs.observe(this.moldura().nativeElement));
    inject(DestroyRef).onDestroy(() => obs.disconnect());
    void this.iniciar();
  }

  private async iniciar(): Promise<void> {
    try {
      this.design = await firstValueFrom(this.api.exemplo('classico'));
      this.fundoOriginal = this.design.paginas[0].fundo;
      this.larguraPaginaMm.set(this.design.pagina.largura);
      this.larguraMoldura.set(this.moldura().nativeElement.clientWidth);
      await this.atualizar();
    } catch {
      this.erro.set('Não foi possível carregar o design de exemplo.');
    }
  }

  protected async atualizar(): Promise<void> {
    if (!this.design) return;
    this.carregando.set(true);
    this.erro.set(null);
    const valores = { 'participante.nome': this.nome.trim() || 'Participante' };
    try {
      const inicioPdf = performance.now();
      const pdf = firstValueFrom(this.api.pdf(this.design, valores)).then((b) => {
        this.tempoPdf.set(Math.round(performance.now() - inicioPdf));
        this.pdf.set(b);
      });
      const resolvido = await firstValueFrom(this.api.previa(this.design, valores));
      const recursos = await this.api.prepararRecursos(resolvido);
      const inicio = performance.now();
      await renderizarCertificado(resolvido, this.alvo().nativeElement, {
        urlFontes: this.api.urlFontes,
        recurso: (ref) => recursos.get(ref) ?? '',
        modo: 'previa',
      });
      this.tempoPrevia.set(Math.round(performance.now() - inicio));
      await pdf;
    } catch {
      this.erro.set('Não foi possível gerar. Confira o design e tente de novo.');
    } finally {
      this.carregando.set(false);
    }
  }

  protected enviarFundo(input: HTMLInputElement): void {
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo || !this.design) return;
    this.api.enviarFundo(arquivo).subscribe({
      next: (r) => {
        const fundo: FundoPagina =
          r.contentType === 'application/pdf'
            ? { tipo: 'pdf', arquivo: `arquivo:${r.id}` }
            : { tipo: 'imagem', arquivo: `arquivo:${r.id}`, ajuste: 'cobrir' };
        this.design!.paginas[0].fundo = fundo;
        this.fundoEnviado.set(fundo);
        void this.atualizar();
      },
    });
  }

  protected tirarFundo(): void {
    if (!this.design || !this.fundoOriginal) return;
    this.design.paginas[0].fundo = this.fundoOriginal;
    this.fundoEnviado.set(null);
    void this.atualizar();
  }

  protected abrir(): void {
    const b = this.pdf();
    if (!b) return;
    const url = URL.createObjectURL(b);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  protected baixar(): void {
    const b = this.pdf();
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'certificado-exemplo.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
