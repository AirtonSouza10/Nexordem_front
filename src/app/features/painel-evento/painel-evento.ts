import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NOME_TIPO_DESCONTO } from '../../core/models/eventos.models';
import { NOME_STATUS_INSCRICAO, StatusInscricao } from '../../core/models/inscricoes-evento.models';
import {
  ocupacao,
  percentual,
  recebido,
  RelatorioEvento,
} from '../../core/models/relatorio-evento.models';
import { EventosService } from '../eventos/eventos.service';
import { PainelEventoService } from './painel-evento.service';

interface Indicador {
  rotulo: string;
  valor: number;
  icone: string;
  detalhe?: string;
  barra?: number | null;
}

/** Painel do evento: indicadores, atalhos e relatorios (com exportacao .xlsx). */
@Component({
  selector: 'app-painel-evento',
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: './painel-evento.html',
  styleUrls: ['./painel-evento.scss', './painel-evento-relatorios.scss'],
})
export class PainelEvento {
  private readonly service = inject(PainelEventoService);
  protected readonly eventoId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly evento = toSignal(inject(EventosService).buscar(this.eventoId));
  protected readonly dados = signal<RelatorioEvento | null>(null);
  protected readonly carregando = signal(true);
  protected readonly nomeTipoDesconto = NOME_TIPO_DESCONTO as Record<string, string>;
  protected readonly percentual = percentual;
  protected readonly recebido = recebido;

  protected readonly indicadores = computed<Indicador[]>(() => {
    const d = this.dados();
    if (!d) return [];
    const i = d.indicadores;
    const oc = ocupacao(i);
    return [
      {
        rotulo: 'Inscritos',
        valor: i.inscritos,
        icone: 'groups',
        detalhe: i.capacidade
          ? `${i.vagasRestantes} de ${i.capacidade} vagas livres`
          : 'Sem limite de vagas',
        barra: oc,
      },
      {
        rotulo: 'Confirmados',
        valor: i.confirmados,
        icone: 'verified',
        detalhe: `${percentual(i.confirmados, i.inscritos)}% dos inscritos`,
      },
      {
        rotulo: 'Pendentes',
        valor: i.pendentesPagamento + i.pendentesAprovacao,
        icone: 'hourglass_top',
        detalhe: `${i.pendentesPagamento} pagamento · ${i.pendentesAprovacao} comprovante`,
      },
      { rotulo: 'Lista de espera', valor: i.listaEspera, icone: 'queue' },
      {
        rotulo: 'Presentes',
        valor: i.presentes,
        icone: 'how_to_reg',
        detalhe: `${i.elegiveisCertificado} com ${i.frequenciaMinima}% ou mais de frequência`,
        barra: percentual(i.presentes, i.confirmados),
      },
      {
        rotulo: 'Certificados emitidos',
        valor: i.certificadosValidos,
        icone: 'workspace_premium',
        detalhe: i.certificadosRevogados ? `${i.certificadosRevogados} revogado(s)` : undefined,
      },
      {
        rotulo: 'E-mails enviados',
        valor: i.emailsEnviados,
        icone: 'mail',
        detalhe: i.emailsComFalha ? `${i.emailsComFalha} com falha` : undefined,
      },
    ];
  });

  protected readonly situacoes = computed(() => {
    const d = this.dados();
    if (!d) return [];
    return (Object.entries(d.porStatus) as [StatusInscricao, number][])
      .filter(([, n]) => n > 0)
      .map(([s, n]) => ({ status: s, nome: NOME_STATUS_INSCRICAO[s] ?? s, quantidade: n }));
  });

  protected readonly maiorDia = computed(() =>
    Math.max(1, ...(this.dados()?.inscricoesPorDia ?? []).map((d) => d.quantidade)),
  );

  /** Os ultimos 30 dias com inscricao, para o grafico nao crescer sem fim. */
  protected readonly dias = computed(() => (this.dados()?.inscricoesPorDia ?? []).slice(-30));

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.relatorio(this.eventoId).subscribe({
      next: (r) => {
        this.dados.set(r);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  exportar(): void {
    this.service.exportar(this.eventoId);
  }
}
