import { describe, expect, it } from 'vitest';
import { descreverFiltro, paraDataHoraLocal, progresso } from './campanhas.models';

describe('campanhas de e-mail', () => {
  it('progresso conta o que ja saiu da fila', () => {
    expect(progresso({ totalDestinatarios: 0, pendentes: 0 })).toBe(0);
    expect(progresso({ totalDestinatarios: 4, pendentes: 1 })).toBe(75);
    expect(progresso({ totalDestinatarios: 3, pendentes: 0 })).toBe(100);
  });

  it('descreve os grupos e as escolhas manuais', () => {
    expect(
      descreverFiltro({
        grupos: ['PRESENTES', 'PALESTRANTES'],
        categoriaIds: [],
        inscricaoIds: [],
        equipeIds: [],
      }),
    ).toBe('Presentes, Palestrantes');
    expect(
      descreverFiltro({ grupos: [], categoriaIds: [], inscricaoIds: [1, 2], equipeIds: [3] }),
    ).toBe('3 escolhido(s) na lista');
    expect(descreverFiltro({ grupos: [], categoriaIds: [], inscricaoIds: [], equipeIds: [] })).toBe(
      'Ninguém',
    );
  });

  it('formata para o campo datetime-local', () => {
    expect(paraDataHoraLocal(new Date(2026, 11, 8, 9, 5))).toBe('2026-12-08T09:05');
  });
});
