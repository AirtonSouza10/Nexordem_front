import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { Midia } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, EmptyState, FileUpload, PageHeader } from '../../shared/ui';
import { MailingService } from './mailing.service';

/** Biblioteca de imagens do mailing (usadas no editor): enviar, copiar o endereco e tirar da biblioteca. */
@Component({
  selector: 'app-midias-lista',
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTooltipModule,
    PageHeader,
    EmptyState,
    FileUpload,
  ],
  template: `
    <app-page-header
      titulo="Mídias"
      subtitulo="Imagens para os e-mails. Ao enviar, reduzimos para no máximo 1200px de largura e comprimimos, para o e-mail carregar rápido."
    >
      <a mat-flat-button acoes routerLink="/mailing/editor"
        ><mat-icon>edit_square</mat-icon> Abrir editor</a
      >
    </app-page-header>

    <div class="topo">
      <app-file-upload
        class="upload"
        aceitar=".png,.jpg,.jpeg,.webp"
        [maxBytes]="10 * 1024 * 1024"
        rotulo="Arraste imagens ou clique para escolher"
        dica="PNG, JPG ou WebP até 10 MB"
        [enviando]="enviando()"
        (selecionado)="enviar($event)"
      />
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="busca">
        <mat-label>Buscar pelo nome</mat-label>
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [ngModel]="termo" (ngModelChange)="buscar($event)" />
      </mat-form-field>
    </div>

    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    @if (!carregando() && !midias().length) {
      <app-empty-state
        icone="photo_library"
        titulo="Nenhuma imagem"
        descricao="Envie logos, banners e fotos para usar nos e-mails."
      />
    } @else {
      <ul class="grade">
        @for (m of midias(); track m.id) {
          <li class="cartao">
            <a
              [href]="m.url"
              target="_blank"
              rel="noopener"
              class="miniatura"
              [attr.aria-label]="'Abrir ' + m.nomeArquivo"
            >
              <img [src]="m.url" [alt]="m.nomeArquivo" loading="lazy" />
            </a>
            <div class="info">
              <span class="nome" [title]="m.nomeArquivo">{{ m.nomeArquivo }}</span>
              <span class="meta">
                {{ m.largura }} × {{ m.altura }} · {{ m.tamanhoBytes / 1024 | number: '1.0-0' }} KB
                ·
                {{ m.criadoEm | date: 'dd/MM/yyyy' }}
              </span>
            </div>
            <div class="acoes">
              <button
                mat-icon-button
                type="button"
                (click)="copiar(m)"
                matTooltip="Copiar endereço"
                aria-label="Copiar endereço"
              >
                <mat-icon>link</mat-icon>
              </button>
              <button
                mat-icon-button
                type="button"
                (click)="excluir(m)"
                matTooltip="Tirar da biblioteca"
                aria-label="Tirar da biblioteca"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          </li>
        }
      </ul>
      <mat-paginator
        [length]="total()"
        [pageIndex]="pagina()"
        [pageSize]="tamanho()"
        [pageSizeOptions]="[24, 48, 96]"
        (page)="paginar($event)"
        aria-label="Páginas de imagens"
      />
    }
  `,
  styles: `
    .topo {
      display: flex;
      gap: 16px;
      align-items: flex-start;
      flex-wrap: wrap;
      margin-bottom: var(--nx-space-4);
    }
    .upload {
      flex: 2 1 320px;
    }
    .busca {
      flex: 1 1 220px;
    }
    .grade {
      list-style: none;
      padding: 0;
      margin: 0 0 16px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 16px;
    }
    .cartao {
      display: flex;
      flex-direction: column;
      background: var(--nx-surface, var(--nx-neutral-0));
      border: 1px solid var(--nx-border, var(--nx-neutral-200));
      border-radius: 12px;
      overflow: hidden;
    }
    .miniatura {
      display: block;
      background: var(--nx-neutral-50);
      img {
        display: block;
        width: 100%;
        aspect-ratio: 4 / 3;
        object-fit: contain;
      }
    }
    .info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 10px 12px 0;
      min-width: 0;
    }
    .nome {
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      font-size: 12px;
      color: var(--nx-text-muted, var(--nx-slate));
    }
    .acoes {
      display: flex;
      justify-content: flex-end;
      padding: 0 4px 4px;
    }
  `,
})
export class MidiasLista {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);

  protected readonly midias = signal<Midia[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly tamanho = signal(24);
  protected readonly carregando = signal(false);
  protected readonly enviando = signal(false);
  protected termo = '';
  private espera?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      if (this.unidadeAtual.id()) untracked(() => this.carregar());
    });
  }

  carregar(): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.carregando.set(true);
    this.service.midias(id, this.termo, this.pagina(), this.tamanho()).subscribe({
      next: (p) => {
        this.midias.set(p.content);
        this.total.set(p.page.totalElements);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected buscar(t: string): void {
    this.termo = t;
    clearTimeout(this.espera);
    this.espera = setTimeout(() => {
      this.pagina.set(0);
      this.carregar();
    }, 250);
  }

  protected paginar(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.tamanho.set(e.pageSize);
    this.carregar();
  }

  protected enviar(arquivo: File): void {
    const id = this.unidadeAtual.id();
    if (!id) return;
    this.enviando.set(true);
    this.service.enviarMidia(id, arquivo).subscribe({
      next: (m) => {
        this.enviando.set(false);
        this.notificacao.sucesso(`${m.nomeArquivo} enviada (${m.largura} × ${m.altura}).`);
        this.pagina.set(0);
        this.carregar();
      },
      error: () => this.enviando.set(false),
    });
  }

  protected async copiar(m: Midia): Promise<void> {
    try {
      await navigator.clipboard.writeText(m.url);
      this.notificacao.sucesso('Endereço da imagem copiado.');
    } catch {
      this.notificacao.info(m.url);
    }
  }

  protected excluir(m: Midia): void {
    confirmar(this.dialog, {
      titulo: `Tirar ${m.nomeArquivo} da biblioteca?`,
      mensagem:
        'A imagem some da biblioteca, mas continua aparecendo nos e-mails que já foram enviados com ela.',
      confirmar: 'Tirar da biblioteca',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirMidia(m.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Imagem retirada da biblioteca.');
        this.carregar();
      });
  }
}
