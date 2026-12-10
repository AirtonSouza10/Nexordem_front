import { semanasDoMes } from './calendario-campanhas';
import { rotuloPonto } from './campanha-relatorio';
import { taxaCampanha } from './visao-geral-mailing';

describe('semanasDoMes', () => {
  it('cobre o mês em semanas de domingo a sábado', () => {
    // dezembro de 2026 começa numa terça e termina numa quinta
    const s = semanasDoMes(2026, 11, new Date(2026, 11, 10));
    expect(s.length).toBe(5);
    expect(s[0][0].data).toBe('2026-11-29');
    expect(s[0][0].doMes).toBe(false);
    expect(s[0][2].data).toBe('2026-12-01');
    expect(s[4][6].data).toBe('2027-01-02');
    expect(
      s
        .flat()
        .filter((d) => d.hoje)
        .map((d) => d.data),
    ).toEqual(['2026-12-10']);
    expect(s.every((w) => w.length === 7)).toBe(true);
  });
});

describe('relatório', () => {
  it('rótulos da linha do tempo por hora e por dia', () => {
    expect(rotuloPonto('2026-12-09T14:00:00', 'HORA')).toBe('09/12 14h');
    expect(rotuloPonto('2026-12-09T00:00:00', 'DIA')).toBe('09/12');
  });

  it('taxa com uma casa, e traço sem rastreamento', () => {
    expect(taxaCampanha(2, 3, true)).toBe('66,7%');
    expect(taxaCampanha(0, 0, true)).toBe('0%');
    expect(taxaCampanha(5, 10, false)).toBe('—');
  });
});
