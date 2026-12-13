import { describe, expect, it } from 'vitest';
import {
  expressoes,
  mensagemProblemas,
  montarExpressao,
  nomesAceitos,
  ocorrencias,
  paraLista,
  problemasVariaveis,
} from './variaveis';
import { VariaveisContexto } from './variaveis.models';

const contexto: VariaveisContexto = {
  contexto: 'EVENTO_INSCRICAO',
  toleradas: ['link.descadastro'],
  formatacoes: ['capitalizar', 'data', 'horas', 'maiusculas', 'minusculas'],
  grupos: [
    {
      grupo: 'PARTICIPANTE',
      rotulo: 'Participante',
      variaveis: [
        {
          chave: 'participante.nome',
          rotulo: 'Nome completo',
          descricao: 'Nome completo',
          tipo: 'TEXTO',
          grupo: 'PARTICIPANTE',
          exemplo: 'Maria',
          bruta: false,
          formatacoes: [{ expressao: 'maiusculas', rotulo: 'Maiúsculas', exemplo: 'MARIA' }],
        },
      ],
    },
    {
      grupo: 'EVENTO',
      rotulo: 'Evento',
      variaveis: [
        {
          chave: 'evento.dataInicio',
          rotulo: 'Data de início',
          descricao: 'Data de início por extenso',
          tipo: 'DATA',
          grupo: 'EVENTO',
          exemplo: '7 de dezembro de 2026',
          bruta: false,
          formatacoes: [],
        },
      ],
    },
  ],
};

describe('registro de variaveis no front', () => {
  it('achata o menu agrupado mantendo grupo, tipo e formatacoes', () => {
    const l = paraLista(contexto);
    expect(l.map((v) => [v.nome, v.grupo, v.tipo])).toEqual([
      ['participante.nome', 'Participante', 'TEXTO'],
      ['evento.dataInicio', 'Evento', 'DATA'],
    ]);
    expect(l[0].formatacoes?.[0].exemplo).toBe('MARIA');
  });

  it('le formatacoes, valor padrao, aspas codificadas e variaveis em enderecos', () => {
    const e = expressoes(
      'Oi {{participante.nome | capitalizar | "colega"}} em {{evento.dataInicio | data:&quot;dd/MM&quot;}}' +
        ' <a href="%7B%7Blink.descadastro%7D%7D">sair</a>',
    );
    expect(e.map((x) => x.nome)).toEqual([
      'participante.nome',
      'evento.dataInicio',
      'link.descadastro',
    ]);
    expect(e[0].filtros).toEqual([
      { nome: 'capitalizar', argumento: null },
      { nome: null, argumento: 'colega' },
    ]);
    expect(e[1].filtros).toEqual([{ nome: 'data', argumento: 'dd/MM' }]);
  });

  it('aponta desconhecidas (inclusive em secoes) e formatacoes erradas, aceitando as toleradas', () => {
    const aceitas = nomesAceitos(paraLista(contexto), contexto.toleradas);
    const ok = problemasVariaveis(
      ['{{participante.nome | maiusculas}} <a href="{{link.descadastro}}">x</a>'],
      aceitas,
    );
    expect(ok).toEqual({ desconhecidas: [], formatacoes: [] });
    const p = problemasVariaveis(
      [
        '{{participante.apelido}} {{#comissao.nome}}x{{/comissao.nome}}',
        '{{participante.nome | gritar}} {{evento.dataInicio | data}}',
        null,
      ],
      aceitas,
    );
    expect(p.desconhecidas).toEqual(['{{participante.apelido}}', '{{#comissao.nome}}']);
    expect(p.formatacoes).toEqual([
      '{{participante.nome | gritar}}',
      '{{evento.dataInicio | data}}',
    ]);
    expect(mensagemProblemas(p)).toContain('Variáveis desconhecidas: {{participante.apelido}}');
    expect(mensagemProblemas(ok)).toBeNull();
  });

  it('monta a expressao com formatacao e valor padrao', () => {
    expect(montarExpressao('participante.nome')).toBe('{{participante.nome}}');
    expect(montarExpressao('evento.dataInicio', 'data:"dd/MM/yyyy"')).toBe(
      '{{evento.dataInicio | data:"dd/MM/yyyy"}}',
    );
    expect(montarExpressao('participante.nome', 'maiusculas', 'Prezado "(a)"')).toBe(
      '{{participante.nome | maiusculas | "Prezado (a)"}}',
    );
  });

  it('localiza as variaveis no texto para destacar', () => {
    expect(ocorrencias('Oi {{a.b}}, {{c | maiusculas}}!')).toEqual([
      { nome: 'a.b', inicio: 3, fim: 10 },
      { nome: 'c', inicio: 12, fim: 30 },
    ]);
  });

  it('aceita a data em ata (extenso), a formatacao do termo de posse', () => {
    const p = problemasVariaveis(
      ['{{posse.data | extenso}}', '{{posse.data | extensao}}'],
      ['posse.data'],
    );
    expect(p.formatacoes).toEqual(['{{posse.data | extensao}}']);
  });
});
