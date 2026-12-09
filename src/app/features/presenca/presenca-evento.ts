import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { debounceTime, Subject } from 'rxjs';
import {
  FiltroPresenca,
  NOME_METODO_PRESENCA,
  PainelCheckin,
  ParticipantePresenca,
} from '../../core/models/presenca.models';
import { ExportacaoService } from '../../shared/exportacao.service';
import { NotificacaoService } from '../../shared/notificacao.service';
import { PresencaService } from './presenca.service';

const TAMANHO = 30;

/** Presenca do evento por sessao: marcacao em lote (lista assinada), frequencia e lista em PDF. */
@Component({
  selector: 'app-presenca-evento',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  templateUrl: './presenca-evento.html',
  styleUrl: './presenca-evento.scss',
})
export class PresencaEvento {
  private readonly service = inject(PresencaService);
  private readonly exportacao = inject(ExportacaoService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly eventoId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly nomeMetodo = NOME_METODO_PRESENCA;

  protected readonly painel = signal<PainelCheckin | null>(null);
  protected readonly sessaoId = signal<number | null>(null);
  protected readonly filtro = signal<FiltroPresenca>('TODOS');
  protected readonly lista = signal<ParticipantePresenca[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly selecionados = signal<Set<number>>(new Set());
  protected termo = '';
  private readonly termos = new Subject<void>();

  /** Equipe de check-in nao faz lote nem imprime a lista. */
  protected readonly podeLote = computed(() => {
    const p = this.painel();
    return !!p && p.papel !== 'CHECKIN' && p.aceitaCheckin;
  });
  protected readonly sessao = computed(
    () => this.painel()?.sessoes.find((s) => s.id === this.sessaoId()) ?? null,
  );
  protected readonly todosDaPagina = computed(() => {
    const ids = this.lista()
      .filter((p) => p.status === 'CONFIRMADA')
      .map((p) => p.inscricaoId);
    return ids.length > 0 && ids.every((id) => this.selecionados().has(id));
  });

  constructor() {
    this.service.painel(this.eventoId).subscribe((p) => {
      this.painel.set(p);
      this.sessaoId.set(p.sessaoSugerida ?? p.sessoes[0]?.id ?? null);
      this.carregar();
    });
    this.termos.pipe(debounceTime(300), takeUntilDestroyed(inject(DestroyRef))).subscribe(() => {
      this.pagina.set(0);
      this.carregar();
    });
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.service
      .listar(this.eventoId, {
        sessaoId: this.sessaoId(),
        termo: this.termo.trim() || null,
        filtro: this.filtro(),
        page: this.pagina(),
        size: TAMANHO,
      })
      .subscribe({
        next: (p) => {
          this.lista.set(p.content);
          this.total.set(p.page.totalElements);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }

  private recarregarTudo(): void {
    this.service.painel(this.eventoId).subscribe((p) => this.painel.set(p));
    this.carregar();
  }

  protected escolherSessao(id: number): void {
    this.sessaoId.set(id);
    this.selecionados.set(new Set());
    this.pagina.set(0);
    this.carregar();
  }

  protected escolherFiltro(f: FiltroPresenca): void {
    this.filtro.set(f);
    this.pagina.set(0);
    this.carregar();
  }

  protected buscar(): void {
    this.termos.next();
  }

  protected mudarPagina(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.carregar();
  }

  protected alternar(id: number, marcado: boolean): void {
    this.selecionados.update((s) => {
      const n = new Set(s);
      if (marcado) n.add(id);
      else n.delete(id);
      return n;
    });
  }

  protected alternarPagina(marcado: boolean): void {
    const ids = this.lista()
      .filter((p) => p.status === 'CONFIRMADA')
      .map((p) => p.inscricaoId);
    this.selecionados.update((s) => {
      const n = new Set(s);
      ids.forEach((id) => (marcado ? n.add(id) : n.delete(id)));
      return n;
    });
  }

  protected aplicarLote(presente: boolean): void {
    const ids = [...this.selecionados()];
    if (!ids.length) return;
    this.salvando.set(true);
    this.service
      .lote(this.eventoId, { sessaoId: this.sessaoId(), inscricaoIds: ids, presente })
      .subscribe({
        next: (r) => {
          this.salvando.set(false);
          this.selecionados.set(new Set());
          const ok = `${r.processados.length} presença(s) ${presente ? 'marcada(s)' : 'removida(s)'}.`;
          if (r.falhas.length)
            this.notificacao.aviso(`${ok} ${r.falhas.length} não puderam ser alteradas.`);
          else this.notificacao.sucesso(ok);
          this.recarregarTudo();
        },
        error: () => this.salvando.set(false),
      });
  }

  protected desfazer(p: ParticipantePresenca): void {
    if (!p.presencaId) return;
    this.service.desfazer(this.eventoId, p.presencaId).subscribe(() => {
      this.notificacao.sucesso('Presença removida.');
      this.recarregarTudo();
    });
  }

  protected abrirPdf(): void {
    this.exportacao.abrir(this.service.urlListaPdf(this.eventoId, this.sessaoId()));
  }
}
