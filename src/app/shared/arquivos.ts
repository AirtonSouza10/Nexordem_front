import { environment } from '../../environments/environment';

/** Origem do backend (sem /api/v1), para montar a URL de arquivos publicos. */
const ORIGEM_API = environment.apiUrl.replace(/\/api\/v1\/?$/, '');

/** URL absoluta de um arquivo publico (banner, foto) a partir do caminho devolvido pela API. */
export function urlArquivo(caminho: string | null | undefined): string | null {
  if (!caminho) return null;
  return /^https?:\/\//.test(caminho) ? caminho : ORIGEM_API + caminho;
}
