import { HttpContext, httpResource } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { LogotiposEfetivos } from '../models/logotipos.models';
import { SEM_AVISO_DE_ERRO } from '../http/erro.interceptor';

/**
 * Logotipos efetivos da unidade em uso no sistema (menu lateral). O shell informa a unidade;
 * a tela de identidade visual chama recarregar() apos enviar ou remover um logotipo.
 * undefined = ainda nao ha unidade definida (nada e carregado).
 */
@Injectable({ providedIn: 'root' })
export class LogotiposAtivosService {
  private readonly unidadeId = signal<number | null | undefined>(undefined);

  private readonly recurso = httpResource<LogotiposEfetivos>(() => {
    const id = this.unidadeId();
    if (id === undefined) return undefined;
    return {
      url: `${environment.apiUrl}/logotipos/efetivos`,
      params: id == null ? undefined : { unidadeId: id },
      // Falha ao buscar logotipo nao merece aviso: exibe o Nexordem
      context: new HttpContext().set(SEM_AVISO_DE_ERRO, true),
    };
  });

  /** null enquanto carrega ou se a consulta falhar (quem exibe cai no Nexordem). */
  readonly efetivos = (): LogotiposEfetivos | null =>
    this.recurso.hasValue() ? this.recurso.value() : null;

  usarUnidade(id: number | null | undefined): void {
    this.unidadeId.set(id);
  }

  recarregar(): void {
    this.recurso.reload();
  }
}
