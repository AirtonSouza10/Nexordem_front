import { LogotipoEfetivo, LogotiposEfetivos, VarianteLogotipo } from '../models/logotipos.models';
import {
  LOGO_NEXORDEM,
  SIMBOLO_NEXORDEM_BRANCO,
  logoParaFundoEscuro,
  simboloParaFundoEscuro,
  srcLogotipo,
} from './logotipo-fallback';

const nexordem = (v: VarianteLogotipo): LogotipoEfetivo => ({
  variante: v,
  origem: 'NEXORDEM',
  logotipoId: null,
  unidadeId: null,
  nome: 'Nexordem',
  url: null,
  pngUrl: null,
  larguraPx: null,
  alturaPx: null,
});
const doCliente = (v: VarianteLogotipo, id: number): LogotipoEfetivo => ({
  ...nexordem(v),
  origem: 'UNIDADE',
  logotipoId: id,
  nome: 'Cliente',
  url: `/api/v1/publico/arquivos/${id}`,
});
const efetivos = (p: Partial<LogotiposEfetivos> = {}): LogotiposEfetivos => ({
  unidadeId: 1,
  unidadeNome: 'Sede',
  principal: nexordem('PRINCIPAL'),
  fundoEscuro: nexordem('FUNDO_ESCURO'),
  simbolo: nexordem('SIMBOLO'),
  monocromatico: nexordem('MONOCROMATICO'),
  parceiros: [],
  ...p,
});

describe('fallback de logotipo', () => {
  it('usa o logotipo do cliente e, sem ele, o do Nexordem', () => {
    expect(srcLogotipo(doCliente('PRINCIPAL', 7), 'PRINCIPAL')).toContain(
      '/api/v1/publico/arquivos/7',
    );
    expect(srcLogotipo(nexordem('PRINCIPAL'), 'PRINCIPAL')).toBe(LOGO_NEXORDEM.PRINCIPAL);
    expect(srcLogotipo(null, 'SIMBOLO')).toBe(LOGO_NEXORDEM.SIMBOLO);
  });

  it('em fundo escuro: versao escura, senao principal num chip claro, senao Nexordem branco', () => {
    const escura = logoParaFundoEscuro(efetivos({ fundoEscuro: doCliente('FUNDO_ESCURO', 2) }));
    expect(escura).toEqual(expect.objectContaining({ emChip: false, doCliente: true }));
    expect(escura.src).toContain('/arquivos/2');

    const chip = logoParaFundoEscuro(efetivos({ principal: doCliente('PRINCIPAL', 3) }));
    expect(chip).toEqual(expect.objectContaining({ emChip: true, doCliente: true }));

    expect(logoParaFundoEscuro(efetivos())).toEqual({
      src: LOGO_NEXORDEM.FUNDO_ESCURO,
      emChip: false,
      doCliente: false,
    });
    expect(logoParaFundoEscuro(null).doCliente).toBe(false);
  });

  it('simbolo para o menu recolhido', () => {
    expect(simboloParaFundoEscuro(efetivos()).src).toBe(SIMBOLO_NEXORDEM_BRANCO);
    expect(simboloParaFundoEscuro(efetivos({ simbolo: doCliente('SIMBOLO', 4) })).emChip).toBe(
      true,
    );
  });
});
