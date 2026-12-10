import { describe, expect, it } from 'vitest';
import { chaveExtra } from '../../features/mailing/importar-contatos';
import { corTextoSobre } from './mailing.models';

describe('mailing', () => {
  it('gera a chave do campo extra como o backend', () => {
    expect(chaveExtra('Área de atuação')).toBe('areaDeAtuacao');
    expect(chaveExtra('Nº OAB')).toBe('nOab');
    expect(chaveExtra('2024')).toBe('campo2024');
    expect(chaveExtra('Nome')).toBe('nomeExtra');
  });

  it('escolhe texto legivel sobre a cor da categoria', () => {
    expect(corTextoSobre('#0B1B3F')).toBe('#ffffff');
    expect(corTextoSobre('#FDE68A')).toBe('#0b1b3f');
    expect(corTextoSobre('invalida')).toBe('#ffffff');
  });
});
