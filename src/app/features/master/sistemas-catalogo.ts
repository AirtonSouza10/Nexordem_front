import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EmptyState, PageHeader, StatusBadge } from '../../shared/ui';
import { SistemaDialog } from './master-dialogs';
import { SistemaCatalogo, SistemaRequest } from './master.models';
import { MasterService } from './master.service';

/** Catalogo de sistemas da plataforma: como cada sistema aparece para as empresas e na pagina publica. */
@Component({
  selector: 'app-sistemas-catalogo',
  imports: [MatButtonModule, MatIconModule, PageHeader, StatusBadge, EmptyState],
  template: `
    <app-page-header
      titulo="Catálogo de sistemas"
      subtitulo="Nome, descrição e aparência de cada sistema da plataforma"
    />

    @if (sistemas().length) {
      <ul class="grade">
        @for (s of sistemas(); track s.id) {
          <li class="cartao" [class.inativo]="!s.ativo">
            <div class="topo">
              <span class="icone" [style.background]="s.cor" aria-hidden="true">
                <mat-icon>{{ s.icone }}</mat-icon>
              </span>
              <div class="titulos">
                <h2>{{ s.nome }}</h2>
                <span class="codigo">{{ s.codigo }}</span>
              </div>
            </div>
            <p class="descricao">{{ s.descricaoCurta }}</p>
            <div class="selos">
              <app-status-badge
                [status]="s.ativo ? 'ATIVO' : 'INATIVO'"
                [rotulo]="s.ativo ? 'Ativo' : 'Inativo'"
              />
              <span class="selo">
                <mat-icon aria-hidden="true">{{ s.naLanding ? 'public' : 'public_off' }}</mat-icon>
                {{ s.naLanding ? 'Na página pública' : 'Fora da página pública' }}
              </span>
              <span class="selo">
                <mat-icon aria-hidden="true">apartment</mat-icon>
                {{ s.empresas }} {{ s.empresas === 1 ? 'empresa' : 'empresas' }}
              </span>
            </div>
            <div class="rodape">
              <button mat-stroked-button type="button" (click)="editar(s)">
                <mat-icon>edit</mat-icon> Editar
              </button>
            </div>
          </li>
        }
      </ul>
    } @else {
      <app-empty-state icone="apps" titulo="Nenhum sistema no catálogo." />
    }
  `,
  styles: `
    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: var(--nx-space-4);
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .cartao {
      display: flex;
      flex-direction: column;
      gap: var(--nx-space-3);
      padding: var(--nx-space-5);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-surface);
      box-shadow: var(--nx-shadow-xs);
    }
    .cartao.inativo .topo,
    .cartao.inativo .descricao {
      opacity: 0.6;
    }
    .topo {
      display: flex;
      align-items: center;
      gap: var(--nx-space-3);
    }
    .icone {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 48px;
      height: 48px;
      border-radius: var(--nx-radius-md);
      color: #fff;
    }
    h2 {
      margin: 0;
      font-size: var(--nx-text-lg);
      font-weight: var(--nx-weight-semibold);
    }
    .codigo {
      font-size: var(--nx-text-xs);
      color: var(--nx-text-muted);
      font-family: var(--nx-font-mono, monospace);
    }
    .descricao {
      margin: 0;
      color: var(--nx-text-muted);
      line-height: var(--nx-leading-normal);
    }
    .selos {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--nx-space-2) var(--nx-space-3);
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .selo {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
    }
    .rodape {
      margin-top: auto;
    }
    @media (max-width: 599.98px) {
      .grade {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class SistemasCatalogo {
  private readonly service = inject(MasterService);
  private readonly dialog = inject(MatDialog);
  private readonly aviso = inject(NotificacaoService);
  protected readonly sistemas = signal<SistemaCatalogo[]>([]);

  constructor() {
    this.service.sistemas().subscribe((l) => this.sistemas.set(l));
  }

  editar(s: SistemaCatalogo): void {
    this.dialog
      .open(SistemaDialog, { data: s, autoFocus: 'first-tabbable', maxWidth: '560px' })
      .afterClosed()
      .subscribe((dto: SistemaRequest | undefined) => {
        if (dto) {
          this.service.atualizarSistema(s.id, dto).subscribe((novo) => {
            this.sistemas.update((l) => l.map((x) => (x.id === novo.id ? novo : x)));
            this.aviso.sucesso('Sistema atualizado.');
          });
        }
      });
  }
}
