import { DestroyRef, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';

/** Imagem padrao ao compartilhar um link (gerada a partir da marca; ver scripts/gerar-icones-marca.mjs). */
export const IMAGEM_COMPARTILHAMENTO_PADRAO = '/assets/icons/og-nexordem.png';

const PADRAO = {
  titulo: 'Nexordem - Gestão Institucional',
  descricao: 'Tecnologia e gestão institucional.',
};

export interface DadosCompartilhamento {
  titulo: string;
  descricao?: string | null;
  /** URL absoluta ou caminho; sem imagem, vale a padrao do Nexordem. */
  imagem?: string | null;
}

/** Texto curto para og:description: sem quebras de linha, ate ~200 caracteres. */
export function resumoParaCompartilhar(texto: string | null | undefined, limite = 200): string {
  const limpo = (texto ?? '').replace(/\s+/g, ' ').trim();
  if (limpo.length <= limite) return limpo;
  return limpo.slice(0, limite - 1).replace(/\s+\S*$/, '') + '…';
}

/**
 * Tags Open Graph / Twitter de uma pagina publica (titulo, descricao, imagem). Ao sair da pagina,
 * volta aos valores padrao do index.html. Deve ser chamado num contexto de injecao.
 */
export function metaCompartilhamento(): (dados: DadosCompartilhamento) => void {
  const meta = inject(Meta);

  const aplicar = (titulo: string, descricao: string, imagem: string, imagemPadrao: boolean) => {
    const absoluta = new URL(imagem, document.baseURI).href;
    meta.updateTag({ property: 'og:title', content: titulo });
    meta.updateTag({ property: 'og:description', content: descricao });
    meta.updateTag({ name: 'description', content: descricao });
    meta.updateTag({ property: 'og:url', content: location.href });
    meta.updateTag({ property: 'og:image', content: absoluta });
    // So a imagem padrao tem tamanho conhecido (1200x630)
    if (imagemPadrao) {
      meta.updateTag({ property: 'og:image:width', content: '1200' });
      meta.updateTag({ property: 'og:image:height', content: '630' });
    } else {
      meta.removeTag("property='og:image:width'");
      meta.removeTag("property='og:image:height'");
    }
    meta.updateTag({ name: 'twitter:title', content: titulo });
    meta.updateTag({ name: 'twitter:description', content: descricao });
    meta.updateTag({ name: 'twitter:image', content: absoluta });
  };

  inject(DestroyRef).onDestroy(() => {
    aplicar(PADRAO.titulo, PADRAO.descricao, IMAGEM_COMPARTILHAMENTO_PADRAO, true);
    meta.removeTag("property='og:url'");
  });

  return (d) =>
    aplicar(
      d.titulo,
      resumoParaCompartilhar(d.descricao) || PADRAO.descricao,
      d.imagem || IMAGEM_COMPARTILHAMENTO_PADRAO,
      !d.imagem,
    );
}
