import { montarMotivo } from './preferencias-mailing';

describe('montarMotivo', () => {
  it('sem escolha não envia motivo', () => {
    expect(montarMotivo(null, 'texto')).toBeNull();
  });

  it('usa o motivo pronto e ignora o texto livre', () => {
    expect(montarMotivo('Recebo e-mails demais', 'ignorado')).toBe('Recebo e-mails demais');
  });

  it('"Outro" usa o texto livre, limitado a 300 caracteres', () => {
    expect(montarMotivo('Outro', '  mudei de área  ')).toBe('mudei de área');
    expect(montarMotivo('Outro', 'x'.repeat(400))?.length).toBe(300);
    expect(montarMotivo('Outro', '   ')).toBe('Outro');
  });
});
