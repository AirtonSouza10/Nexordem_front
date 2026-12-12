/**
 * Entrada do pacote que roda no Chromium do backend (PDF). Expoe window.NexCertificado.renderizar(json).
 * As fontes e imagens vem da origem falsa https://nexordem.local, atendida pelo proprio backend (page.route).
 */
import { DesignCertificado } from './design-certificado';
import { renderizarCertificado } from './render-certificado';

const ORIGEM = 'https://nexordem.local';

async function renderizar(json: string): Promise<number> {
  const design = JSON.parse(json) as DesignCertificado;
  const raiz = document.getElementById('raiz')!;
  const r = await renderizarCertificado(design, raiz, {
    urlFontes: `${ORIGEM}/fontes`,
    recurso: (ref) => `${ORIGEM}/recursos/${encodeURIComponent(ref)}`,
    modo: 'pdf',
  });
  return r.paginas.length;
}

(globalThis as unknown as { NexCertificado: unknown }).NexCertificado = { renderizar };
