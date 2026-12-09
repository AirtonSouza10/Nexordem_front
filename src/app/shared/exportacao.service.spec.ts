import { nomeDoArquivo } from './exportacao.service';

describe('nomeDoArquivo', () => {
  it('le o nome do Content-Disposition', () => {
    expect(nomeDoArquivo('attachment; filename="pessoas-2026-12-07.xlsx"')).toBe(
      'pessoas-2026-12-07.xlsx',
    );
    expect(nomeDoArquivo("attachment; filename*=UTF-8''comiss%C3%B5es.xlsx")).toBe(
      'comissões.xlsx',
    );
    expect(nomeDoArquivo(null)).toBeNull();
  });
});
