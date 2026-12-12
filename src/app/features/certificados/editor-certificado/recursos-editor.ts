/**
 * Arquivos do design no editor (imagens, logotipos, molduras, fontes enviadas): baixados com o token pela API e
 * guardados como URL local (blob). O render pede a URL de forma sincrona; o que ainda nao chegou volta como imagem
 * transparente e, quando chega, `versao` muda para o editor desenhar de novo.
 */
import { signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';

export const IMAGEM_VAZIA =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Imagem mostrada quando o arquivo nao abre (removido ou sem acesso). */
export const IMAGEM_INDISPONIVEL =
  'data:image/svg+xml;base64,' +
  btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60" fill="#f1f5f9" ' +
      'stroke="#94a3b8" stroke-dasharray="4 3"/><text x="50" y="34" font-size="8" text-anchor="middle" ' +
      'fill="#64748b" font-family="sans-serif">indisponível</text></svg>',
  );

export class RecursosEditor {
  readonly versao = signal(0);
  private readonly urls = new Map<string, string>();
  private readonly buscando = new Map<string, Promise<void>>();

  constructor(
    private readonly baixar: (ref: string, unidadeId: number | null) => Observable<Blob>,
    private readonly unidade: () => number | null,
  ) {}

  private chave(ref: string): string {
    // logotipos dependem da unidade; o resto e global
    return ref.startsWith('logotipo:') ? `${this.unidade() ?? ''}|${ref}` : ref;
  }

  url = (ref: string): string => {
    if (!ref) return IMAGEM_INDISPONIVEL;
    if (ref.startsWith('data:') || ref.startsWith('blob:')) return ref;
    const u = this.urls.get(this.chave(ref));
    if (u) return u;
    void this.buscar(ref).then(() => this.versao.update((v) => v + 1));
    return IMAGEM_VAZIA;
  };

  /** Ja baixado? */
  pronto(ref: string): boolean {
    return this.urls.has(this.chave(ref));
  }

  buscar(ref: string): Promise<void> {
    const chave = this.chave(ref);
    let p = this.buscando.get(chave);
    if (!p) {
      p = firstValueFrom(this.baixar(ref, this.unidade()))
        .then((b) => {
          this.urls.set(chave, URL.createObjectURL(b));
        })
        .catch(() => {
          this.urls.set(chave, IMAGEM_INDISPONIVEL);
        });
      this.buscando.set(chave, p);
    }
    return p;
  }

  /** Baixa antes de desenhar (fontes: o @font-face precisa da URL final). */
  async preparar(refs: string[]): Promise<void> {
    await Promise.all(refs.filter((r) => r && !r.startsWith('data:')).map((r) => this.buscar(r)));
  }

  limpar(): void {
    for (const u of this.urls.values()) if (u.startsWith('blob:')) URL.revokeObjectURL(u);
    this.urls.clear();
    this.buscando.clear();
  }
}
