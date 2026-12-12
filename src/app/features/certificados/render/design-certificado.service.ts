import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DesignCertificado } from './design-certificado';

/** API do editor visual de certificados (design de exemplo, previa resolvida, PDF e arquivos). */
@Injectable({ providedIn: 'root' })
export class DesignCertificadoService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/modelos-certificado`;
  private readonly urls = new Map<string, Promise<string>>();

  /** Pasta das fontes embutidas (publica, a mesma que o Chromium usa). */
  readonly urlFontes = `${environment.apiUrl}/publico/certificados/fontes`;

  exemplo(nome: string): Observable<DesignCertificado> {
    return this.http.get<DesignCertificado>(`${this.api}/design/exemplos/${nome}`);
  }

  previa(
    design: DesignCertificado,
    valores?: Record<string, string>,
  ): Observable<DesignCertificado> {
    return this.http.post<DesignCertificado>(`${this.api}/design/previa`, { design, valores });
  }

  pdf(design: DesignCertificado, valores?: Record<string, string>): Observable<Blob> {
    return this.http.post(`${this.api}/design/pdf`, { design, valores }, { responseType: 'blob' });
  }

  enviarFundo(arquivo: File): Observable<{ id: string; contentType: string }> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<{ id: string; contentType: string }>(`${this.api}/fundos`, form);
  }

  /**
   * URL local (blob) de um arquivo do design ("arquivo:uuid"). O arquivo vem com o token pela API; PDF vem como PNG
   * da primeira pagina. Fica guardado enquanto a pagina estiver aberta.
   */
  recurso(ref: string): Promise<string> {
    let url = this.urls.get(ref);
    if (!url) {
      const id = ref.replace(/^arquivo:/, '');
      url = firstValueFrom(
        this.http.get(`${this.api}/fundos/${encodeURIComponent(id)}`, { responseType: 'blob' }),
      ).then((b) => URL.createObjectURL(b));
      this.urls.set(ref, url);
    }
    return url;
  }

  /** Busca antes todos os arquivos do design, para o render receber URLs prontas (sincronas). */
  async prepararRecursos(design: DesignCertificado): Promise<Map<string, string>> {
    const refs = new Set<string>();
    for (const p of design.paginas) {
      if (p.fundo?.tipo === 'imagem' || p.fundo?.tipo === 'pdf') refs.add(p.fundo.arquivo);
      for (const e of p.elementos) if (e.tipo === 'imagem') refs.add(e.props.arquivo);
    }
    const mapa = new Map<string, string>();
    await Promise.all([...refs].map(async (r) => mapa.set(r, await this.recurso(r))));
    return mapa;
  }
}
