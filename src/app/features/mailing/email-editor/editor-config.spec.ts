import { describe, expect, it } from 'vitest';
import {
  blocos,
  cabecaMjml,
  CLASSE_RODAPE,
  documentoInicial,
  ESTILO_PADRAO,
  montarVariavel,
  rodapeMjml,
  validarLink,
} from './editor-config';

describe('editor de e-mail: configuracao', () => {
  it('valida links: http(s) com dominio, mailto, tel e variaveis', () => {
    expect(validarLink('')).toBeNull();
    expect(validarLink('https://oabdf.org.br/agenda?x=1')).toBeNull();
    expect(validarLink('http://localhost:4200/x')).toBeNull();
    expect(validarLink('https://site.com.br/?email={{contato.email}}')).toBeNull();
    expect(validarLink('{{link.descadastro}}')).toBeNull();
    expect(validarLink('mailto:contato@oab.org.br')).toBeNull();
    expect(validarLink('tel:+55 61 3333-4444')).toBeNull();
    expect(validarLink('oabdf.org.br')).toContain('https://');
    expect(validarLink('https://intranet')).toContain('domínio');
    expect(validarLink('mailto:sem-arroba')).toContain('E-mail');
    expect(validarLink('javascript:alert(1)')).not.toBeNull();
  });

  it('monta variavel com valor padrao opcional', () => {
    expect(montarVariavel('contato.nome')).toBe('{{contato.nome}}');
    expect(montarVariavel('contato.primeiroNome', 'Prezado(a)')).toBe(
      '{{contato.primeiroNome | "Prezado(a)"}}',
    );
    expect(montarVariavel('contato.nome', ' "x" ')).toBe('{{contato.nome | "x"}}');
    expect(montarVariavel('contato.nome', '  ')).toBe('{{contato.nome}}');
  });

  it('documento inicial traz o rodape obrigatorio com descadastro', () => {
    const doc = documentoInicial();
    expect(doc).toContain(CLASSE_RODAPE);
    expect(doc).toContain('{{link.descadastro}}');
    expect(doc).toContain('width="600px"');
    expect(rodapeMjml()).toContain('{{link.preferencias}}');
    // tags MJML sempre fechadas explicitamente (o parser HTML do editor nao entende "/>")
    expect(doc).not.toMatch(/\/>/);
    expect(cabecaMjml()).toContain(ESTILO_PADRAO.corLinks);
  });

  it('bloco de HTML livre e so para SUPER_ADMIN e os blocos usam o estilo global', () => {
    const lista = blocos('https://x/img.png', { ...ESTILO_PADRAO, corTexto: '#222222' });
    expect(lista.find((b) => b.id === 'nx-html')?.somenteAdmin).toBe(true);
    expect(lista.filter((b) => b.somenteAdmin)).toHaveLength(1);
    expect(lista.find((b) => b.id === 'nx-texto')?.conteudo).toContain('#222222');
    expect(lista.find((b) => b.id === 'nx-imagem')?.conteudo).toContain('https://x/img.png');
    expect(lista.every((b) => !/\/>/.test(b.conteudo))).toBe(true);
  });
});
