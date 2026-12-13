import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ElementoCertificado } from '../render/design-certificado';
import { EstadoEditor, rotulo } from './estado-editor';

const ICONE: Record<ElementoCertificado['tipo'], string> = {
  texto: 'title',
  imagem: 'image',
  forma: 'category',
  qrcode: 'qr_code_2',
  assinatura: 'draw',
  assinaturas: 'groups',
  logotipo: 'verified',
  moldura: 'filter_frames',
  programacao: 'event_note',
};

/** Camadas da pagina: a de cima na lista fica por cima no certificado. Arraste para mudar a ordem. */
@Component({
  selector: 'app-painel-camadas',
  imports: [CdkDropList, CdkDrag, CdkDragHandle, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="ordem" role="toolbar" aria-label="Ordem das camadas">
      <button
        mat-icon-button
        type="button"
        (click)="estado().ordenar('frente')"
        [disabled]="!temSelecao()"
        matTooltip="Trazer para a frente (Ctrl+Shift+↑)"
        aria-label="Trazer para a frente"
      >
        <mat-icon>flip_to_front</mat-icon>
      </button>
      <button
        mat-icon-button
        type="button"
        (click)="estado().ordenar('subir')"
        [disabled]="!temSelecao()"
        matTooltip="Subir uma camada (Ctrl+↑)"
        aria-label="Subir uma camada"
      >
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button
        mat-icon-button
        type="button"
        (click)="estado().ordenar('descer')"
        [disabled]="!temSelecao()"
        matTooltip="Descer uma camada (Ctrl+↓)"
        aria-label="Descer uma camada"
      >
        <mat-icon>arrow_downward</mat-icon>
      </button>
      <button
        mat-icon-button
        type="button"
        (click)="estado().ordenar('tras')"
        [disabled]="!temSelecao()"
        matTooltip="Enviar para trás (Ctrl+Shift+↓)"
        aria-label="Enviar para trás"
      >
        <mat-icon>flip_to_back</mat-icon>
      </button>
    </div>
    <ul cdkDropList (cdkDropListDropped)="soltar($event)" aria-label="Camadas">
      @for (e of lista(); track e.id) {
        <li cdkDrag [class.selecionada]="sel().has(e.id)" [class.oculta]="e.oculto">
          <mat-icon cdkDragHandle class="pegador" aria-hidden="true">drag_indicator</mat-icon>
          <button
            type="button"
            class="nome"
            (click)="clicar($event, e.id)"
            [attr.aria-pressed]="sel().has(e.id)"
          >
            <mat-icon aria-hidden="true">{{ icone[e.tipo] }}</mat-icon>
            <span>{{ rotulo(e) }}</span>
          </button>
          <button
            mat-icon-button
            type="button"
            class="pequeno"
            (click)="alternar(e.id, 'oculto')"
            [attr.aria-label]="(e.oculto ? 'Mostrar ' : 'Esconder ') + rotulo(e)"
            [matTooltip]="e.oculto ? 'Mostrar' : 'Esconder'"
          >
            <mat-icon>{{ e.oculto ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          <button
            mat-icon-button
            type="button"
            class="pequeno"
            (click)="alternar(e.id, 'travado')"
            [attr.aria-label]="(e.travado ? 'Destravar ' : 'Travar ') + rotulo(e)"
            [matTooltip]="e.travado ? 'Destravar' : 'Travar'"
          >
            <mat-icon>{{ e.travado ? 'lock' : 'lock_open' }}</mat-icon>
          </button>
        </li>
      } @empty {
        <li class="vazio">Nenhum elemento nesta página.</li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      font-size: 0.85rem;
    }
    .ordem {
      display: flex;
      gap: 2px;
      padding: 6px 8px;
      border-bottom: 1px solid var(--nx-border);
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 4px 0;
    }
    li {
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 0 6px 0 2px;
      background: var(--nx-surface);
      border-left: 3px solid transparent;
    }
    li.selecionada {
      background: color-mix(in srgb, var(--nx-primary) 10%, var(--nx-surface));
      border-left-color: var(--nx-primary);
    }
    li.oculta .nome {
      color: var(--nx-text-muted);
      font-style: italic;
    }
    li.vazio {
      padding: 12px;
      color: var(--nx-text-muted);
    }
    .pegador {
      cursor: grab;
      color: var(--nx-text-muted);
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .nome {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      border: 0;
      background: none;
      font: inherit;
      color: inherit;
      text-align: left;
      padding: 7px 4px;
      cursor: pointer;
    }
    .nome span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .nome mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: var(--nx-text-muted);
      flex-shrink: 0;
    }
    .pequeno {
      --mat-icon-button-state-layer-size: 30px;
      width: 30px;
      height: 30px;
      padding: 3px;
    }
    .pequeno mat-icon {
      font-size: 18px;
    }
    .cdk-drag-preview {
      box-shadow: var(--nx-shadow-lg);
    }
    .cdk-drag-placeholder {
      opacity: 0.3;
    }
  `,
})
export class PainelCamadas {
  readonly estado = input.required<EstadoEditor>();
  protected readonly icone = ICONE;
  protected readonly rotulo = rotulo;
  /** De cima para baixo (o ultimo do design e o primeiro da lista). */
  protected readonly lista = computed(() => [...this.estado().pagina().elementos].reverse());
  protected readonly sel = computed(() => new Set(this.estado().selecao()));
  protected readonly temSelecao = computed(() => this.sel().size > 0);

  protected clicar(ev: MouseEvent, id: string): void {
    this.estado().selecionar(id, ev.shiftKey || ev.ctrlKey || ev.metaKey);
  }

  protected alternar(id: string, campo: 'oculto' | 'travado'): void {
    this.estado().atualizarElemento(id, (e) => {
      if (e[campo]) delete e[campo];
      else e[campo] = true;
    });
    if (campo === 'oculto') this.estado().selecao.update((s) => s.filter((x) => x !== id));
  }

  protected soltar(ev: CdkDragDrop<unknown>): void {
    if (ev.previousIndex === ev.currentIndex) return;
    const n = this.estado().pagina().elementos.length;
    // a lista esta invertida
    this.estado().moverCamada(n - 1 - ev.previousIndex, n - 1 - ev.currentIndex);
  }
}
