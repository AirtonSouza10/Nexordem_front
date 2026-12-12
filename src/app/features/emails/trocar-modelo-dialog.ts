import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { firstValueFrom } from 'rxjs';
import {
  EmailEventoTemplate,
  FinalidadeEmailEvento,
  ModeloEmailEvento,
} from '../../core/models/emails.models';
import { EmailsService } from './emails.service';

export interface DadosTrocarModelo {
  eventoId: number;
  finalidade: FinalidadeEmailEvento;
  rotulo: string;
}

/** Galeria do "Trocar modelo": escolhe outro visual para o e-mail do evento (fecha com o template novo). */
@Component({
  selector: 'app-trocar-modelo-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, MatProgressBarModule],
  template: `
    <h2 mat-dialog-title>Trocar modelo · {{ dados.rotulo }}</h2>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <mat-dialog-content>
      <p class="secundario">
        O conteúdo atual deste e-mail será substituído pelo modelo escolhido. A versão anterior fica
        guardada no histórico.
      </p>
      @if (!carregando() && !modelos().length) {
        <p>Nenhum modelo disponível para este e-mail.</p>
      }
      <ul class="grade" role="list">
        @for (m of modelos(); track m.id) {
          <li>
            <button
              type="button"
              class="cartao"
              [class.escolhido]="escolhido()?.id === m.id"
              [attr.aria-pressed]="escolhido()?.id === m.id"
              (click)="escolhido.set(m)"
            >
              <span class="mini">
                @if (m.thumbnailUrl) {
                  <img [src]="m.thumbnailUrl" [alt]="'Miniatura de ' + m.nome" loading="lazy" />
                } @else {
                  <mat-icon aria-hidden="true">mail</mat-icon>
                }
              </span>
              <span class="nome">{{ m.nome }}</span>
              <span class="selos">
                @if (m.padrao) {
                  <span class="selo padrao">Padrão</span>
                }
                @if (m.sistema) {
                  <span class="selo">Fábrica</span>
                } @else {
                  <span class="selo">Da unidade</span>
                }
              </span>
              @if (m.descricao) {
                <span class="desc">{{ m.descricao }}</span>
              }
            </button>
          </li>
        }
      </ul>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button
        mat-flat-button
        type="button"
        (click)="usar()"
        [disabled]="!escolhido() || aplicando()"
      >
        <mat-icon>check</mat-icon> Usar este modelo
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .secundario {
      color: var(--mat-sys-on-surface-variant);
      margin-top: 0;
    }
    .grade {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 16px;
    }
    .cartao {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px;
      text-align: left;
      font: inherit;
      color: inherit;
      background: var(--mat-sys-surface);
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 12px;
      cursor: pointer;
    }
    .cartao:hover {
      border-color: var(--mat-sys-primary);
    }
    .cartao:focus-visible {
      outline: 3px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
    .cartao.escolhido {
      border: 2px solid var(--mat-sys-primary);
      padding: 9px;
      background: color-mix(in srgb, var(--mat-sys-primary) 6%, transparent);
    }
    .mini {
      display: flex;
      align-items: center;
      justify-content: center;
      aspect-ratio: 3 / 4;
      overflow: hidden;
      border-radius: 8px;
      background: var(--mat-sys-surface-container);
    }
    .mini img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top;
    }
    .nome {
      font-weight: 600;
    }
    .selos {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .selo {
      font-size: 11px;
      padding: 1px 8px;
      border-radius: 999px;
      background: var(--mat-sys-surface-container-high);
    }
    .selo.padrao {
      background: #d1fae5;
      color: #065f46;
    }
    .desc {
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class TrocarModeloDialog implements OnInit {
  protected readonly dados = inject<DadosTrocarModelo>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<TrocarModeloDialog, EmailEventoTemplate>);
  private readonly emails = inject(EmailsService);

  protected readonly modelos = signal<ModeloEmailEvento[]>([]);
  protected readonly escolhido = signal<ModeloEmailEvento | null>(null);
  protected readonly carregando = signal(true);
  protected readonly aplicando = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      this.modelos.set(
        await firstValueFrom(this.emails.modelosEvento(this.dados.eventoId, this.dados.finalidade)),
      );
    } catch {
      // erro avisado pelo interceptor
    } finally {
      this.carregando.set(false);
    }
  }

  protected async usar(): Promise<void> {
    const m = this.escolhido();
    if (!m) return;
    this.aplicando.set(true);
    try {
      const t = await firstValueFrom(
        this.emails.usarModeloEvento(this.dados.eventoId, this.dados.finalidade, m.id),
      );
      this.ref.close(t);
    } catch {
      this.aplicando.set(false);
    }
  }
}
