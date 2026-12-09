import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  EventoResumo,
  NOME_MODALIDADE,
  NOME_PAPEL,
  NOME_STATUS_EVENTO,
  NOME_TIPO_EVENTO,
  StatusEvento,
  TipoEvento,
} from '../../core/models/eventos.models';
import { urlArquivo } from '../../shared/arquivos';
import { formatarCargaHoraria } from '../../shared/formatos';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { EventosService } from './eventos.service';
import { EmptyState, FiltroChips, PageHeader, Skeleton, StatusBadge } from '../../shared/ui';

@Component({
  selector: 'app-eventos-lista',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    CurrencyPipe,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatPaginatorModule,
    PageHeader,
    FiltroChips,
    StatusBadge,
    EmptyState,
    Skeleton,
  ],
  templateUrl: './eventos-lista.html',
  styleUrls: ['../../shared/lista.scss', './eventos.scss'],
})
export class EventosLista {
  private readonly service = inject(EventosService);
  protected readonly auth = inject(AuthService);
  protected readonly unidades = inject(UnidadeAtualService).unidades;

  protected readonly nomeStatus = NOME_STATUS_EVENTO;
  protected readonly nomeTipo = NOME_TIPO_EVENTO;
  protected readonly nomeModalidade = NOME_MODALIDADE;
  protected readonly nomePapel = NOME_PAPEL;
  protected readonly status = Object.keys(NOME_STATUS_EVENTO) as StatusEvento[];
  protected readonly tipos = Object.keys(NOME_TIPO_EVENTO) as TipoEvento[];
  protected readonly opcoesStatus = this.status.map((s) => ({
    valor: s,
    rotulo: NOME_STATUS_EVENTO[s],
  }));
  protected readonly carga = formatarCargaHoraria;
  protected readonly url = urlArquivo;
  protected readonly podeCriar = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR');

  protected readonly filtros = inject(FormBuilder).group({
    termo: [''],
    unidadeId: [null as number | null],
    status: [null as StatusEvento | null],
    tipo: [null as TipoEvento | null],
  });

  protected readonly dados = signal<EventoResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly tamanho = 24;
  protected readonly carregando = signal(false);

  constructor() {
    this.carregar();
    this.filtros.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.pagina.set(0);
      this.carregar();
    });
  }

  carregar(): void {
    this.carregando.set(true);
    this.service
      .listar({ ...this.filtros.getRawValue(), page: this.pagina(), size: this.tamanho })
      .subscribe({
        next: (p) => {
          this.dados.set(p.content);
          this.total.set(p.page.totalElements);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }

  mudarPagina(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.carregar();
  }

  /** Mesmo dia: "12/03/2027, 19:00 às 22:00"; varios dias: "12/03 a 14/03/2027". */
  mesmoDia(e: EventoResumo): boolean {
    return e.dataInicio.slice(0, 10) === e.dataFim.slice(0, 10);
  }
}
