import {
  CategoriaCertificado,
  CertificadoTemplate,
} from '../editor-certificado/editor-certificado.service';
import { Orientacao } from '../render/design-certificado';

export interface FiltrosGaleria {
  busca: string;
  escopo: 'sistema' | 'unidade' | null;
  orientacao: Orientacao | null;
  categoria: CategoriaCertificado | null;
  situacao: 'ativos' | 'inativos' | 'todos';
}

type Item = Pick<
  CertificadoTemplate,
  'id' | 'nome' | 'descricao' | 'fabrica' | 'orientacao' | 'categoria' | 'ativo' | 'eventoId'
>;

/** Modelos da galeria que atendem aos filtros (as personalizacoes de evento ficam de fora). */
export function filtrarGaleria<T extends Item>(lista: T[], f: FiltrosGaleria): T[] {
  const termo = normalizar(f.busca);
  return lista.filter(
    (t) =>
      t.eventoId == null &&
      (!termo || normalizar(`${t.nome} ${t.descricao ?? ''}`).includes(termo)) &&
      (!f.escopo || (f.escopo === 'sistema') === t.fabrica) &&
      (!f.orientacao || t.orientacao === f.orientacao) &&
      (!f.categoria || t.categoria === f.categoria) &&
      (f.situacao === 'todos' || (f.situacao === 'ativos') === t.ativo),
  );
}

/** Do sistema primeiro (na ordem de carga), depois os da unidade pelo nome. */
export function ordemGaleria(a: Item, b: Item): number {
  if (a.fabrica !== b.fabrica) return a.fabrica ? -1 : 1;
  return a.fabrica ? a.id - b.id : a.nome.localeCompare(b.nome, 'pt-BR');
}

function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
