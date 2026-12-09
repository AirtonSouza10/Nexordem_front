import { describe, expect, it } from 'vitest';
import { LogotipoEfetivo, LogotiposEfetivos } from '../../core/models/logotipos.models';
import {
  alturaDoLogotipo,
  alturaEmPercentual,
  camposPadrao,
  comExemplos,
  emPercentual,
  novoCampo,
  opcoesLogotipo,
} from './campos-certificado';

const ef = (
  v: LogotipoEfetivo['variante'],
  extra: Partial<LogotipoEfetivo> = {},
): LogotipoEfetivo => ({
  variante: v,
  origem: 'NEXORDEM',
  logotipoId: null,
  unidadeId: null,
  nome: 'Nexordem',
  url: null,
  pngUrl: null,
  larguraPx: null,
  alturaPx: null,
  ...extra,
});

describe('campos do certificado com fundo', () => {
  it('converte pixels em % com duas casas e limites', () => {
    expect(emPercentual(150, 600)).toBe(25);
    expect(emPercentual(100, 300)).toBe(33.33);
    expect(emPercentual(-20, 600)).toBe(0);
    expect(emPercentual(700, 600)).toBe(100);
    expect(emPercentual(500, 600, 0, 70)).toBe(70);
    expect(emPercentual(10, 0)).toBe(0);
  });

  it('o QR code e quadrado: altura em % depende da orientacao', () => {
    const qr = { ...novoCampo('QRCODE'), largura: 10 };
    expect(alturaEmPercentual(qr, 'PAISAGEM')).toBeCloseTo(14.14, 2);
    expect(alturaEmPercentual(qr, 'RETRATO')).toBeCloseTo(7.07, 2);
  });

  it('troca as variaveis pelo exemplo e tira as secoes', () => {
    const ex = { 'participante.nome': 'Maria' };
    expect(comExemplos('Olá {{participante.nome}}!', ex)).toBe('Olá Maria!');
    expect(comExemplos('{{{participante.nome}}} {{x.y}}', ex)).toBe('Maria [x.y]');
    expect(comExemplos('a{{#c.n}} por {{c.n}}{{/c.n}}', {})).toBe('a por [c.n]');
    expect(comExemplos(null, ex)).toBe('');
  });

  it('os campos de partida cabem na pagina', () => {
    for (const o of ['PAISAGEM', 'RETRATO'] as const) {
      for (const c of camposPadrao(o)) {
        expect(c.x + c.largura).toBeLessThanOrEqual(100);
        expect(c.y + alturaEmPercentual(c, o)).toBeLessThanOrEqual(100);
      }
    }
  });

  describe('campo Logotipo', () => {
    const efetivos: LogotiposEfetivos = {
      unidadeId: 2,
      unidadeNome: 'Ceilândia',
      principal: ef('PRINCIPAL', {
        origem: 'CLIENTE',
        url: '/api/v1/publico/arquivos/a',
        larguraPx: 400,
        alturaPx: 100,
      }),
      fundoEscuro: ef('FUNDO_ESCURO'),
      simbolo: ef('SIMBOLO'),
      monocromatico: ef('MONOCROMATICO'),
      parceiros: [
        ef('PARCEIRO', {
          origem: 'CLIENTE',
          logotipoId: 9,
          nome: 'Apoio X',
          url: '/api/v1/publico/arquivos/p',
          larguraPx: 200,
          alturaPx: 200,
        }),
      ],
    };

    it('lista as variantes, o Nexordem e os parceiros, com fallback no Nexordem', () => {
      const opcoes = opcoesLogotipo(efetivos);
      expect(opcoes.map((o) => o.chave)).toEqual([
        'unidade.logo',
        'unidade.logoFundoEscuro',
        'unidade.simbolo',
        'unidade.logoMonocromatico',
        'sistema.logo',
        'evento.parceiros',
        'parceiro:9',
      ]);
      expect(opcoes[0].imagens[0].src).toContain('/publico/arquivos/a');
      expect(opcoes[0].imagens[0].proporcao).toBe(4);
      expect(opcoes[1].imagens[0].src).toContain('nexordem-horizontal-branco');
      expect(opcoes[6].rotulo).toBe('Parceiro: Apoio X');
      // sem efetivos (carregando): so os do Nexordem e nenhum parceiro
      expect(opcoesLogotipo(null).find((o) => o.chave === 'evento.parceiros')!.imagens).toEqual([]);
    });

    it('a caixa acompanha a proporcao do logo', () => {
      // 20% da largura de uma pagina paisagem com logo 4:1 => 20 * (297/210) / 4
      expect(alturaDoLogotipo(20, 4, 'PAISAGEM')).toBeCloseTo(7.07, 2);
      expect(alturaDoLogotipo(90, 0.1, 'RETRATO')).toBe(100);
      const novo = novoCampo('LOGOTIPO');
      expect(novo.conteudo).toBe('unidade.logo');
      expect(novo.x + novo.largura).toBeLessThanOrEqual(100);
    });
  });
});
