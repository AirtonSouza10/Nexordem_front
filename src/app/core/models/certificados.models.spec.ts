import { describe, expect, it } from 'vitest';
import { mensagemDeErro } from '../../features/certificados/modelo-certificado-editor';
import { horas } from './certificados.models';

describe('certificados', () => {
  it('formata a carga horaria em horas', () => {
    expect(horas(60)).toBe('1 hora');
    expect(horas(180)).toBe('3 horas');
    expect(horas(90)).toBe('1h30');
    expect(horas(0)).toBe('0 horas');
  });

  it('le a mensagem da API dentro do Blob de erro', async () => {
    const corpo = new Blob([
      JSON.stringify({ codigo: 'X', mensagem: 'Modelo inválido: chave sem fechar' }),
    ]);
    expect(await mensagemDeErro({ error: corpo })).toBe('Modelo inválido: chave sem fechar');
    expect(await mensagemDeErro({ error: new Blob(['<html>']) })).toBe(
      'Não foi possível gerar a pré-visualização.',
    );
    expect(await mensagemDeErro(null)).toBe('Não foi possível gerar a pré-visualização.');
  });
});
