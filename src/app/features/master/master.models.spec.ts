import { formatarCnpj, gerarSlug } from './master.models';

describe('master.models', () => {
  it('gera o identificador sem acentos, em minusculas e com hifens', () => {
    expect(gerarSlug('  Ordem dos Advogados — Seção DF ')).toBe('ordem-dos-advogados-secao-df');
    expect(gerarSlug('Clínica São João!!')).toBe('clinica-sao-joao');
  });

  it('formata o CNPJ so quando tem 14 digitos', () => {
    expect(formatarCnpj('12345678000190')).toBe('12.345.678/0001-90');
    expect(formatarCnpj(null)).toBe('');
    expect(formatarCnpj('123')).toBe('123');
  });
});
