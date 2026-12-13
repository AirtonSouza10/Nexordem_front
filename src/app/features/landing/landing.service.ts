import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SEM_AVISO_DE_ERRO } from '../../core/http/erro.interceptor';

/** Sistema na vitrine publica. */
export interface SistemaPublico {
  codigo: string;
  nome: string;
  descricaoCurta: string;
  descricaoLonga: string | null;
  icone: string;
  cor: string;
}

export interface ContatoComercial {
  nome: string;
  email: string;
  telefone: string;
  organizacao: string;
  sistema: string | null;
  mensagem: string;
  /** Armadilha para robos: precisa chegar vazia. */
  site: string;
  captcha: string | null;
}

/** API publica do hub (sem login). */
@Injectable({ providedIn: 'root' })
export class LandingService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/publico`;

  sistemas(): Observable<SistemaPublico[]> {
    return this.http.get<SistemaPublico[]>(`${this.url}/sistemas`);
  }

  sistema(codigo: string): Observable<SistemaPublico> {
    return this.http.get<SistemaPublico>(`${this.url}/sistemas/${encodeURIComponent(codigo)}`, {
      context: new HttpContext().set(SEM_AVISO_DE_ERRO, true),
    });
  }

  configuracao(): Observable<{ captchaChaveSite?: string }> {
    return this.http.get<{ captchaChaveSite?: string }>(`${this.url}/configuracao`);
  }

  /** O formulario mostra o erro nele mesmo (sem o aviso geral). */
  contato(dados: ContatoComercial): Observable<void> {
    return this.http.post<void>(`${this.url}/contato`, dados, {
      context: new HttpContext().set(SEM_AVISO_DE_ERRO, true),
    });
  }
}
