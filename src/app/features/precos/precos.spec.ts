import { describe, expect, it } from 'vitest';
import { RegraDesconto, resumoCriterio, resumoDesconto } from '../../core/models/eventos.models';

const base: RegraDesconto = {
  id: 1,
  eventoId: 1,
  unidadeId: 1,
  unidadeNome: 'Ceilândia',
  nome: 'Teste',
  tipo: 'PERCENTUAL',
  valor: 50,
  criterio: 'CATEGORIA',
  categoriaId: 3,
  categoriaNome: 'Estudante',
  codigoCupom: null,
  comissaoId: null,
  comissaoNome: null,
  limiteUsos: null,
  usosRealizados: 0,
  inicioVigencia: null,
  fimVigencia: null,
  exigeComprovante: false,
  cumulativa: false,
  prioridade: 0,
  ativo: true,
  cpfs: [],
};

describe('precos: resumos', () => {
  it('resume o valor do desconto', () => {
    expect(resumoDesconto({ tipo: 'PERCENTUAL', valor: 12.5 })).toBe('12,5%');
    expect(resumoDesconto({ tipo: 'VALOR_FIXO', valor: 20 }).replace(/\s/g, ' ')).toBe('R$ 20,00');
    expect(resumoDesconto({ tipo: 'ISENCAO', valor: null })).toBe('Isenção');
  });

  it('resume quem recebe o desconto', () => {
    expect(resumoCriterio(base)).toBe('Categoria Estudante');
    expect(resumoCriterio({ ...base, criterio: 'CUPOM', codigoCupom: 'OAB10' })).toBe(
      'Cupom OAB10',
    );
    expect(resumoCriterio({ ...base, criterio: 'MEMBRO_COMISSAO' })).toBe(
      'Integrantes de qualquer comissão da unidade',
    );
    expect(resumoCriterio({ ...base, criterio: 'LISTA_CPF', cpfs: ['1', '2'] })).toBe(
      '2 CPF(s) da lista',
    );
    expect(resumoCriterio({ ...base, criterio: 'PRIMEIROS_N', limiteUsos: 10 })).toBe(
      'Primeiras 10 inscrições',
    );
  });
});
