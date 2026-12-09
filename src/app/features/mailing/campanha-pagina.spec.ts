import { describe, expect, it } from 'vitest';
import { campanhaEditavel } from '../../core/models/mailing.models';
import { agoraEmBrasilia } from './campanha-pagina';

describe('campanha', () => {
  it('agoraEmBrasilia devolve data e hora nos formatos dos campos', () => {
    const a = agoraEmBrasilia();
    expect(a.data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(a.hora).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
  });

  it('so rascunho e agendada podem ser editadas', () => {
    expect(campanhaEditavel('RASCUNHO')).toBe(true);
    expect(campanhaEditavel('AGENDADA')).toBe(true);
    expect(campanhaEditavel('ENVIANDO')).toBe(false);
    expect(campanhaEditavel('PAUSADA')).toBe(false);
    expect(campanhaEditavel('CONCLUIDA')).toBe(false);
  });
});
