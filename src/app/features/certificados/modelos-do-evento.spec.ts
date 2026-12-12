import { ConfiguracaoCertificado, ModeloCertificado } from '../../core/models/certificados.models';
import { CertificadoTemplate } from './editor-certificado/editor-certificado.service';
import { escolhasDoEvento } from './modelos-do-evento';

function template(id: number, extra: Partial<CertificadoTemplate> = {}): CertificadoTemplate {
  return {
    id,
    nome: 'Template ' + id,
    descricao: null,
    unidadeId: 2,
    unidadeNome: 'Ceilândia',
    eventoId: null,
    categoria: 'PARTICIPACAO',
    orientacao: 'PAISAGEM',
    modoEdicao: 'LIVRE',
    fabrica: false,
    ativo: true,
    versaoAtual: 1,
    atualizadoEm: '2026-12-12T10:00:00',
    podeEditar: true,
    layoutTravado: false,
    origemId: null,
    modeloLegadoId: null,
    design: null,
    ...extra,
  };
}

const html = [
  { id: 1, nome: 'Clássico HTML', tipo: 'HTML', ativo: true },
  { id: 4, nome: 'Imagem de fundo', tipo: 'IMAGEM_FUNDO', ativo: true },
] as ModeloCertificado[];

function config(extra: Partial<ConfiguracaoCertificado>): ConfiguracaoCertificado {
  return {
    modeloParticipanteId: null,
    modeloPalestranteId: null,
    modeloOrganizadorId: null,
    textoParticipante: null,
    textoPalestrante: null,
    textoOrganizador: null,
    assinaturas: [],
    incluirVerso: false,
    cargaEquipe: 'SESSAO_OU_EVENTO',
    emitirAoFinalizar: false,
    templateParticipanteId: null,
    templatePalestranteId: null,
    templateOrganizadorId: null,
    ...extra,
  };
}

describe('modelos do evento por tipo', () => {
  const fabrica = template(6, { fabrica: true, unidadeId: null, nome: 'Clássico' });
  const doEvento = template(16, { eventoId: 1, origemId: 7, nome: 'Moderno · Congresso' });
  const convertido = template(15, { modeloLegadoId: 4 });
  const todos = [fabrica, doEvento, convertido];

  it('sem nada escolhido: padrao da unidade e os outros tipos iguais ao dos participantes', () => {
    const r = escolhasDoEvento(config({}), todos, html, todos);
    expect(r.map((e) => e.origem)).toEqual([
      'Primeiro modelo ativo da unidade',
      'Igual ao dos participantes',
      'Igual ao dos participantes',
    ]);
  });

  it('template tem precedencia e mostra a origem; os herdados seguem o dos participantes', () => {
    const r = escolhasDoEvento(
      config({ templateParticipanteId: 6, modeloParticipanteId: 1, templatePalestranteId: 16 }),
      todos,
      html,
      todos,
    );
    expect(r[0].template?.id).toBe(6);
    expect(r[0].modelo).toBeNull();
    expect(r[0].origem).toBe('Do sistema');
    expect(r[1].origem).toBe('Deste evento');
    expect(r[2].herdado).toBe(true);
    expect(r[2].template?.id).toBe(6);
  });

  it('modelo antigo com versao convertida oferece usar a do editor visual', () => {
    const r = escolhasDoEvento(config({ modeloParticipanteId: 4 }), todos, html, todos);
    expect(r[0].origem).toBe('HTML (avançado)');
    expect(r[0].convertido?.id).toBe(15);
    expect(r[1].convertido).toBeNull();
  });
});
