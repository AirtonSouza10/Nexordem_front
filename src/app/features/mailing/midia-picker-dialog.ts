import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Midia } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { FileUpload } from '../../shared/ui';
import { ImagemEscolhida } from './email-editor/email-editor';
import { MailingService } from './mailing.service';

export interface DadosMidiaPicker {
  unidadeId: number;
  /** Pede o texto alternativo (padrao). Desligado quando quem chama ja sabe o alt (ex.: foto da assinatura). */
  pedirAlt?: boolean;
}

/** Escolhe (ou envia) uma imagem da biblioteca e pede o texto alternativo, obrigatorio. */
@Component({
  selector: 'app-midia-picker-dialog',
  imports: [
    DecimalPipe,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    FileUpload,
  ],
  template: `
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>Biblioteca de imagens</h2>
    <mat-dialog-content>
      <div class="topo">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="busca">
          <mat-label>Buscar pelo nome</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="termo" (ngModelChange)="buscar()" />
        </mat-form-field>
        <app-file-upload
          class="upload"
          aceitar=".png,.jpg,.jpeg,.webp"
          [maxBytes]="10 * 1024 * 1024"
          rotulo="Enviar imagem"
          dica="PNG, JPG ou WebP até 10 MB. Reduzimos para no máximo 1200px."
          [enviando]="enviando()"
          (selecionado)="enviar($event)"
        />
      </div>
      @if (!carregando() && !midias().length) {
        <p class="vazio">Nenhuma imagem ainda. Envie a primeira acima.</p>
      }
      <div class="grade" role="listbox" aria-label="Imagens">
        @for (m of midias(); track m.id) {
          <button
            type="button"
            class="item"
            role="option"
            [attr.aria-selected]="escolhida()?.id === m.id"
            [class.ativa]="escolhida()?.id === m.id"
            (click)="escolher(m)"
            (dblclick)="escolher(m); usar()"
          >
            <img [src]="m.url" [alt]="m.nomeArquivo" loading="lazy" />
            <span class="nome">{{ m.nomeArquivo }}</span>
            <span class="meta"
              >{{ m.largura }} × {{ m.altura }} ·
              {{ m.tamanhoBytes / 1024 | number: '1.0-0' }} KB</span
            >
          </button>
        }
      </div>
      @if (temMais()) {
        <div class="mais">
          <button mat-button type="button" (click)="carregarMais()">Ver mais</button>
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions class="acoes">
      @if (pedirAlt) {
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="alt">
          <mat-label>Texto alternativo (obrigatório)</mat-label>
          <input
            matInput
            [(ngModel)]="alt"
            maxlength="200"
            [disabled]="!escolhida()"
            placeholder="Descreva a imagem"
          />
        </mat-form-field>
      }
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!escolhida() || (pedirAlt && !alt.trim())"
        (click)="usar()"
      >
        Usar imagem
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .topo {
      display: flex;
      gap: 16px;
      align-items: flex-start;
      flex-wrap: wrap;
      margin-bottom: 16px;
      padding-top: 8px;
    }
    .busca {
      flex: 1 1 220px;
    }
    .upload {
      flex: 1 1 280px;
    }
    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
    }
    .item {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 6px;
      border: 1px solid var(--nx-neutral-200);
      border-radius: 10px;
      background: var(--nx-neutral-0);
      cursor: pointer;
      text-align: left;
      font: inherit;
      &.ativa {
        border-color: var(--nx-teal);
        box-shadow: 0 0 0 2px var(--nx-teal);
      }
      img {
        width: 100%;
        aspect-ratio: 4 / 3;
        object-fit: contain;
        background: var(--nx-neutral-50);
        border-radius: 6px;
      }
    }
    .nome {
      font-size: 13px;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      font-size: 12px;
      color: var(--nx-slate);
    }
    .vazio {
      color: var(--nx-slate);
    }
    .mais {
      text-align: center;
      margin-top: 8px;
    }
    .acoes {
      gap: 8px;
      flex-wrap: wrap;
    }
    .alt {
      flex: 1 1 260px;
    }
  `,
})
export class MidiaPickerDialog {
  private readonly service = inject(MailingService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly ref = inject(MatDialogRef<MidiaPickerDialog, ImagemEscolhida>);
  private readonly dados = inject<DadosMidiaPicker>(MAT_DIALOG_DATA);
  protected readonly pedirAlt = this.dados.pedirAlt !== false;

  protected readonly midias = signal<Midia[]>([]);
  protected readonly escolhida = signal<Midia | null>(null);
  protected readonly carregando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly temMais = signal(false);
  protected termo = '';
  protected alt = '';
  private pagina = 0;
  private espera?: ReturnType<typeof setTimeout>;

  constructor() {
    this.carregar();
  }

  protected buscar(): void {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => {
      this.pagina = 0;
      this.carregar();
    }, 250);
  }

  protected carregarMais(): void {
    this.pagina++;
    this.carregar(true);
  }

  private carregar(somar = false): void {
    this.carregando.set(true);
    this.service.midias(this.dados.unidadeId, this.termo, this.pagina, 24).subscribe({
      next: (p) => {
        this.midias.set(somar ? [...this.midias(), ...p.content] : p.content);
        this.temMais.set(p.page.number + 1 < p.page.totalPages);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected enviar(arquivo: File): void {
    this.enviando.set(true);
    this.service.enviarMidia(this.dados.unidadeId, arquivo).subscribe({
      next: (m) => {
        this.enviando.set(false);
        this.midias.set([m, ...this.midias()]);
        this.escolher(m);
        this.notificacao.sucesso('Imagem enviada e otimizada.');
      },
      error: () => this.enviando.set(false),
    });
  }

  protected escolher(m: Midia): void {
    this.escolhida.set(m);
  }

  protected usar(): void {
    const m = this.escolhida();
    if (!m || (this.pedirAlt && !this.alt.trim())) return;
    this.ref.close({ url: m.url, alt: this.alt.trim() || null });
  }
}
