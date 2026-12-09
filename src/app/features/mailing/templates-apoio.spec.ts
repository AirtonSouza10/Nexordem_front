import { describe, expect, it } from 'vitest';
import { MarcaUnidade } from '../../core/models/mailing.models';
import { preencherExemplo, prepararMjml, VARIAVEL_LOGO_URL } from './templates-apoio';

const marca: MarcaUnidade = {
  unidadeId: 2,
  unidadeNome: 'Ceilândia',
  logoUrl: 'https://exemplo.org/logo.png?a=1&b="2"',
  largura: 160,
  altura: 48,
  alt: 'Logo',
};

describe('templates-apoio', () => {
  it('prepararMjml troca a variavel do logo pelo endereco escapado da unidade', () => {
    const mjml = `<mj-image src="${VARIAVEL_LOGO_URL}" /><mj-image src="${VARIAVEL_LOGO_URL}" />`;
    const r = prepararMjml(mjml, marca);
    expect(r).not.toContain(VARIAVEL_LOGO_URL);
    expect(r.match(/https:\/\/exemplo\.org/g)).toHaveLength(2);
    expect(r).toContain('&amp;b=&quot;2&quot;');
  });

  it('prepararMjml sem marca mantem o MJML', () => {
    expect(prepararMjml(`<mj-image src="${VARIAVEL_LOGO_URL}" />`, null)).toContain(
      VARIAVEL_LOGO_URL,
    );
  });

  it('preencherExemplo usa exemplos, valor padrao, nome da unidade e links neutros', () => {
    const html =
      '<p>{{contato.primeiroNome}} | {{contato.cargo | "colega"}} | {{ unidade.nome }}</p>' +
      '<a href="{{link.descadastro}}">x</a><p>{{evento.local | &quot;Auditório&quot;}}</p><p>{{desconhecida}}</p>';
    const r = preencherExemplo(html, marca);
    expect(r).toContain('<p>Maria | colega | Ceilândia</p>');
    expect(r).toContain('href="#"');
    expect(r).toContain('<p>Auditório</p>');
    expect(r).toContain('<p></p>');
  });

  it('preencherExemplo sem marca usa nome generico e logo vazio', () => {
    expect(preencherExemplo('{{unidade.nome}}|{{unidade.logoUrl}}', null)).toBe('Sua unidade|');
  });
});
