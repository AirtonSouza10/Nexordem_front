import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ModeloCertificado } from '../../../core/models/certificados.models';
import {
  CATEGORIAS_CERTIFICADO,
  CategoriaCertificado,
  CertificadoTemplate,
} from '../editor-certificado/editor-certificado.service';
import { MiniaturaTemplate } from './miniatura-template';

export interface DadosEscolherModelo {
  titulo: string;
  /** Rotulo da opcao "nenhum" (padrao da unidade ou igual ao dos participantes). */
  rotuloPadrao: string;
  templates: CertificadoTemplate[];
  modelosHtml: ModeloCertificado[];
  templateId: number | null;
  modeloId: number | null;
}

export interface EscolhaModelo {
  templateId: number | null;
  modeloId: number | null;
}

/** Escolhe o modelo de um tipo de certificado do evento: do editor visual, HTML (avancado) ou o padrao. */
@Component({
  selector: 'app-escolher-modelo-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, MatTabsModule, MiniaturaTemplate],
  template: `
    <h2 mat-dialog-title>{{ dados.titulo }}</h2>
    <mat-dialog-content>
      <button
        type="button"
        class="padrao"
        [class.escolhida]="!dados.templateId && !dados.modeloId"
        [attr.aria-pressed]="!dados.templateId && !dados.modeloId"
        (click)="escolher(null, null)"
      >
        <mat-icon aria-hidden="true">settings_backup_restore</mat-icon>
        {{ dados.rotuloPadrao }}
      </button>
      <mat-tab-group animationDuration="0ms" [selectedIndex]="dados.modeloId ? 1 : 0">
        <mat-tab label="Editor visual">
          @if (categorias().length > 1) {
            <div class="chips-filtro" role="group" aria-label="Filtrar por categoria">
              <button
                type="button"
                class="chip-filtro"
                [class.ativo]="!categoria()"
                [attr.aria-pressed]="!categoria()"
                (click)="categoria.set(null)"
              >
                Todas
              </button>
              @for (c of categorias(); track c.valor) {
                <button
                  type="button"
                  class="chip-filtro"
                  [class.ativo]="categoria() === c.valor"
                  [attr.aria-pressed]="categoria() === c.valor"
                  (click)="categoria.set(c.valor)"
                >
                  {{ c.rotulo }}
                </button>
              }
            </div>
          }
          <div class="grade">
            @for (t of visiveis(); track t.id) {
              <button
                type="button"
                class="opcao"
                [class.escolhida]="dados.templateId === t.id"
                [attr.aria-pressed]="dados.templateId === t.id"
                (click)="escolher(t.id, null)"
              >
                <app-miniatura-template [template]="t" />
                <strong>{{ t.nome }}</strong>
                <small>{{
                  t.eventoId
                    ? 'Deste evento'
                    : t.fabrica
                      ? 'Do sistema'
                      : (t.unidadeNome ?? 'Todas as unidades')
                }}</small>
              </button>
            } @empty {
              <p class="vazio">Nenhum modelo do editor visual disponível para esta unidade.</p>
            }
          </div>
        </mat-tab>
        <mat-tab label="HTML (avançado)">
          <ul class="lista">
            @for (m of dados.modelosHtml; track m.id) {
              <li>
                <button
                  type="button"
                  [class.escolhida]="dados.modeloId === m.id"
                  [attr.aria-pressed]="dados.modeloId === m.id"
                  (click)="escolher(null, m.id)"
                >
                  <mat-icon aria-hidden="true">{{
                    m.tipo === 'IMAGEM_FUNDO' ? 'image' : 'code'
                  }}</mat-icon>
                  <span>{{ m.nome }}</span>
                  <small>{{ m.unidadeNome ?? 'Todas as unidades' }}</small>
                </button>
              </li>
            }
          </ul>
        </mat-tab>
      </mat-tab-group>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .padrao,
    .opcao,
    .lista button {
      border: 1px solid var(--nx-border);
      border-radius: 12px;
      background: var(--nx-surface);
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .padrao:focus-visible,
    .opcao:focus-visible,
    .lista button:focus-visible {
      outline: 2px solid var(--nx-primary);
      outline-offset: 2px;
    }
    .escolhida {
      border-color: var(--nx-primary) !important;
      box-shadow: 0 0 0 2px var(--nx-primary);
    }
    .padrao {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      padding: 10px 12px;
      margin-bottom: var(--nx-space-2);
    }
    .chips-filtro {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: var(--nx-space-3) 3px 0;
    }
    .chip-filtro {
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid var(--nx-border);
      background: transparent;
      color: inherit;
      font: var(--mat-sys-label-large);
      cursor: pointer;
    }
    .chip-filtro.ativo {
      background: var(--nx-navy-50);
      color: var(--nx-navy);
      border-color: transparent;
    }
    .chip-filtro:focus-visible {
      outline: 2px solid var(--nx-primary);
      outline-offset: 2px;
    }
    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: var(--nx-space-3);
      padding: var(--nx-space-3) 3px;
    }
    .opcao {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: var(--nx-space-2);
    }
    .opcao app-miniatura-template {
      height: 105px;
      border-radius: 8px;
    }
    small {
      color: var(--nx-text-muted);
    }
    .lista {
      list-style: none;
      margin: 0;
      padding: var(--nx-space-3) 3px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .lista button {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 10px;
      width: 100%;
      padding: 10px 12px;
    }
    .lista small {
      margin-left: auto;
    }
    .vazio {
      color: var(--nx-text-muted);
    }
    @media (max-width: 600px) {
      .grade {
        grid-template-columns: repeat(2, 1fr);
      }
    }
  `,
})
export class EscolherModeloDialog {
  protected readonly dados = inject<DadosEscolherModelo>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EscolherModeloDialog, EscolhaModelo>);

  /** Categorias que tem modelo na lista (filtro "Termo de posse", "Palestrante"...). */
  protected readonly categorias = computed(() =>
    CATEGORIAS_CERTIFICADO.filter((c) => this.dados.templates.some((t) => t.categoria === c.valor)),
  );
  protected readonly categoria = signal<CategoriaCertificado | null>(null);
  protected readonly visiveis = computed(() => {
    const c = this.categoria();
    return c ? this.dados.templates.filter((t) => t.categoria === c) : this.dados.templates;
  });

  protected escolher(templateId: number | null, modeloId: number | null): void {
    this.ref.close({ templateId, modeloId });
  }
}
