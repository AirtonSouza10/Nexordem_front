import { describe, expect, it } from 'vitest';
import { IndicadoresEvento, ocupacao, percentual, recebido } from './relatorio-evento.models';

describe('relatorio do evento', () => {
  it('calcula percentual sem dividir por zero e sem passar de 100', () => {
    expect(percentual(1, 2)).toBe(50);
    expect(percentual(3, 0)).toBe(0);
    expect(percentual(5, null)).toBe(0);
    expect(percentual(150, 100)).toBe(100);
  });

  it('ocupacao so existe quando ha limite de vagas', () => {
    const base = { inscritos: 30, capacidade: 120 } as IndicadoresEvento;
    expect(ocupacao(base)).toBe(25);
    expect(ocupacao({ ...base, capacidade: null })).toBeNull();
  });

  it('mostra quanto do previsto ja entrou', () => {
    expect(
      recebido({
        gratuito: false,
        previsto: 580,
        confirmado: 380,
        aReceber: 200,
        descontos: 20,
        isentos: 0,
      }),
    ).toBe(66);
  });
});
