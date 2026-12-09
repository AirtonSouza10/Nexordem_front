import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RegraDesconto, resumoCriterio, resumoDesconto } from '../../core/models/eventos.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EventosService } from '../eventos/eventos.service';

/** Escolhe descontos padrao para copiar para o evento. */
@Component({
  selector: 'app-importar-dialog',
  imports: [MatDialogModule, MatCheckboxModule, MatButtonModule, MatProgressBarModule],
  template: `
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <h2 mat-dialog-title>Usar descontos padrão</h2>
    <mat-dialog-content>
      <p class="ajuda">
        Os descontos escolhidos são copiados para este evento. Depois você pode ajustá-los aqui sem
        mudar o padrão.
      </p>
      <ul class="lista">
        @for (m of modelos(); track m.id) {
          <li>
            <mat-checkbox [checked]="escolhidos().has(m.id)" (change)="alternar(m.id)">
              <strong>{{ m.nome }}</strong> · {{ desconto(m) }}
              <span class="secundario"
                >{{ criterio(m) }} · {{ m.unidadeNome ?? 'Todas as unidades' }}</span
              >
            </mat-checkbox>
          </li>
        } @empty {
          @if (!carregando()) {
            <li class="secundario">
              Nenhum desconto padrão disponível para a unidade deste evento.
            </li>
          }
        }
      </ul>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button (click)="importar()" [disabled]="!escolhidos().size || carregando()">
        Copiar {{ escolhidos().size || '' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .lista {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: min(560px, 82vw);
    }
    .ajuda,
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--nx-text-muted);
    }
    .secundario {
      display: block;
    }
  `,
})
export class ImportarDialog {
  private readonly eventoId = inject<number>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ImportarDialog>);
  private readonly service = inject(EventosService);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly desconto = resumoDesconto;
  protected readonly criterio = resumoCriterio;
  protected readonly modelos = signal<RegraDesconto[]>([]);
  protected readonly escolhidos = signal(new Set<number>());
  protected readonly carregando = signal(true);

  constructor() {
    this.service.modelosDeDesconto(this.eventoId).subscribe({
      next: (l) => {
        this.modelos.set(l);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  alternar(id: number): void {
    const s = new Set(this.escolhidos());
    if (s.has(id)) s.delete(id);
    else s.add(id);
    this.escolhidos.set(s);
  }

  importar(): void {
    this.carregando.set(true);
    this.service.importarRegras(this.eventoId, [...this.escolhidos()]).subscribe({
      next: (l) => {
        this.notificacao.sucesso(`${l.length} desconto(s) copiado(s) para o evento.`);
        this.ref.close(l);
      },
      error: () => this.carregando.set(false),
    });
  }
}
