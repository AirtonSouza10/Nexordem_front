import { DesignCertificado, ElementoCertificado } from '../render/design-certificado';
import { checar } from './checagens';
import {
  comNomeLongo,
  dadosVazios,
  designSonda,
  lerSonda,
  NOME_LONGO,
  pendentes,
  regraAtende,
  resolverLocal,
} from './dados-exemplo';
import { EstadoEditor } from './estado-editor';
import {
  alinhar,
  contraste,
  distribuir,
  encaixar,
  foraDaMargem,
  linhasDeReferencia,
} from './geometria';
import { criarElemento } from './novos-elementos';

function texto(
  id: string,
  t: string,
  x = 20,
  y = 20,
  largura = 100,
  altura = 10,
): ElementoCertificado {
  return {
    id,
    tipo: 'texto',
    x,
    y,
    largura,
    altura,
    props: { texto: t, fonte: 'Inter', tamanho: 12 },
  };
}

function design(
  elementos: ElementoCertificado[],
  verso?: ElementoCertificado[],
): DesignCertificado {
  const paginas: DesignCertificado['paginas'] = [
    { id: 'frente', fundo: { tipo: 'cor', cor: '#ffffff' }, elementos },
  ];
  if (verso)
    paginas.push({ id: 'verso', fundo: { tipo: 'cor', cor: '#ffffff' }, elementos: verso });
  return { versao: 1, pagina: { largura: 297, altura: 210, orientacao: 'PAISAGEM' }, paginas };
}

describe('geometria do editor', () => {
  it('encaixa no centro da pagina e devolve a guia', () => {
    const linhas = linhasDeReferencia({ largura: 297, altura: 210 }, []);
    const r = encaixar({ x: 97, y: 50, largura: 100, altura: 10 }, linhas, 2);
    expect(r.caixa.x).toBeCloseTo(98.5);
    expect(r.guias).toContainEqual({ eixo: 'v', pos: 148.5 });
  });

  it('nao encaixa longe das linhas', () => {
    const linhas = linhasDeReferencia({ largura: 297, altura: 210 }, []);
    const r = encaixar({ x: 40, y: 37, largura: 30, altura: 9 }, linhas, 1);
    expect(r.guias).toEqual([]);
    expect(r.caixa.x).toBe(40);
  });

  it('alinha varios entre si e um so na pagina', () => {
    const els = [
      { x: 10, y: 10, largura: 20, altura: 10 },
      { x: 50, y: 30, largura: 40, altura: 10 },
    ];
    expect(alinhar(els, 'esquerda', { largura: 297, altura: 210 }).map((p) => p.x)).toEqual([
      10, 10,
    ]);
    expect(alinhar(els, 'base', { largura: 297, altura: 210 }).map((p) => p.y)).toEqual([30, 30]);
    expect(alinhar([els[0]], 'centro-h', { largura: 297, altura: 210 })[0].x).toBe(138.5);
  });

  it('distribui com o mesmo espaco', () => {
    const r = distribuir(
      [
        { x: 0, y: 0, largura: 10, altura: 5 },
        { x: 100, y: 0, largura: 10, altura: 5 },
        { x: 20, y: 0, largura: 10, altura: 5 },
      ],
      'h',
    );
    expect(r.map((p) => p.x)).toEqual([0, 100, 50]);
  });

  it('acusa fora da pagina e fora da margem', () => {
    const pag = { largura: 297, altura: 210 };
    expect(foraDaMargem({ x: -1, y: 20, largura: 10, altura: 10 }, pag)).toBe('pagina');
    expect(foraDaMargem({ x: 5, y: 20, largura: 10, altura: 10 }, pag)).toBe('margem');
    expect(foraDaMargem({ x: 20, y: 20, largura: 10, altura: 10 }, pag)).toBeNull();
  });

  it('calcula o contraste WCAG', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contraste('#fff', '#ffffff')).toBeCloseTo(1, 1);
  });
});

describe('estado do editor', () => {
  let e: EstadoEditor;
  beforeEach(() => {
    localStorage.clear();
    e = new EstadoEditor();
    e.carregar(design([texto('a', 'A'), texto('b', 'B', 60, 60)]));
  });

  it('desfaz e refaz', () => {
    e.selecionar('a');
    e.mover(5, 0, 'x');
    expect(e.pagina().elementos[0].x).toBe(25);
    e.desfazer();
    expect(e.pagina().elementos[0].x).toBe(20);
    e.refazer();
    expect(e.pagina().elementos[0].x).toBe(25);
  });

  it('junta alteracoes seguidas do mesmo campo num passo so', () => {
    e.selecionar('a');
    e.mover(1, 0, 'setas');
    e.mover(1, 0, 'setas');
    e.mover(1, 0, 'setas');
    e.desfazer();
    expect(e.pagina().elementos[0].x).toBe(20);
    expect(e.podeDesfazer()).toBe(false);
  });

  it('nao move nem exclui elemento travado', () => {
    e.atualizarElemento('a', (x) => (x.travado = true));
    e.selecionar('a');
    e.mover(10, 10);
    e.excluirSelecionados();
    expect(e.pagina().elementos.find((x) => x.id === 'a')?.x).toBe(20);
  });

  it('copia e cola com id novo e deslocado', () => {
    e.selecionar('a');
    e.copiarSelecionados();
    e.colar();
    const els = e.pagina().elementos;
    expect(els.length).toBe(3);
    expect(els[2].id).not.toBe('a');
    expect(els[2].x).toBe(25);
    expect(e.selecao()).toEqual([els[2].id]);
  });

  it('muda a ordem das camadas', () => {
    e.selecionar('a');
    e.ordenar('frente');
    expect(e.pagina().elementos.map((x) => x.id)).toEqual(['b', 'a']);
    e.ordenar('descer');
    expect(e.pagina().elementos.map((x) => x.id)).toEqual(['a', 'b']);
  });

  it('adiciona e remove o verso', () => {
    e.adicionarVerso();
    expect(e.design().paginas.length).toBe(2);
    expect(e.paginaAtual()).toBe(1);
    e.removerVerso();
    expect(e.design().paginas.length).toBe(1);
  });

  it('troca a orientacao mantendo os elementos na pagina', () => {
    e.trocarOrientacao();
    const d = e.design();
    expect(d.pagina).toEqual({ largura: 210, altura: 297, orientacao: 'RETRATO' });
    for (const x of d.paginas[0].elementos) {
      expect(x.x + x.largura).toBeLessThanOrEqual(210);
    }
  });

  it('cria elementos novos centralizados e a moldura cobrindo a pagina', () => {
    const titulo = criarElemento('titulo', e.design());
    expect(titulo.x * 2 + titulo.largura).toBeCloseTo(297, 0);
    const m = criarElemento('moldura', e.design(), 'art-deco');
    expect(m).toMatchObject({ x: 0, y: 0, largura: 297, altura: 210, travado: true });
  });
});

describe('dados de exemplo do editor', () => {
  it('pede ao servidor so os textos com variaveis que ainda nao conhece', () => {
    const d = design([texto('a', 'Fixo'), texto('b', 'Olá {{participante.nome}}')]);
    const p = pendentes(d, dadosVazios());
    expect(p.textos).toEqual(['{{participante.nome}}', 'Olá {{participante.nome}}']);
    expect(p.base).toBe(true);
    const sonda = designSonda(p.textos, p.qr, p.base, d.pagina);
    expect(sonda.paginas[0].elementos.map((x) => x.id)).toEqual([
      't0',
      't1',
      'ass',
      'prog',
      'parc',
    ]);
  });

  it('le a resposta e preenche o design local, sem perder os elementos de regra', () => {
    const d = design([
      texto('a', 'Olá {{participante.nome}}'),
      { ...texto('oab', 'OAB {{participante.oab}}'), condicao: 'participante.oab' },
      {
        id: 'ass1',
        tipo: 'assinatura',
        x: 0,
        y: 0,
        largura: 50,
        altura: 20,
        props: { indice: 2, fonte: 'Inter', tamanho: 9 },
      },
    ]);
    const p = pendentes(d, dadosVazios());
    const resposta = design([
      texto('t0', 'Ana'),
      texto('t1', 'Olá Ana'),
      texto('t2', 'OAB '),
      texto('t3', ''),
      {
        id: 'ass',
        tipo: 'assinaturas',
        x: 0,
        y: 0,
        largura: 1,
        altura: 1,
        props: { fonte: 'Inter', tamanho: 9, itens: [{ nome: 'Dra. Ana', cargo: 'Presidente' }] },
      },
    ]);
    const dados = lerSonda(resposta, p.textos, p.qr, p.base, dadosVazios());
    const r = resolverLocal(d, dados, []);
    const els = r.design.paginas[0].elementos;
    expect(els[0].tipo === 'texto' && els[0].props.texto).toBe('Olá Ana');
    expect(r.ocultosPelaRegra.has('oab')).toBe(true);
    // assinatura 2 nao existe no evento de exemplo: aparece com aviso
    expect(els[2].tipo === 'assinatura' && els[2].props.cargo).toContain('Não cadastrada');
    // o design original nao muda
    expect(
      d.paginas[0].elementos[0].tipo === 'texto' && d.paginas[0].elementos[0].props.texto,
    ).toContain('{{');
  });

  it('avalia as regras como o backend', () => {
    const v = (x: string) =>
      ({ 'participante.oab': '12345', 'participante.tipo': 'Advogado' })[x] ?? '';
    expect(
      regraAtende({ regra: { variavel: 'participante.oab', operador: 'preenchido' } }, v),
    ).toBe(true);
    expect(
      regraAtende(
        { regra: { variavel: 'participante.tipo', operador: 'igual', valor: 'advogado' } },
        v,
      ),
    ).toBe(true);
    expect(
      regraAtende(
        { regra: { variavel: 'participante.tipo', operador: 'contem', valor: 'estag' } },
        v,
      ),
    ).toBe(false);
    expect(regraAtende({ condicao: 'participante.nada' }, v)).toBe(false);
    expect(regraAtende({ condicao: 'x' }, () => undefined)).toBeNull();
  });

  it('troca o nome de exemplo pelo nome longo nos textos com o nome', () => {
    const dados = dadosVazios();
    dados.textos.set('{{participante.nome}}', 'Ana');
    dados.textos.set(
      'Certifico que {{participante.nome}} participou',
      'Certifico que Ana participou',
    );
    dados.textos.set('{{evento.titulo}}', 'Ana e o congresso');
    const longo = comNomeLongo(dados);
    expect(longo.textos.get('Certifico que {{participante.nome}} participou')).toContain(
      NOME_LONGO,
    );
    expect(longo.textos.get('{{evento.titulo}}')).toBe('Ana e o congresso');
  });
});

describe('checagens do editor', () => {
  it('avisa margem, falta de validacao, variavel desconhecida e texto que nao cabe', () => {
    const d = design([
      texto('a', 'Olá {{participante.nomee}}', 3, 20),
      texto('b', 'Corpo', 40, 40),
    ]);
    const r = checar(d, new Set(['participante.nome']), {
      naoCabem: new Set(['b']),
      nomeLongoNaoCabe: new Set(),
      baixaResolucao: new Map(),
    });
    const msgs = r.map((c) => c.mensagem).join('\n');
    expect(msgs).toContain('margem de segurança');
    expect(msgs).toContain('QR code nem o código de validação');
    expect(msgs).toContain('{{participante.nomee}}');
    expect(msgs).toContain('não cabe na caixa');
    expect(r[0].nivel).toBe('erro');
  });

  it('nao avisa validacao quando ha QR code', () => {
    const d = design([
      texto('a', 'Nome', 40, 40),
      {
        id: 'q',
        tipo: 'qrcode',
        x: 40,
        y: 100,
        largura: 20,
        altura: 20,
        props: { conteudo: '{{certificado.urlValidacao}}' },
      },
    ]);
    expect(
      checar(d, null, null)
        .map((c) => c.mensagem)
        .join(),
    ).not.toContain('validação');
  });
});
