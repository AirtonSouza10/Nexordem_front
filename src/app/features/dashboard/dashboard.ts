import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { NOME_STATUS_DIRETORIA } from '../../core/models/comissoes.models';
import { Dashboard, LinhaComissaoDashboard } from '../../core/models/dashboard.models';
import { ExportacaoService } from '../../shared/exportacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import {
  GraficoBarras,
  ItemGraficoBarras,
  PageHeader,
  Skeleton,
  StatCard,
  StatusBadge,
} from '../../shared/ui';

type Coluna =
  'nome' | 'status' | 'advogados' | 'preenchidos' | 'vagos' | 'semCargo' | 'estudantes' | 'total';

const VALOR: Record<Coluna, (l: LinhaComissaoDashboard) => string | number> = {
  nome: (l) => l.nome,
  status: (l) => l.statusDiretoria,
  advogados: (l) => l.contagem.totalAdvogados,
  preenchidos: (l) => l.contagem.cargosDiretoriaPreenchidos,
  vagos: (l) => l.contagem.cargosDiretoriaVagos,
  semCargo: (l) => l.contagem.membrosSemCargo,
  estudantes: (l) => l.contagem.estudantesEOuvintes,
  total: (l) => l.contagem.totalGeral,
};

/** Painel da unidade: totais e uma linha por comissao ativa. */
@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTableModule,
    MatSortModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeader,
    StatCard,
    StatusBadge,
    Skeleton,
    GraficoBarras,
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['../../shared/lista.scss', './dashboard.scss'],
})
export class DashboardUnidade {
  private readonly http = inject(HttpClient);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly exportacao = inject(ExportacaoService);

  protected readonly nomeStatus = NOME_STATUS_DIRETORIA;
  protected readonly colunas: Coluna[] = [
    'nome',
    'status',
    'advogados',
    'preenchidos',
    'vagos',
    'semCargo',
    'estudantes',
    'total',
  ];

  protected readonly dados = signal<Dashboard | null>(null);
  protected readonly carregando = signal(false);
  private readonly ordem = signal<Sort>({ active: 'nome', direction: 'asc' });

  protected readonly linhas = computed(() => {
    const lista = [...(this.dados()?.comissoes ?? [])];
    const { active, direction } = this.ordem();
    if (!direction) return lista;
    const f = VALOR[active as Coluna];
    const sinal = direction === 'asc' ? 1 : -1;
    return lista.sort((a, b) => {
      const va = f(a);
      const vb = f(b);
      return (
        (typeof va === 'string' ? va.localeCompare(vb as string, 'pt-BR') : va - (vb as number)) *
        sinal
      );
    });
  });

  /** Comissoes com mais integrantes primeiro (ate 8), comparando com os advogados. */
  protected readonly integrantesPorComissao = computed<ItemGraficoBarras[]>(() =>
    [...(this.dados()?.comissoes ?? [])]
      .sort((a, b) => b.contagem.totalGeral - a.contagem.totalGeral)
      .slice(0, 8)
      .map((c) => ({
        rotulo: c.nome.replace(/^Comiss[aã]o d[eao]s? /i, ''),
        valor: c.contagem.totalGeral,
        valor2: c.contagem.totalAdvogados,
      })),
  );

  protected readonly pessoasPorTipo = computed<ItemGraficoBarras[]>(() =>
    (this.dados()?.pessoasPorTipo ?? []).map((t) => ({ rotulo: t.tipoNome, valor: t.quantidade })),
  );

  protected readonly atencao = computed(() =>
    (this.dados()?.comissoes ?? []).filter((c) => c.statusDiretoria !== 'OK').slice(0, 5),
  );

  constructor() {
    effect(() => {
      const id = this.unidadeAtual.id();
      if (!id) return;
      this.carregando.set(true);
      this.http.get<Dashboard>(`${environment.apiUrl}/dashboard/unidades/${id}`).subscribe({
        next: (d) => {
          this.dados.set(d);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
    });
  }

  ordenar(s: Sort): void {
    this.ordem.set(s);
  }
}
