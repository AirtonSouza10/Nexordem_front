import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { switchMap } from 'rxjs';
import { NotificacaoService } from '../../../shared/notificacao.service';
import {
  CertificadoTemplate,
  EditorCertificadoService,
  VersaoTemplate,
} from '../editor-certificado/editor-certificado.service';
import { VisualizadorPdf } from '../visualizador-pdf';

export interface DadosVersoes {
  template: CertificadoTemplate;
  /** Aviso extra ao restaurar (ex.: o editor tem alteracoes nao salvas). */
  avisoRestaurar?: string;
}

/** Historico de versoes do modelo: ver o PDF de cada uma e restaurar (gera uma versao nova). */
@Component({
  selector: 'app-versoes-dialog',
  imports: [
    DatePipe,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatProgressBarModule,
    VisualizadorPdf,
  ],
  template: `
    <h2 mat-dialog-title>Versões de "{{ t.nome }}"</h2>
    <mat-dialog-content>
      <div class="corpo">
        <ul class="lista" role="listbox" aria-label="Versões">
          @for (v of versoes(); track v.versao) {
            <li
              role="option"
              tabindex="0"
              [attr.aria-selected]="escolhida() === v.versao"
              [class.escolhida]="escolhida() === v.versao"
              (click)="ver(v.versao)"
              (keydown.enter)="ver(v.versao)"
              (keydown.space)="ver(v.versao); $event.preventDefault()"
            >
              <strong>Versão {{ v.versao }}</strong>
              @if (v.versao === t.versaoAtual) {
                <span class="chip">Atual</span>
              }
              <small>{{ v.criadoEm | date: "dd/MM/yyyy 'às' HH:mm" }}</small>
            </li>
          }
        </ul>
        <div class="previa">
          @if (gerando()) {
            <mat-progress-bar mode="indeterminate" aria-label="Gerando o PDF da versão" />
          }
          <app-visualizador-pdf [pdf]="pdf()" />
        </div>
      </div>
      @if (dados.avisoRestaurar && podeRestaurar()) {
        <p class="aviso">{{ dados.avisoRestaurar }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Fechar</button>
      @if (podeRestaurar()) {
        <button mat-flat-button type="button" (click)="restaurar()" [disabled]="restaurando()">
          <mat-icon>history</mat-icon> Restaurar a versão {{ escolhida() }}
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .corpo {
      display: grid;
      grid-template-columns: 220px 1fr;
      gap: var(--nx-space-3);
      min-height: 60vh;
    }
    .lista {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 65vh;
      overflow: auto;
    }
    .lista li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      padding: 10px 12px;
      border: 1px solid var(--nx-border);
      border-radius: 10px;
      cursor: pointer;
    }
    .lista li:focus-visible {
      outline: 2px solid var(--nx-primary);
    }
    .lista li.escolhida {
      border-color: var(--nx-primary);
      box-shadow: inset 3px 0 0 var(--nx-primary);
    }
    .lista small {
      width: 100%;
      color: var(--nx-text-muted);
    }
    .chip {
      font-size: 0.72rem;
      padding: 1px 8px;
      border-radius: 999px;
      background: var(--nx-surface-muted);
    }
    .previa {
      --altura: 60vh;
      min-width: 0;
    }
    .aviso {
      color: var(--nx-warning-text);
      margin: var(--nx-space-2) 0 0;
    }
    @media (max-width: 700px) {
      .corpo {
        grid-template-columns: 1fr;
      }
      .lista {
        flex-direction: row;
        overflow-x: auto;
      }
      .lista li {
        flex: 0 0 170px;
      }
      .previa {
        --altura: 50vh;
      }
    }
  `,
})
export class VersoesDialog {
  protected readonly dados = inject<DadosVersoes>(MAT_DIALOG_DATA);
  protected readonly t = this.dados.template;
  private readonly api = inject(EditorCertificadoService);
  private readonly notificacao = inject(NotificacaoService);
  private readonly ref = inject(MatDialogRef<VersoesDialog, CertificadoTemplate>);

  protected readonly versoes = signal<VersaoTemplate[]>([]);
  protected readonly escolhida = signal(this.t.versaoAtual);
  protected readonly pdf = signal<Blob | null>(null);
  protected readonly gerando = signal(false);
  protected readonly restaurando = signal(false);
  private pedido = 0;

  constructor() {
    this.api.versoes(this.t.id).subscribe((l) => this.versoes.set(l));
    this.ver(this.t.versaoAtual);
  }

  protected podeRestaurar(): boolean {
    return this.t.podeEditar && this.escolhida() !== this.t.versaoAtual;
  }

  protected ver(versao: number): void {
    this.escolhida.set(versao);
    this.gerando.set(true);
    const n = ++this.pedido;
    this.api
      .versao(this.t.id, versao)
      .pipe(switchMap((d) => this.api.pdf(d, { unidadeId: this.t.unidadeId })))
      .subscribe({
        next: (b) => {
          if (n !== this.pedido) return;
          this.pdf.set(b);
          this.gerando.set(false);
        },
        error: () => n === this.pedido && this.gerando.set(false),
      });
  }

  protected restaurar(): void {
    const v = this.escolhida();
    this.restaurando.set(true);
    this.api.restaurar(this.t.id, v).subscribe({
      next: (r) => {
        this.notificacao.sucesso(`Versão ${v} restaurada como versão ${r.versaoAtual}.`);
        this.ref.close(r);
      },
      error: () => this.restaurando.set(false),
    });
  }
}
