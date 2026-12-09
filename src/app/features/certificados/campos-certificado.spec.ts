import { describe, expect, it } from 'vitest';
import {
  alturaEmPercentual,
  camposPadrao,
  comExemplos,
  emPercentual,
  novoCampo,
} from './campos-certificado';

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
});
