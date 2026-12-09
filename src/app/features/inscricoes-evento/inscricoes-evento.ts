import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, filter } from 'rxjs';
import { Evento } from '../../core/models/eventos.models';
import {
  InscricaoEventoResumo,
  NOME_ORIGEM,
  NOME_STATUS_COMPROVANTE,
  NOME_STATUS_INSCRICAO,
  ResumoInscricoes,
  StatusInscricao,
} from '../../core/models/inscricoes-evento.models';
import { ExportacaoService } from '../../shared/exportacao.service';
import { EventosService } from '../eventos/eventos.service';
import { PrecosService } from '../precos/precos.service';
import { InscricaoDetalheDialog } from './inscricao-detalhe-dialog';
import { InscricaoManualDialog } from './inscricao-manual-dialog';
import { InscricoesEventoService } from './inscricoes-evento.service';
import { LoteInscricoesDialog } from './lote-inscricoes-dialog';

/** Inscricoes de um evento (equipe): resumo, filtros, cartoes e acoes em lote. */
@Component({
  selector: 'app-inscricoes-evento',
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    MatProgressBarModule,
  ],
  templateUrl: './inscricoes-evento.html',
  styleUrls: ['../../shared/lista.scss', './inscricoes-evento.scss'],
  styles: `
    .cabecalho .titulos {
      display: flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      flex: 1 1 300px;
    }
    .cabecalho h1 {
      overflow-wrap: anywhere;
    }
    .contadores {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;
    }
    .contador {
      display: flex;
      flex-direction: column;
      padding: 8px 14px;
      border-radius: 12px;
      cursor: pointer;
      border: 1px solid var(--mat-sys-outline-variant);
      background: var(--mat-sys-surface);
      font: inherit;
      color: inherit;
      text-align: left;
      min-width: 110px;
    }
    .contador strong {
      font: var(--mat-sys-title-large);
    }
    .contador.ativo {
      border-color: var(--mat-sys-primary);
      box-shadow: inset 0 0 0 1px var(--mat-sys-primary);
    }
    .grade {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 8px;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
    }
    .cartao {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 12px 16px;
      border-radius: 12px;
      border: 1px solid var(--mat-sys-outline-variant);
      background: var(--mat-sys-surface);
      cursor: pointer;
      text-align: left;
      font: inherit;
      color: inherit;
      min-width: 0;
      overflow-wrap: anywhere;
      width: 100%;
    }
    .cartao:hover {
      box-shadow: var(--mat-sys-level1);
    }
    .linha-topo {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      align-items: flex-start;
    }
    .nome {
      font: var(--mat-sys-title-small);
    }
    .valor {
      font: var(--mat-sys-label-large);
      white-space: nowrap;
    }
    .aviso-fim {
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--mat-sys-surface-container-high);
      margin-bottom: 12px;
    }
  `,
})
export class InscricoesEvento {
  /** Parametro da rota. */
  readonly id = input.required<string>();

  private readonly service = inject(InscricoesEventoService);
  private readonly eventos = inject(EventosService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  protected readonly precos = inject(PrecosService);
  protected readonly exportacao = inject(ExportacaoService);

  protected readonly nomeStatus = NOME_STATUS_INSCRICAO;
  protected readonly nomeOrigem = NOME_ORIGEM;
  protected readonly nomeComprovante = NOME_STATUS_COMPROVANTE;
  protected readonly status = Object.keys(NOME_STATUS_INSCRICAO) as StatusInscricao[];
  protected readonly tamanho = 30;

  protected readonly evento = signal<Evento | null>(null);
  protected readonly dados = signal<InscricaoEventoResumo[]>([]);
  protected readonly resumo = signal<ResumoInscricoes>({});
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(false);
  protected readonly encerrado = computed(() => {
    const s = this.evento()?.status;
    return s === 'FINALIZADO' || s === 'CANCELADO';
  });
  protected readonly ativas = computed(() => {
    const r = this.resumo();
    return (r.CONFIRMADA ?? 0) + (r.PENDENTE_PAGAMENTO ?? 0) + (r.PENDENTE_APROVACAO ?? 0);
  });

  protected readonly filtros = inject(FormBuilder).group({
    termo: [''],
    status: [null as StatusInscricao | null],
    categoriaId: [null as number | null],
  });

  constructor() {
    this.precos.carregarCategorias();
    effect(() => {
      const id = Number(this.id());
      this.eventos.buscar(id).subscribe({
        next: (e) => {
          if (e.papel === 'CHECKIN') {
            this.router.navigate(['/eventos', id]);
            return;
          }
          this.evento.set(e);
          this.recarregar();
        },
        error: () => this.router.navigate(['/eventos']),
      });
    });
    this.filtros.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.pagina.set(0);
      this.carregar();
    });
  }

  private eventoId(): number {
    return Number(this.id());
  }

  recarregar(): void {
    this.carregar();
    this.service.resumo(this.eventoId()).subscribe((r) => this.resumo.set(r));
  }

  private carregar(): void {
    const v = this.filtros.getRawValue();
    this.carregando.set(true);
    this.service
      .listar(this.eventoId(), {
        termo: v.termo?.trim() || null,
        status: v.status,
        categoriaId: v.categoriaId,
        page: this.pagina(),
        size: this.tamanho,
      })
      .subscribe({
        next: (p) => {
          this.dados.set(p.content);
          this.total.set(p.page.totalElements);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }

  filtrarStatus(s: StatusInscricao | null): void {
    const atual = this.filtros.controls.status.value;
    this.filtros.controls.status.setValue(atual === s ? null : s);
  }

  mudarPagina(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.carregar();
  }

  abrir(i: InscricaoEventoResumo): void {
    this.dialog
      .open(InscricaoDetalheDialog, {
        data: { eventoId: this.eventoId(), inscricaoId: i.id, somenteLeitura: this.encerrado() },
        maxWidth: '96vw',
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.recarregar());
  }

  nova(): void {
    this.dialog
      .open(InscricaoManualDialog, {
        data: { eventoId: this.eventoId(), gratuito: this.evento()?.gratuito ?? true },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.recarregar());
  }

  emLote(modo: 'comissao' | 'planilha'): void {
    const e = this.evento()!;
    this.dialog
      .open(LoteInscricoesDialog, {
        data: { eventoId: e.id, unidadeId: e.unidadeId, comissaoId: e.comissaoId, modo },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.recarregar());
  }

  exportar(): void {
    const v = this.filtros.getRawValue();
    this.service.exportar(this.eventoId(), {
      termo: v.termo?.trim() || null,
      status: v.status,
      categoriaId: v.categoriaId,
    });
  }
}
