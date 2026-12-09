import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { montarParams } from '../core/http/params';
import { NotificacaoService } from './notificacao.service';

/** Baixa as planilhas .xlsx geradas pelo backend (/exportacao/...). */
@Injectable({ providedIn: 'root' })
export class ExportacaoService {
  private readonly http = inject(HttpClient);
  private readonly notificacao = inject(NotificacaoService);
  private readonly api = `${environment.apiUrl}/exportacao`;

  /** Ha uma exportacao em andamento (para desabilitar os botoes). */
  readonly exportando = signal(false);

  comissoesDaUnidade(unidadeId: number): void {
    this.baixar(`/unidades/${unidadeId}/comissoes`, {}, 'comissoes.xlsx');
  }

  pessoas(filtros: Record<string, unknown>): void {
    this.baixar('/pessoas', filtros, 'pessoas.xlsx');
  }

  inscricoes(filtros: Record<string, unknown>): void {
    this.baixar('/inscricoes', filtros, 'inscricoes.xlsx');
  }

  /** Baixa um arquivo de qualquer endpoint da API (url completa). */
  baixarDe(
    url: string,
    filtros: Record<string, unknown>,
    nomePadrao: string,
    mensagem = 'Planilha gerada.',
  ): void {
    this.baixar(url, filtros, nomePadrao, true, mensagem);
  }

  /** Abre um arquivo protegido (comprovante) em outra aba. */
  abrir(url: string): void {
    const aba = window.open('', '_blank');
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const local = URL.createObjectURL(blob);
        if (aba) aba.location.href = local;
        else window.open(local, '_blank');
        setTimeout(() => URL.revokeObjectURL(local), 60_000);
      },
      error: () => aba?.close(),
    });
  }

  private baixar(
    caminho: string,
    filtros: Record<string, unknown>,
    nomePadrao: string,
    completa = false,
    mensagem = 'Planilha gerada.',
  ): void {
    if (this.exportando()) return;
    this.exportando.set(true);
    this.http
      .get(completa ? caminho : `${this.api}${caminho}`, {
        params: montarParams(filtros),
        responseType: 'blob',
        observe: 'response',
      })
      .subscribe({
        next: (resp) => {
          this.salvar(resp, nomePadrao);
          this.exportando.set(false);
          this.notificacao.sucesso(mensagem);
        },
        error: () => this.exportando.set(false),
      });
  }

  private salvar(resp: HttpResponse<Blob>, nomePadrao: string): void {
    const url = URL.createObjectURL(resp.body!);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeDoArquivo(resp.headers.get('Content-Disposition')) ?? nomePadrao;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Extrai o nome do arquivo do cabecalho Content-Disposition (attachment; filename="x.xlsx"). */
export function nomeDoArquivo(cabecalho: string | null): string | null {
  const m = cabecalho?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  return m ? decodeURIComponent(m[1]) : null;
}
