import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuditoriaMaster } from './auditoria-master';

describe('AuditoriaMaster', () => {
  const pagina = (content: unknown[]) => ({
    content,
    page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
  });

  function montar() {
    TestBed.configureTestingModule({
      imports: [AuditoriaMaster],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const f = TestBed.createComponent(AuditoriaMaster);
    const http = TestBed.inject(HttpTestingController);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/master/auditoria/entidades')).flush(['Empresa']);
    http.expectOne((r) => r.url.endsWith('/master/empresas')).flush(pagina([]));
    http
      .expectOne((r) => r.url.endsWith('/master/auditoria'))
      .flush(
        pagina([
          {
            id: 2,
            dataHora: '2026-12-12T16:35:00',
            usuarioId: 9,
            usuarioNome: 'Administrador Master',
            usuarioPapel: 'ADMIN_MASTER',
            empresaId: 3,
            empresaNome: 'ACP',
            entidade: 'Empresa',
            entidadeId: 3,
            acao: 'INATIVACAO',
            dadosAntes: { situacao: 'ATIVA' },
            dadosDepois: { situacao: 'SUSPENSA' },
          },
          {
            id: 1,
            dataHora: '2026-12-11T11:02:00',
            usuarioId: 9,
            usuarioNome: 'Administrador Master',
            usuarioPapel: 'ADMIN_MASTER',
            empresaId: null,
            empresaNome: null,
            entidade: 'Sistema',
            entidadeId: 1,
            acao: 'EDICAO',
            dadosAntes: { ordem: 1 },
            dadosDepois: { ordem: 2 },
          },
        ]),
      );
    f.detectChanges();
    return { f, http, el: f.nativeElement as HTMLElement };
  }

  it('mostra quem fez, o papel, a empresa (ou Plataforma) e o que mudou', () => {
    const { f, el } = montar();
    const linhas = el.querySelectorAll('tr.linha');
    expect(linhas.length).toBe(2);
    expect(linhas[0].textContent).toContain('Administrador master');
    expect(linhas[0].querySelector('a')?.getAttribute('href')).toBe('/master/empresas/3');
    expect(linhas[1].textContent).toContain('Plataforma');

    const botao = linhas[0].querySelector('button') as HTMLButtonElement;
    expect(botao.getAttribute('aria-expanded')).toBe('false');
    botao.click();
    f.detectChanges();
    expect(botao.getAttribute('aria-expanded')).toBe('true');
    const detalhe = el.querySelector('.mudancas') as HTMLElement;
    expect(detalhe.textContent).toContain('Situação');
    expect(detalhe.textContent).toContain('Suspensa');
  });

  it('envia os filtros de autor e empresa para a API', async () => {
    const { f, http } = montar();
    const c = f.componentInstance as unknown as {
      filtros: { patchValue(v: object): void };
    };
    c.filtros.patchValue({ autor: 'ADMIN_EMPRESA', empresaId: 2 });
    await new Promise((r) => setTimeout(r, 350));
    const req = http.expectOne((r) => r.url.endsWith('/master/auditoria'));
    expect(req.request.params.get('autor')).toBe('ADMIN_EMPRESA');
    expect(req.request.params.get('empresaId')).toBe('2');
    expect(req.request.params.get('page')).toBe('0');
    req.flush(pagina([]));
  });
});
