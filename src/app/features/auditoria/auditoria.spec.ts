import { RegistroAuditoria } from '../../core/models/auditoria.models';
import { autorDoRegistro, formatarValor, linkDoRegistro, mudancas, rotuloCampo } from './auditoria';

describe('auditoria', () => {
  it('numa edicao lista so os campos alterados, com nomes legiveis', () => {
    const lista = mudancas(
      {
        id: 1,
        nomeCompleto: 'Ana',
        tipo: 'ADVOGADO',
        tipoNome: 'Advogado(a)',
        ativo: true,
        atualizadoEm: 'x',
      },
      {
        id: 1,
        nomeCompleto: 'Ana Souza',
        tipo: 'ADVOGADO',
        tipoNome: 'Advogado(a)',
        ativo: false,
        atualizadoEm: 'y',
      },
    );
    expect(lista).toEqual([
      { campo: 'Nome completo', antes: 'Ana', depois: 'Ana Souza' },
      { campo: 'Ativo', antes: 'Sim', depois: 'Não' },
    ]);
  });

  it('numa criacao lista o que foi gravado, sem campos tecnicos', () => {
    const lista = mudancas(null, {
      id: 3,
      cargo: 'PRESIDENTE',
      comissaoId: 9,
      comissaoNome: 'Júri',
    });
    expect(lista).toEqual([
      { campo: 'Cargo', antes: '', depois: 'Presidente' },
      { campo: 'Comissão', antes: '', depois: 'Júri' },
    ]);
  });

  it('formata valores e campos desconhecidos', () => {
    expect(formatarValor(null)).toBe('—');
    expect(
      formatarValor([
        { id: 1, nome: 'Sede' },
        { id: 2, nome: 'Gama' },
      ]),
    ).toBe('Sede, Gama');
    expect(rotuloCampo('statusNovoCampo')).toBe('Status novo campo');
  });

  it('identifica quem fez quando nao ha usuario', () => {
    const r = {
      id: 1,
      dataHora: '',
      usuarioId: null,
      usuarioNome: null,
      entidade: 'VinculoComissao',
      entidadeId: 1,
      acao: 'CRIACAO',
      dadosAntes: null,
    } as const;
    expect(
      autorDoRegistro({ ...r, dadosDepois: { origem: 'IMPORTACAO' } } as RegistroAuditoria),
    ).toBe('Importação das planilhas');
    expect(
      autorDoRegistro({ ...r, dadosDepois: { origem: 'FORMULARIO' } } as RegistroAuditoria),
    ).toBe('Formulário público');
  });

  it('aponta para a tela do registro', () => {
    const base = {
      id: 1,
      dataHora: '',
      usuarioId: 1,
      usuarioNome: 'A',
      acao: 'EDICAO',
      dadosAntes: null,
    } as const;
    expect(
      linkDoRegistro({
        ...base,
        entidade: 'Pessoa',
        entidadeId: 5,
        dadosDepois: {},
      } as RegistroAuditoria),
    ).toEqual(['/pessoas', 5]);
    expect(
      linkDoRegistro({
        ...base,
        entidade: 'VinculoComissao',
        entidadeId: 8,
        dadosDepois: { comissaoId: 4 },
      } as RegistroAuditoria),
    ).toEqual(['/comissoes', 4]);
    expect(
      linkDoRegistro({
        ...base,
        entidade: 'Usuario',
        entidadeId: 2,
        dadosDepois: {},
      } as RegistroAuditoria),
    ).toBeNull();
  });
});
