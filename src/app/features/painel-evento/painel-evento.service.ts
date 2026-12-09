import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RelatorioEvento } from '../../core/models/relatorio-evento.models';
import { ExportacaoService } from '../../shared/exportacao.service';

/** Painel e relatorios de um evento. */
@Injectable({ providedIn: 'root' })
export class PainelEventoService {
  private readonly http = inject(HttpClient);
  private readonly arquivos = inject(ExportacaoService);
  private readonly api = `${environment.apiUrl}/eventos`;

  relatorio(eventoId: number): Observable<RelatorioEvento> {
    return this.http.get<RelatorioEvento>(`${this.api}/${eventoId}/relatorios`);
  }

  exportar(eventoId: number): void {
    this.arquivos.baixarDe(
      `${this.api}/${eventoId}/relatorios/exportar`,
      {},
      'relatorio-evento.xlsx',
    );
  }
}
