import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { EventoResumo } from '../../../core/models/eventos.models';
import { EventosService } from '../../eventos/eventos.service';
import { DesignCertificado } from '../render/design-certificado';
import { VisualizadorPdf } from '../visualizador-pdf';
import { EditorCertificadoService, OpcoesDados } from './editor-certificado.service';

export interface DadosPreviaPdf {
  design: DesignCertificado;
  opcoes: OpcoesDados;
}

type Fonte = 'exemplo' | 'pessoa' | 'longo';

/**
 * Previa em PDF (o arquivo final, gerado pelo servidor) com dados de exemplo, com uma pessoa inscrita num evento ou
 * com o nome longo de teste. Ao fechar devolve a escolha, para o editor mostrar os mesmos dados.
 */
@Component({
  selector: 'app-previa-pdf-dialog',
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatRadioModule,
    MatSelectModule,
    VisualizadorPdf,
  ],
  template: `
    <h2 mat-dialog-title>Prévia em PDF</h2>
    <mat-dialog-content>
      <div class="opcoes">
        <mat-radio-group [(ngModel)]="fonte" aria-label="Dados da prévia" class="radios">
          <mat-radio-button value="exemplo">Dados de exemplo</mat-radio-button>
          <mat-radio-button value="pessoa">Uma pessoa inscrita num evento</mat-radio-button>
          <mat-radio-button value="longo">Nome longo de teste</mat-radio-button>
        </mat-radio-group>
        @if (fonte === 'pessoa') {
          <div class="pessoa">
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>Evento</mat-label>
              <mat-select [(ngModel)]="eventoId">
                @for (e of eventos(); track e.id) {
                  <mat-option [value]="e.id">{{ e.titulo }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>Código da inscrição</mat-label>
              <input
                matInput
                [(ngModel)]="inscricao"
                maxlength="40"
                placeholder="EVT-…"
                (keyup.enter)="gerar()"
              />
            </mat-form-field>
          </div>
        }
        <button
          mat-flat-button
          type="button"
          (click)="gerar()"
          [disabled]="gerando() || (fonte === 'pessoa' && (!eventoId || !inscricao.trim()))"
        >
          <mat-icon>picture_as_pdf</mat-icon> Gerar PDF
        </button>
      </div>
      @if (gerando()) {
        <mat-progress-bar mode="indeterminate" aria-label="Gerando o PDF" />
      }
      @if (pdf()) {
        <app-visualizador-pdf [pdf]="pdf()" />
        <p class="so-celular">
          <button mat-stroked-button type="button" (click)="abrir()">
            <mat-icon>open_in_new</mat-icon> Abrir PDF
          </button>
        </p>
      } @else if (!gerando()) {
        <p class="ajuda">
          Escolha os dados e gere o PDF. É exatamente o arquivo que a pessoa vai receber.
        </p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="baixar()" [disabled]="!pdf()">
        <mat-icon>download</mat-icon> Baixar
      </button>
      <button mat-button type="button" mat-dialog-close>Fechar</button>
      <button mat-flat-button type="button" (click)="fechar()" [disabled]="!pdf()">
        Mostrar estes dados no editor
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .opcoes {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin-bottom: 12px;
    }
    .radios {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
    }
    .pessoa {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      flex: 1 1 100%;
    }
    .pessoa mat-form-field {
      flex: 1 1 220px;
    }
    app-visualizador-pdf {
      --altura: 60vh;
    }
    .ajuda {
      color: var(--nx-text-muted);
    }
    .so-celular {
      display: none;
    }
    @media (max-width: 599px) {
      .so-celular {
        display: block;
      }
    }
  `,
})
export class PreviaPdfDialog implements OnInit {
  private readonly dados = inject<DadosPreviaPdf>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<PreviaPdfDialog, OpcoesDados>);
  private readonly api = inject(EditorCertificadoService);
  private readonly eventosApi = inject(EventosService);
  private readonly destroy = inject(DestroyRef);

  protected fonte: Fonte = this.dados.opcoes.nomeLongo
    ? 'longo'
    : this.dados.opcoes.inscricao
      ? 'pessoa'
      : 'exemplo';
  protected eventoId: number | null = this.dados.opcoes.eventoId ?? null;
  protected inscricao = this.dados.opcoes.inscricao ?? '';
  protected readonly eventos = signal<EventoResumo[]>([]);
  protected readonly gerando = signal(false);
  protected readonly pdf = signal<Blob | null>(null);
  /** Ultima escolha que gerou PDF (a que o editor passa a usar). */
  private gerado: OpcoesDados | null = null;

  ngOnInit(): void {
    this.eventosApi
      .listar({ unidadeId: this.dados.opcoes.unidadeId, size: 100 })
      .subscribe((p) => this.eventos.set(p.content));
    void this.gerar();
    this.destroy.onDestroy(() => this.pdf.set(null));
  }

  private opcoes(): OpcoesDados {
    return {
      unidadeId: this.dados.opcoes.unidadeId,
      eventoId: this.fonte === 'pessoa' ? this.eventoId : null,
      inscricao: this.fonte === 'pessoa' ? this.inscricao.trim() : null,
      nomeLongo: this.fonte === 'longo',
    };
  }

  protected async gerar(): Promise<void> {
    if (this.fonte === 'pessoa' && (!this.eventoId || !this.inscricao.trim())) return;
    this.gerando.set(true);
    const opcoes = this.opcoes();
    try {
      this.pdf.set(await firstValueFrom(this.api.pdf(this.dados.design, opcoes)));
      this.gerado = opcoes;
    } catch {
      this.pdf.set(null);
      this.gerado = null;
    } finally {
      this.gerando.set(false);
    }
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
    a.download = 'previa-certificado.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  protected fechar(): void {
    this.ref.close(this.gerado ?? undefined);
  }
}
