import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ContatoForm } from './contato-form';
import { Landing } from './landing';

describe('Landing', () => {
  // outra suite pode deixar uma sessao no localStorage do mesmo worker: comeca sempre sem sessao
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  function montar() {
    TestBed.configureTestingModule({
      imports: [Landing],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const f = TestBed.createComponent(Landing);
    const http = TestBed.inject(HttpTestingController);
    f.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/publico/sistemas'))
      .flush([
        {
          codigo: 'GESTAO_COMISSOES_EVENTOS',
          nome: 'Gestão de Comissões e Eventos',
          descricaoCurta: 'Comissões e eventos.',
          descricaoLonga: null,
          icone: 'event_available',
          cor: '#1F3A8A',
        },
      ]);
    http.match((r) => r.url.endsWith('/publico/configuracao')).forEach((r) => r.flush({}));
    f.detectChanges();
    return { el: f.nativeElement as HTMLElement, http, f };
  }

  it('mostra os sistemas da vitrine e o botao Entrar para o visitante', () => {
    const { el } = montar();
    const cartao = el.querySelector('a.cartao-sistema') as HTMLAnchorElement;
    expect(cartao.textContent).toContain('Gestão de Comissões e Eventos');
    expect(cartao.getAttribute('href')).toBe('/sistemas-nexordem/GESTAO_COMISSOES_EVENTOS');
    expect(el.textContent).toContain('Entrar');
    expect(el.textContent).not.toContain('Ir para meus sistemas');
  });

  it('quem ja esta logado ve "Ir para meus sistemas"', () => {
    localStorage.setItem('nexordem.access', 'a');
    localStorage.setItem(
      'nexordem.usuario',
      JSON.stringify({ id: 1, nome: 'A', email: 'a@x', perfil: 'GESTOR', unidades: [] }),
    );
    const { el } = montar();
    expect(el.textContent).toContain('Ir para meus sistemas');
  });

  it('o Fale conosco envia o pedido com a armadilha vazia', () => {
    const { f, http } = montar();
    const form = f.debugElement.query((d) => d.componentInstance instanceof ContatoForm)
      .componentInstance as unknown as Record<string, any>;
    form['form'].patchValue({ nome: 'Ana', email: 'ana@x.com', mensagem: 'Quero ver.' });
    form['enviar']();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/publico/contato'));
    expect(req.request.body).toMatchObject({ nome: 'Ana', site: '', captcha: null });
    req.flush(null, { status: 202, statusText: 'Accepted' });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Mensagem recebida.');
  });
});
