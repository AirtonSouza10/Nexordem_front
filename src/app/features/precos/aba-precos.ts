import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, switchMap } from 'rxjs';
import { Comissao } from '../../core/models/comissoes.models';
import {
  Evento,
  LoteIngresso,
  RegraDesconto,
  ResultadoPreco,
  resumoDesconto,
} from '../../core/models/eventos.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { formatarCpf } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { ComissoesService } from '../comissoes/comissoes.service';
import { EventosService } from '../eventos/eventos.service';
import { ImportarDialog } from './importar-dialog';
import { LoteDialog } from './lote-dialog';
import { PrecosService } from './precos.service';
import { RegraCartao } from './regra-cartao';
import { RegraDialog } from './regra-dialog';

/** Aba "Ingressos e descontos": lotes, regras de desconto e simulador de preco. */
@Component({
  selector: 'app-aba-precos',
  imports: [
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressBarModule,
    RegraCartao,
  ],
  templateUrl: './aba-precos.html',
  styleUrl: './precos.scss',
  styles: `
    :host {
      padding: 16px 0;
      max-width: 1040px;
    }
    .lote-quando {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .simulador {
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 12px;
      padding: 16px;
      background: var(--mat-sys-surface-container-low);
    }
    .campos {
      display: flex;
      flex-wrap: wrap;
      gap: 0 12px;
    }
    .campos > * {
      flex: 1 1 200px;
    }
    .resultado {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 8px;
    }
    .linha-valor {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .total {
      font: var(--mat-sys-title-large);
      color: var(--mat-sys-primary);
      border-top: 1px solid var(--mat-sys-outline-variant);
      padding-top: 8px;
      margin-top: 4px;
    }
    .alerta {
      color: var(--mat-sys-error);
      font: var(--mat-sys-body-small);
    }
    .regras {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 8px;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
    }
  `,
})
export class AbaPrecos {
  readonly evento = input.required<Evento>();
  readonly podeEditar = input(false);

  private readonly service = inject(EventosService);
  protected readonly precos = inject(PrecosService);
  private readonly comissoesService = inject(ComissoesService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly desconto = resumoDesconto;
  protected readonly lotes = signal<LoteIngresso[]>([]);
  protected readonly regras = signal<RegraDesconto[]>([]);
  protected readonly comissoes = signal<Comissao[]>([]);
  protected readonly carregando = signal(false);
  protected readonly simulando = signal(false);
  protected readonly resultado = signal<ResultadoPreco | null>(null);

  protected readonly sim = inject(FormBuilder).group({
    categoriaId: [null as number | null],
    cupom: [''],
    cpf: [''],
    comissaoId: [null as number | null],
    dataReferencia: [''],
  });

  constructor() {
    this.precos.carregarCategorias();
    let carregado: number | null = null;
    effect(() => {
      const e = this.evento();
      if (e.id !== carregado) {
        carregado = e.id;
        this.carregar();
        if (this.podeEditar()) {
          this.comissoesService
            .listar(e.unidadeId, { ativo: true })
            .subscribe((p) => this.comissoes.set(p.content));
        }
      }
    });
    effect(() => {
      const primeira = this.precos.categoriasAtivas()[0];
      if (primeira && !this.sim.controls.categoriaId.value)
        this.sim.controls.categoriaId.setValue(primeira.id);
    });
  }

  carregar(): void {
    const id = this.evento().id;
    this.carregando.set(true);
    this.service.lotes(id).subscribe({
      next: (l) => this.lotes.set(l),
      error: () => this.carregando.set(false),
    });
    this.service.regras(id).subscribe({
      next: (r) => {
        this.regras.set(r);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
    this.resultado.set(null);
  }

  // ---------------------------- lotes ----------------------------

  abrirLote(lote?: LoteIngresso): void {
    this.dialog
      .open(LoteDialog, { data: { eventoId: this.evento().id, lote: lote ?? null } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  excluirLote(l: LoteIngresso): void {
    confirmar(this.dialog, {
      titulo: 'Excluir lote',
      mensagem: `Excluir o lote "${l.nome}"?`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirLote(this.evento().id, l.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Lote excluído.');
        this.carregar();
      });
  }

  // ---------------------------- regras ----------------------------

  abrirRegra(regra?: RegraDesconto): void {
    const e = this.evento();
    this.dialog
      .open(RegraDialog, { data: { regra: regra ?? null, eventoId: e.id, unidadeId: e.unidadeId } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  importar(): void {
    this.dialog
      .open(ImportarDialog, { data: this.evento().id })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  excluirRegra(r: RegraDesconto): void {
    confirmar(this.dialog, {
      titulo: 'Excluir desconto',
      mensagem: r.usosRealizados
        ? `"${r.nome}" já foi usado em inscrições e não pode ser excluído. Edite e desmarque "Ativa" para parar de oferecê-lo.`
        : `Excluir o desconto "${r.nome}"?`,
      confirmar: r.usosRealizados ? 'Entendi' : 'Excluir',
      perigo: !r.usosRealizados,
    })
      .pipe(
        filter((ok) => ok && !r.usosRealizados),
        switchMap(() => this.service.excluirRegra(this.evento().id, r.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Desconto excluído.');
        this.carregar();
      });
  }

  // ---------------------------- simulador ----------------------------

  descontoAplicado(d: ResultadoPreco['descontos'][number]): string {
    return resumoDesconto({ tipo: d.tipo, valor: d.valorRegra });
  }

  formatarCpf(): void {
    const c = this.sim.controls.cpf;
    c.setValue(formatarCpf(c.value), { emitEvent: false });
  }

  simular(): void {
    const v = this.sim.getRawValue();
    if (!v.categoriaId) {
      this.notificacao.aviso('Escolha a categoria para simular.');
      return;
    }
    this.simulando.set(true);
    this.service
      .simularPreco(this.evento().id, {
        categoriaId: v.categoriaId,
        cupom: v.cupom?.trim() || null,
        cpf: v.cpf?.trim() || null,
        comissaoId: v.comissaoId,
        dataReferencia: v.dataReferencia || null,
      })
      .subscribe({
        next: (r) => {
          this.resultado.set(r);
          this.simulando.set(false);
        },
        error: () => {
          this.resultado.set(null);
          this.simulando.set(false);
        },
      });
  }
}
