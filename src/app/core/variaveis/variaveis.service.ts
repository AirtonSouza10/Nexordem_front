import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../http/params';
import { VariavelEmail } from '../models/emails.models';
import { ContextoVariaveis, VariaveisContexto } from './variaveis.models';
import { paraLista } from './variaveis';

/** Registro central de variaveis (GET /variaveis?contexto=): menu dos editores e validacao. */
@Injectable({ providedIn: 'root' })
export class VariaveisService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private readonly cache = new Map<string, Observable<VariaveisContexto>>();

  contexto(contexto: ContextoVariaveis, unidadeId?: number | null): Observable<VariaveisContexto> {
    const chave = `${contexto}:${unidadeId ?? ''}`;
    let r = this.cache.get(chave);
    if (!r) {
      r = this.http
        .get<VariaveisContexto>(`${this.api}/variaveis`, {
          params: montarParams({ contexto, unidadeId: unidadeId ?? null }),
        })
        .pipe(shareReplay(1));
      // campos extras do mailing mudam com novos contatos: so guarda os contextos fixos
      if (contexto !== 'MAILING_CONTATO') this.cache.set(chave, r);
    }
    return r;
  }

  /** Lista plana com grupo, tipo e formatacoes (o formato que os editores ja usam). */
  lista(contexto: ContextoVariaveis, unidadeId?: number | null): Observable<VariavelEmail[]> {
    return this.contexto(contexto, unidadeId).pipe(map(paraLista));
  }
}
