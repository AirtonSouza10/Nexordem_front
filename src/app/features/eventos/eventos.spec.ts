import { describe, expect, it } from 'vitest';
import { urlArquivo } from '../../shared/arquivos';
import { formatarCargaHoraria, paraInputDataHora } from '../../shared/formatos';

describe('eventos: formatos', () => {
  it('formata carga horaria em horas e minutos', () => {
    expect(formatarCargaHoraria(480)).toBe('8h');
    expect(formatarCargaHoraria(90)).toBe('1h30');
    expect(formatarCargaHoraria(45)).toBe('45min');
    expect(formatarCargaHoraria(null)).toBe('0min');
  });

  it('converte data ISO para o input datetime-local', () => {
    expect(paraInputDataHora('2027-03-12T19:00:00')).toBe('2027-03-12T19:00');
    expect(paraInputDataHora(null)).toBe('');
  });

  it('monta a URL absoluta de arquivos publicos', () => {
    expect(urlArquivo('/api/v1/publico/arquivos/abc')).toBe(
      'http://localhost:8080/api/v1/publico/arquivos/abc',
    );
    expect(urlArquivo('https://cdn.exemplo/x.png')).toBe('https://cdn.exemplo/x.png');
    expect(urlArquivo(null)).toBeNull();
  });
});
