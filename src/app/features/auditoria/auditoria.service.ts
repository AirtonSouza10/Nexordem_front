import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { montarParams } from '../../core/http/params';
import { Pagina } from '../../core/models/auth.models';
import { FiltroAuditoria, RegistroAuditoria } from '../../core/models/auditoria.models';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/auditoria`;

  listar(filtro: FiltroAuditoria): Observable<Pagina<RegistroAuditoria>> {
    return this.http.get<Pagina<RegistroAuditoria>>(this.api, {
      params: montarParams({ ...filtro }),
    });
  }

  entidades(): Observable<string[]> {
    return this.http.get<string[]>(`${this.api}/entidades`);
  }
}
