import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SEM_AVISO_DE_ERRO } from '../http/erro.interceptor';
import {
  LoginResponse,
  Perfil,
  PreferenciasUsuario,
  SistemaLiberado,
  UsuarioLogado,
} from '../models/auth.models';

const CHAVE_ACCESS = 'nexordem.access';
const CHAVE_REFRESH = 'nexordem.refresh';
const CHAVE_USUARIO = 'nexordem.usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _usuario = signal<UsuarioLogado | null>(this.lerUsuario());
  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => this._usuario() !== null && this.accessToken !== null);

  get accessToken(): string | null {
    return localStorage.getItem(CHAVE_ACCESS);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(CHAVE_REFRESH);
  }

  login(email: string, senha: string): Observable<LoginResponse> {
    return (
      this.http
        // a tela de login mostra o erro no proprio formulario (sem o aviso geral)
        .post<LoginResponse>(
          `${environment.apiUrl}/auth/login`,
          { email, senha },
          { context: new HttpContext().set(SEM_AVISO_DE_ERRO, true) },
        )
        .pipe(tap((r) => this.salvar(r)))
    );
  }

  refresh(): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/refresh`, {
        refreshToken: this.refreshToken,
      })
      .pipe(tap((r) => this.salvar(r)));
  }

  /** Relê o usuario logado (/auth/me) e atualiza a sessao local, mantendo os tokens. */
  recarregarUsuario(): Observable<UsuarioLogado> {
    return this.http.get<UsuarioLogado>(`${environment.apiUrl}/auth/me`).pipe(
      tap((u) => {
        localStorage.setItem(CHAVE_USUARIO, JSON.stringify(u));
        this._usuario.set(u);
      }),
    );
  }

  /** Sessao salva antes do hub (sem empresa e sistemas): precisa ser completada pelo /auth/me. */
  sessaoIncompleta(): boolean {
    const u = this._usuario();
    return !!u && (u.sistemas === undefined || u.papel === undefined);
  }

  /** Sistemas liberados para o usuario (vazio para o master e para sessoes antigas). */
  sistemas(): SistemaLiberado[] {
    return this._usuario()?.sistemas ?? [];
  }

  logout(): void {
    localStorage.removeItem(CHAVE_ACCESS);
    localStorage.removeItem(CHAVE_REFRESH);
    localStorage.removeItem(CHAVE_USUARIO);
    this._usuario.set(null);
    this.router.navigate(['/login']);
  }

  temPerfil(...perfis: Perfil[]): boolean {
    const u = this._usuario();
    return !!u && perfis.includes(u.perfil);
  }

  /** Atualiza as preferencias na sessao local (o backend e atualizado por quem chama). */
  atualizarPreferenciasLocais(p: Partial<PreferenciasUsuario>): void {
    const u = this._usuario();
    if (!u) return;
    const atualizado: UsuarioLogado = {
      ...u,
      preferencias: { sidebarRecolhida: false, tema: 'CLARO', ...u.preferencias, ...p },
    };
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(atualizado));
    this._usuario.set(atualizado);
  }

  private salvar(r: LoginResponse): void {
    localStorage.setItem(CHAVE_ACCESS, r.accessToken);
    localStorage.setItem(CHAVE_REFRESH, r.refreshToken);
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(r.usuario));
    this._usuario.set(r.usuario);
  }

  private lerUsuario(): UsuarioLogado | null {
    const bruto = localStorage.getItem(CHAVE_USUARIO);
    try {
      return bruto ? (JSON.parse(bruto) as UsuarioLogado) : null;
    } catch {
      return null;
    }
  }
}
