import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { SEM_AVISO_DE_ERRO } from '../../core/http/erro.interceptor';
import { PreferenciasUsuario } from '../../core/models/auth.models';
import { environment } from '../../../environments/environment';

export const CHAVE_SIDEBAR = 'nexordem.sidebarRecolhida';

/**
 * Preferencias de layout (menu lateral recolhido). Guardadas no localStorage, para valer logo ao abrir,
 * e no backend (PATCH /usuarios/me/preferencias), para valer em outro navegador. Ao entrar, vale a do backend.
 */
@Injectable({ providedIn: 'root' })
export class PreferenciasLayoutService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly _sidebarRecolhida = signal(localStorage.getItem(CHAVE_SIDEBAR) === 'true');
  readonly sidebarRecolhida = this._sidebarRecolhida.asReadonly();

  constructor() {
    // Preferencia vinda do backend (login, refresh ou sessao salva) prevalece
    effect(() => {
      const doServidor = this.auth.usuario()?.preferencias?.sidebarRecolhida;
      if (doServidor != null) {
        untracked(() => this.aplicarLocal(doServidor));
      }
    });
  }

  alternarSidebar(): void {
    this.definirSidebarRecolhida(!this._sidebarRecolhida());
  }

  definirSidebarRecolhida(recolhida: boolean): void {
    this.aplicarLocal(recolhida);
    this.salvarNoServidor({ sidebarRecolhida: recolhida });
  }

  private aplicarLocal(recolhida: boolean): void {
    this._sidebarRecolhida.set(recolhida);
    localStorage.setItem(CHAVE_SIDEBAR, String(recolhida));
  }

  private salvarNoServidor(p: Partial<PreferenciasUsuario>): void {
    if (!this.auth.autenticado()) return;
    this.auth.atualizarPreferenciasLocais(p);
    // falha ao salvar nao atrapalha o uso: a escolha continua valendo neste navegador
    this.http
      .patch<PreferenciasUsuario>(`${environment.apiUrl}/usuarios/me/preferencias`, p, {
        context: new HttpContext().set(SEM_AVISO_DE_ERRO, true),
      })
      .subscribe({ error: () => undefined });
  }
}
