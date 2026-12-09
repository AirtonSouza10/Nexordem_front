import { HttpContext, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { LogotiposEfetivos } from '../models/logotipos.models';
import { SEM_AVISO_DE_ERRO } from '../http/erro.interceptor';

/**
 * Logotipos efetivos para as paginas publicas (sem login). unidadeId null = logotipos gerais do cliente;
 * undefined = ainda nao se sabe a unidade (espera, para nao piscar o logo geral antes do da unidade).
 * Deve ser chamado num contexto de injecao.
 */
export function logotiposPublicos(unidadeId: () => number | null | undefined) {
  return httpResource<LogotiposEfetivos>(() => {
    const id = unidadeId();
    if (id === undefined) return undefined;
    return {
      url: `${environment.apiUrl}/publico/logotipos`,
      params: id == null ? undefined : { unidadeId: id },
      // Falha ao buscar logotipo nao merece aviso: exibe o Nexordem
      context: new HttpContext().set(SEM_AVISO_DE_ERRO, true),
    };
  });
}
