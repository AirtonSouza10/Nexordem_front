import { describe, expect, it } from 'vitest';
import { Assinatura, assinaturaPadrao } from '../../../core/models/mailing.models';
import {
  assinaturaMjml,
  idAssinatura,
  blocos,
  blocosEvento,
  cabecaMjml,
  classeCondicao,
  CONDICOES_EVENTO,
  condicaoDasClasses,
  cssCondicoes,
  documentoInicialDivulgacao,
  rodapeDivulgacaoMjml,
  rodapeTransacionalMjml,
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

  it('blocos de logo e assinatura', () => {
    const a = {
      id: 7,
      nome: 'Minha',
      daUnidade: false,
      padrao: true,
      html: '<table class="nx-assinatura"></table>',
    } as Assinatura;
    const marca = {
      unidadeId: 2,
      unidadeNome: 'Ceilândia',
      logoUrl: 'https://api/x.png?a=1&b="2"',
      largura: 120,
      altura: 48,
      alt: 'Logo',
    };
    const lista = blocos('https://x/img.png', ESTILO_PADRAO, { marca, assinatura: a });
    const logo = lista.find((b) => b.id === 'nx-logo')!.conteudo;
    expect(logo).toContain('width="120px"');
    expect(logo).toContain('a=1&amp;b=&quot;2&quot;');
    expect(lista.find((b) => b.id === 'nx-assinatura')!.conteudo).toContain(
      'nx-assinatura nx-assinatura-7',
    );
    // sem logotipo carregado o bloco nao aparece; sem assinatura vem o aviso
    const sem = blocos('https://x/img.png');
    expect(sem.some((b) => b.id === 'nx-logo')).toBe(false);
    expect(assinaturaMjml(null)).toContain('Nenhuma assinatura');
    expect(idAssinatura('nx-assinatura nx-assinatura-12')).toBe(12);
    expect(idAssinatura('nx-assinatura')).toBeNull();
  });

  it('assinatura padrao: a pessoal, senao a da unidade', () => {
    const x = (id: number, daUnidade: boolean, padrao: boolean) =>
      ({ id, daUnidade, padrao }) as Assinatura;
    expect(assinaturaPadrao([x(1, true, true), x(2, false, true)])?.id).toBe(2);
    expect(assinaturaPadrao([x(1, false, false), x(3, true, true)])?.id).toBe(3);
    expect(assinaturaPadrao([x(4, false, false)])?.id).toBe(4);
    expect(assinaturaPadrao([])).toBeNull();
  });

  it('condicao "Exibir só se": classe nx-se- vai e volta para a variavel', () => {
    expect(classeCondicao('evento.linkTransmissao')).toBe('nx-se-evento__linkTransmissao');
    expect(condicaoDasClasses('nx-editavel nx-se-inscricao__qrcode')).toBe('inscricao.qrcode');
    expect(condicaoDasClasses('nx-editavel')).toBeNull();
    expect(condicaoDasClasses(null)).toBeNull();
    const css = cssCondicoes();
    for (const c of CONDICOES_EVENTO)
      expect(css).toContain(`.${classeCondicao(c.variavel)}::before`);
  });

  it('blocos de evento: categoria Evento, links de evento e condicoes nos trechos opcionais', () => {
    const lista = blocosEvento();
    expect(lista.length).toBeGreaterThanOrEqual(6);
    expect(lista.every((b) => b.categoria === 'Evento')).toBe(true);
    const tudo = lista.map((b) => b.conteudo).join('\n');
    expect(tudo).toContain('{{inscricao.linkConsulta}}');
    expect(tudo).toContain('{{evento.linkAgenda}}');
    expect(tudo).toContain(classeCondicao('evento.linkTransmissao'));
    expect(tudo).toContain(classeCondicao('inscricao.qrcode'));
    expect(new Set(lista.map((b) => b.id)).size).toBe(lista.length);
  });

  it('rodape transacional nao tem descadastro', () => {
    const r = rodapeTransacionalMjml();
    expect(r).toContain(CLASSE_RODAPE);
    expect(r).not.toContain('link.descadastro');
  });

  it('comunicado do evento: rodape com descadastro e documento em branco com o participante', () => {
    expect(rodapeDivulgacaoMjml()).toContain('{{link.descadastro}}');
    expect(rodapeDivulgacaoMjml()).toContain(CLASSE_RODAPE);
    const doc = documentoInicialDivulgacao();
    expect(doc).toContain('{{link.descadastro}}');
    expect(doc).not.toContain('contato.');
    expect(doc).not.toContain('link.preferencias');
    expect(doc).toContain('{{participante.primeiroNome');
  });
});
