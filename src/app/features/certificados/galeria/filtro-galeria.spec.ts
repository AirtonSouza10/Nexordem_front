import { filtrarGaleria, FiltrosGaleria, ordemGaleria } from './filtro-galeria';

const base = {
  descricao: null,
  categoria: 'PARTICIPACAO' as const,
  orientacao: 'PAISAGEM' as const,
  ativo: true,
  eventoId: null as number | null,
};
const lista = [
  { ...base, id: 9, nome: 'Zebra da unidade', fabrica: false },
  { ...base, id: 2, nome: 'Moderno', fabrica: true },
  { ...base, id: 1, nome: 'Clássico', fabrica: true, descricao: 'Moldura dourada' },
  { ...base, id: 7, nome: 'Retrato', fabrica: true, orientacao: 'RETRATO' as const },
  { ...base, id: 5, nome: 'Antigo', fabrica: false, ativo: false },
  { ...base, id: 6, nome: 'Personalizado do evento', fabrica: false, eventoId: 3 },
  {
    ...base,
    id: 8,
    nome: 'Palestrante',
    fabrica: false,
    categoria: 'PALESTRANTE' as const,
  },
  {
    ...base,
    id: 10,
    nome: 'Termo de posse',
    fabrica: true,
    orientacao: 'RETRATO' as const,
    categoria: 'POSSE' as const,
  },
];
const todos: FiltrosGaleria = {
  busca: '',
  escopo: null,
  orientacao: null,
  categoria: null,
  situacao: 'ativos',
};
const ids = (f: Partial<FiltrosGaleria>) =>
  filtrarGaleria(lista, { ...todos, ...f }).map((t) => t.id);

describe('filtros da galeria de modelos', () => {
  it('mostra só os ativos e deixa de fora as personalizações de evento', () => {
    expect(ids({})).toEqual([9, 2, 1, 7, 8, 10]);
    expect(ids({ situacao: 'inativos' })).toEqual([5]);
    expect(ids({ situacao: 'todos' })).not.toContain(6);
  });

  it('filtra por escopo, orientação e categoria', () => {
    expect(ids({ escopo: 'sistema' })).toEqual([2, 1, 7, 10]);
    expect(ids({ escopo: 'unidade' })).toEqual([9, 8]);
    expect(ids({ orientacao: 'RETRATO' })).toEqual([7, 10]);
    expect(ids({ categoria: 'PALESTRANTE' })).toEqual([8]);
    expect(ids({ categoria: 'POSSE' })).toEqual([10]);
  });

  it('busca no nome e na descrição sem diferenciar acentos', () => {
    expect(ids({ busca: 'classico' })).toEqual([1]);
    expect(ids({ busca: 'DOURADA' })).toEqual([1]);
  });

  it('ordena os do sistema primeiro, na ordem de carga, e os demais pelo nome', () => {
    expect([...lista].sort(ordemGaleria).map((t) => t.id)).toEqual([1, 2, 7, 10, 5, 8, 6, 9]);
  });
});
