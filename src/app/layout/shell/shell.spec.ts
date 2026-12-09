import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { UsuarioLogado } from '../../core/models/auth.models';
import { LogotipoEfetivo, LogotiposEfetivos } from '../../core/models/logotipos.models';
import { itemDaUrl, menuDoPerfil } from './menu';
import { CHAVE_SIDEBAR, PreferenciasLayoutService } from './preferencias-layout.service';
import { Shell } from './shell';
import { montarMigalhas } from './topbar/topbar';

@Component({ template: '' })
class Vazio {}

const usuario = (extra: Partial<UsuarioLogado> = {}): UsuarioLogado => ({
  id: 1,
  nome: 'Maria Souza',
  email: 'maria@exemplo.com',
  perfil: 'EQUIPE_EVENTO',
  unidades: [{ id: 2, nome: 'Subseção de Ceilândia', tipo: 'SUBSECAO' }],
  ...extra,
});

const nexordem = (variante: LogotipoEfetivo['variante']): LogotipoEfetivo => ({
  variante,
  origem: 'NEXORDEM',
  logotipoId: null,
  unidadeId: null,
  nome: 'Nexordem',
  url: null,
  pngUrl: null,
  larguraPx: null,
  alturaPx: null,
});

const semLogoDoCliente = (): LogotiposEfetivos => ({
  unidadeId: 2,
  unidadeNome: 'Subseção de Ceilândia',
  principal: nexordem('PRINCIPAL'),
  fundoEscuro: nexordem('FUNDO_ESCURO'),
  simbolo: nexordem('SIMBOLO'),
  monocromatico: nexordem('MONOCROMATICO'),
  parceiros: [],
});

describe('Shell (menu lateral)', () => {
  let telaPequena: BehaviorSubject<BreakpointState>;
  let http: HttpTestingController;

  function montar(u: UsuarioLogado = usuario()) {
    localStorage.setItem('nexordem.access', 'token');
    localStorage.setItem('nexordem.usuario', JSON.stringify(u));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'eventos', component: Vazio },
          { path: 'inicio', component: Vazio },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BreakpointObserver, useValue: { observe: () => telaPequena } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(Shell);
    f.detectChanges();
    return f;
  }

  const sidebar = (el: HTMLElement) => el.querySelector('app-sidebar') as HTMLElement;
  const hamburguer = (el: HTMLElement) =>
    el.querySelector('button.hamburguer') as HTMLButtonElement;

  beforeEach(() => {
    localStorage.clear();
    telaPequena = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });
  });

  const logosPendentes = () => http.match((r) => r.url.endsWith('/logotipos/efetivos'));

  afterEach(() => {
    logosPendentes().forEach((r) => r.flush(semLogoDoCliente()));
    http.verify();
  });

  describe('logotipo no topo do menu', () => {
    const marca = (el: HTMLElement) =>
      el.querySelector('app-sidebar .marca img') as HTMLImageElement;
    const assinatura = (el: HTMLElement) =>
      (el.querySelector('app-sidebar .assinatura') as HTMLElement).textContent ?? '';

    it('busca os logotipos da unidade do usuario e, sem logo do cliente, mostra o Nexordem', async () => {
      const f = montar();
      const req = http.expectOne((r) => r.url.endsWith('/logotipos/efetivos'));
      expect(req.request.params.get('unidadeId')).toBe('2');
      req.flush(semLogoDoCliente());
      await f.whenStable();
      expect(marca(f.nativeElement).getAttribute('src')).toContain('nexordem-horizontal-branco');
      expect(assinatura(f.nativeElement)).not.toContain('via');
    });

    it('com logo do cliente: usa a versao para fundo escuro e assina "via Nexordem"', async () => {
      const f = montar();
      const efetivos = semLogoDoCliente();
      efetivos.fundoEscuro = {
        ...efetivos.fundoEscuro,
        origem: 'CLIENTE',
        nome: 'OAB branco',
        url: '/api/v1/publico/arquivos/abc',
      };
      http.expectOne((r) => r.url.endsWith('/logotipos/efetivos')).flush(efetivos);
      await f.whenStable();
      const el = f.nativeElement as HTMLElement;
      expect(marca(el).getAttribute('src')).toContain('/publico/arquivos/abc');
      expect(marca(el).alt).toBe('Logotipo da Subseção de Ceilândia');
      expect(el.querySelector('app-sidebar .marca .chip')).toBeNull();
      expect(assinatura(el)).toContain('via');
    });

    it('so a versao principal do cliente: exibe num chip claro', async () => {
      const f = montar();
      const efetivos = semLogoDoCliente();
      efetivos.principal = { ...efetivos.principal, origem: 'UNIDADE', url: '/x/logo.png' };
      http.expectOne((r) => r.url.endsWith('/logotipos/efetivos')).flush(efetivos);
      await f.whenStable();
      expect(f.nativeElement.querySelector('app-sidebar .marca .logo.chip')).not.toBeNull();
    });

    it('se a consulta falhar, fica o Nexordem (sem aviso de erro)', async () => {
      const f = montar();
      http
        .expectOne((r) => r.url.endsWith('/logotipos/efetivos'))
        .flush('erro', { status: 500, statusText: 'Erro' });
      await f.whenStable();
      expect(marca(f.nativeElement).getAttribute('src')).toContain('nexordem-horizontal-branco');
    });
  });

  it('alterna entre expandida e recolhida e atualiza aria-expanded', () => {
    const f = montar();
    const el = f.nativeElement as HTMLElement;
    expect(sidebar(el).classList).not.toContain('recolhida');
    expect(hamburguer(el).getAttribute('aria-expanded')).toBe('true');

    hamburguer(el).click();
    f.detectChanges();

    expect(sidebar(el).classList).toContain('recolhida');
    expect(hamburguer(el).getAttribute('aria-expanded')).toBe('false');
    http.expectOne((r) => r.url.endsWith('/usuarios/me/preferencias')).flush({});
  });

  it('persiste a escolha no localStorage e no backend', () => {
    const f = montar();
    hamburguer(f.nativeElement).click();

    expect(localStorage.getItem(CHAVE_SIDEBAR)).toBe('true');
    const req = http.expectOne((r) => r.url.endsWith('/usuarios/me/preferencias'));
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ sidebarRecolhida: true });
    req.flush({ sidebarRecolhida: true, tema: 'CLARO' });
    // a sessao local tambem guarda, para valer ao reabrir
    expect(
      JSON.parse(localStorage.getItem('nexordem.usuario')!).preferencias.sidebarRecolhida,
    ).toBe(true);
  });

  it('ao entrar aplica a preferencia salva no backend', () => {
    localStorage.setItem(CHAVE_SIDEBAR, 'false');
    const f = montar(usuario({ preferencias: { sidebarRecolhida: true, tema: 'CLARO' } }));
    f.detectChanges();
    expect(sidebar(f.nativeElement).classList).toContain('recolhida');
    expect(TestBed.inject(PreferenciasLayoutService).sidebarRecolhida()).toBe(true);
  });

  it('Ctrl+B alterna o menu', () => {
    const f = montar();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }));
    f.detectChanges();
    expect(sidebar(f.nativeElement).classList).toContain('recolhida');
    http.expectOne((r) => r.url.endsWith('/usuarios/me/preferencias')).flush({});
  });

  describe('em telas pequenas', () => {
    beforeEach(() => telaPequena.next({ matches: true, breakpoints: {} }));

    it('vira drawer fechado por padrao, abre no hamburguer e nao recolhe', () => {
      const f = montar(usuario({ preferencias: { sidebarRecolhida: true, tema: 'CLARO' } }));
      const el = f.nativeElement as HTMLElement;
      const shell = el.querySelector('.shell')!;
      expect(shell.classList).toContain('drawer');
      expect(shell.classList).not.toContain('aberto');
      expect(sidebar(el).getAttribute('aria-hidden')).toBe('true');

      hamburguer(el).click();
      f.detectChanges();

      expect(shell.classList).toContain('aberto');
      expect(sidebar(el).classList).not.toContain('recolhida');
      expect(hamburguer(el).getAttribute('aria-expanded')).toBe('true');
      http.expectNone((r) => r.url.endsWith('/usuarios/me/preferencias'));
    });

    it('fecha ao clicar fora e ao navegar', async () => {
      const f = montar();
      const el = f.nativeElement as HTMLElement;
      hamburguer(el).click();
      f.detectChanges();
      (el.querySelector('.fundo') as HTMLElement).click();
      f.detectChanges();
      expect(el.querySelector('.shell')!.classList).not.toContain('aberto');

      hamburguer(el).click();
      f.detectChanges();
      await TestBed.inject(Router).navigateByUrl('/eventos');
      f.detectChanges();
      expect(el.querySelector('.shell')!.classList).not.toContain('aberto');
    });
  });
});

describe('menu', () => {
  it('mostra so os itens permitidos ao perfil e esconde secoes vazias', () => {
    const equipe = menuDoPerfil('EQUIPE_EVENTO');
    expect(equipe.map((s) => s.titulo)).toEqual(['Visão geral', 'Eventos']);
    expect(equipe.flatMap((s) => s.itens.map((i) => i.rota))).toEqual(['/inicio', '/eventos']);
    const admin = menuDoPerfil('SUPER_ADMIN').flatMap((s) => s.itens.map((i) => i.rota));
    expect(admin).toContain('/gestores');
    expect(menuDoPerfil('GESTOR').flatMap((s) => s.itens.map((i) => i.rota))).not.toContain(
      '/gestores',
    );
  });

  it('marketing so ve o Mailing', () => {
    const mk = menuDoPerfil('MARKETING');
    expect(mk.map((s) => s.titulo)).toEqual(['Mailing']);
    expect(menuDoPerfil('GESTOR').map((s) => s.titulo)).toContain('Mailing');
    expect(menuDoPerfil('EQUIPE_EVENTO').map((s) => s.titulo)).not.toContain('Mailing');
  });

  it('acha o item pela URL, inclusive subtelas', () => {
    expect(itemDaUrl('/eventos/5/inscricoes?x=1')?.item.rota).toBe('/eventos');
    expect(itemDaUrl('/nada')).toBeNull();
  });

  it('monta o breadcrumb secao > item > tela', () => {
    expect(montarMigalhas('/pessoas/3', 'Ficha da pessoa')).toEqual([
      { rotulo: 'Institucional' },
      { rotulo: 'Pessoas', rota: '/pessoas' },
      { rotulo: 'Ficha da pessoa' },
    ]);
    expect(montarMigalhas('/eventos', 'Eventos')).toEqual([{ rotulo: 'Eventos' }]);
  });
});
