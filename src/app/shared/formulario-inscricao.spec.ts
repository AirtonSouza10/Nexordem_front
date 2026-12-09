import { describe, expect, it } from 'vitest';
import { PerguntaFormulario } from '../core/models/inscricoes-evento.models';
import { dadosDoParticipante, exigirOab, grupoParticipante } from './campos-participante';
import { grupoPerguntas, respostasDo } from './campos-perguntas';

const pergunta = (
  id: number,
  tipo: PerguntaFormulario['tipo'],
  obrigatoria: boolean,
): PerguntaFormulario => ({
  id,
  rotulo: 'P' + id,
  tipo,
  opcoes: ['A', 'B'],
  obrigatoria,
  ordem: id,
});

describe('formulário de inscrição', () => {
  it('exige as perguntas obrigatórias e envia só o que foi respondido', () => {
    const g = grupoPerguntas([
      pergunta(1, 'SELECAO', true),
      pergunta(2, 'MULTIPLA', true),
      pergunta(3, 'TEXTO', false),
    ]);
    expect(g.valid).toBe(false);
    g.patchValue({ '1': 'A', '2': ['A', 'B'] });
    expect(g.valid).toBe(true);
    expect(respostasDo(g)).toEqual({ 1: 'A', 2: ['A', 'B'] });
  });

  it('sem respostas devolve null', () => {
    expect(respostasDo(grupoPerguntas([pergunta(1, 'TEXTO', false)]))).toBeNull();
  });

  it('OAB passa a ser obrigatória para advogado e os dados saem normalizados', () => {
    const g = grupoParticipante();
    g.setValue({
      nomeCompleto: ' Ana Silva ',
      cpf: '529.982.247-25',
      email: 'ana@teste.local',
      telefone: '(61) 99999-0000',
      oabNumero: '',
      oabUf: 'df',
    });
    expect(g.valid).toBe(true);
    exigirOab(g, true);
    expect(g.valid).toBe(false);
    g.controls.oabNumero.setValue('12345a');
    expect(g.valid).toBe(true);
    expect(dadosDoParticipante(g)).toEqual({
      nomeCompleto: 'Ana Silva',
      cpf: '52998224725',
      email: 'ana@teste.local',
      telefone: '61999990000',
      oabNumero: '12345A',
      oabUf: 'DF',
    });
  });
});
