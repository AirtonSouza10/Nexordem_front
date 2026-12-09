import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { resumoParaCompartilhar } from '../../shared/compartilhamento';
import { LogoPublico } from './logo-publico';

const efetivo = (origem: string, url: string | null) => ({
  variante: 'PRINCIPAL',
  origem,
  logotipoId: null,
  unidadeId: null,
  nome: 'x',
  url,
  pngUrl: null,
  larguraPx: null,
  alturaPx: null,
});

describe('LogoPublico', () => {
  let http: HttpTestingController;

  function montar(unidadeId: number | null | undefined) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(LogoPublico);
    f.componentRef.setInput('unidadeId', unidadeId);
    f.detectChanges();
    return f;
  }

  afterEach(() => http.verify());

  it('com a unidade ainda indefinida nao busca nem exibe nada', () => {
    const f = montar(undefined);
    http.expectNone((r) => r.url.endsWith('/publico/logotipos'));
    expect(f.nativeElement.querySelector('img')).toBeNull();
  });

  it('mostra o logo principal da unidade organizadora', async () => {
    const f = montar(7);
    const req = http.expectOne((r) => r.url.endsWith('/publico/logotipos'));
    expect(req.request.params.get('unidadeId')).toBe('7');
    req.flush({
      unidadeId: 7,
      unidadeNome: 'Subseção X',
      principal: efetivo('UNIDADE', '/api/v1/publico/arquivos/1'),
    });
    await f.whenStable();
    const img = f.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toContain('/publico/arquivos/1');
    expect(img.alt).toBe('Logotipo da Subseção X');
  });

  it('sem unidade usa o logo geral; sem logo do cliente, o Nexordem colorido', async () => {
    const f = montar(null);
    const req = http.expectOne((r) => r.url.endsWith('/publico/logotipos'));
    expect(req.request.params.has('unidadeId')).toBe(false);
    req.flush({ unidadeId: null, unidadeNome: null, principal: efetivo('NEXORDEM', null) });
    await f.whenStable();
    const img = f.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toContain('nexordem-horizontal-colorido');
    expect(img.alt).toBe('Nexordem');
  });
});

describe('compartilhamento', () => {
  it('resume a descricao sem cortar palavras', () => {
    expect(resumoParaCompartilhar('  Curso\n\nde   processo  ')).toBe('Curso de processo');
    const longo = 'palavra '.repeat(60);
    const r = resumoParaCompartilhar(longo, 30);
    expect(r.length).toBeLessThanOrEqual(30);
    expect(r.endsWith('palavra…')).toBe(true);
  });
});
