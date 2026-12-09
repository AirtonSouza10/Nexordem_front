import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  it('envia o access token no cabeçalho Authorization', () => {
    localStorage.setItem('nexordem.access', 'abc');
    http.get('/api/v1/unidades').subscribe();
    const req = ctrl.expectOne('/api/v1/unidades');
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
    req.flush({});
  });

  it('não envia token no login', () => {
    localStorage.setItem('nexordem.access', 'abc');
    http.post('/api/v1/auth/login', {}).subscribe();
    const req = ctrl.expectOne('/api/v1/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('renova o token após 401 e repete a requisição', () => {
    localStorage.setItem('nexordem.access', 'velho');
    localStorage.setItem('nexordem.refresh', 'r1');
    let resposta: unknown;
    http.get('/api/v1/unidades').subscribe((r) => (resposta = r));

    ctrl.expectOne('/api/v1/unidades').flush({}, { status: 401, statusText: 'Unauthorized' });
    ctrl
      .expectOne((r) => r.url.endsWith('/auth/refresh'))
      .flush({
        accessToken: 'novo',
        refreshToken: 'r2',
        tipo: 'Bearer',
        expiraEm: '',
        usuario: null,
      });
    const repetida = ctrl.expectOne('/api/v1/unidades');
    expect(repetida.request.headers.get('Authorization')).toBe('Bearer novo');
    repetida.flush({ ok: true });
    expect(resposta).toEqual({ ok: true });
  });
});
