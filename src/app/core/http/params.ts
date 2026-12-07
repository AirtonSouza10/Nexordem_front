import { HttpParams } from '@angular/common/http';

/** Monta HttpParams ignorando valores vazios. */
export function montarParams(filtros: Record<string, unknown>): HttpParams {
  let params = new HttpParams();
  for (const [chave, valor] of Object.entries(filtros)) {
    if (valor !== null && valor !== undefined && valor !== '') {
      params = params.set(chave, String(valor));
    }
  }
  return params;
}
