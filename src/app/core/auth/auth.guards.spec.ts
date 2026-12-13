import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, isObservable, Observable } from 'rxjs';
import { SistemaLiberado, UsuarioLogado } from '../models/auth.models';
import { entradaHubGuard, sistemaGuard } from './auth.guards';

const GESTAO: SistemaLiberado = {
  codigo: 'GESTAO_COMISSOES_EVENTOS',
  nome: 'Gestão de Comissões e Eventos',
  descricaoCurta: '',
  icone: 'event_available',
  cor: '#1F3A8A',
  rotaEntrada: '/inicio',
  perfil: 'GESTOR',
};
const OUTRO: SistemaLiberado = { ...GESTAO, codigo: 'OUTRO', rotaEntrada: '/outro' };

function usuario(parcial: Partial<UsuarioLogado>): UsuarioLogado {
  return {
    id: 1,
    nome: 'Ana Souza',
    email: 'ana@x.com',
    perfil: 'GESTOR',
    unidades: [],
    papel: 'MEMBRO',
    empresa: null,
    sistemas: [GESTAO],
    ...parcial,
  };
}

describe('guards do hub', () => {
  function configurar(u: UsuarioLogado | Record<string, unknown>) {
    localStorage.setItem('nexordem.access', 'a');
    localStorage.setItem('nexordem.refresh', 'r');
    localStorage.setItem('nexordem.usuario', JSON.stringify(u));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  }

  function rota(query: Record<string, string> = {}): ActivatedRouteSnapshot {
    return { queryParamMap: convertToParamMap(query) } as ActivatedRouteSnapshot;
  }

  async function resolver(
    r: boolean | UrlTree | Observable<boolean | UrlTree> | Promise<unknown>,
  ): Promise<string | boolean> {
    const v = isObservable(r) ? await firstValueFrom(r) : await r;
    return v instanceof UrlTree ? TestBed.inject(Router).serializeUrl(v) : (v as boolean);
  }

  function executar(guarda: typeof entradaHubGuard, query: Record<string, string> = {}) {
    return TestBed.runInInjectionContext(() => guarda(rota(query), {} as RouterStateSnapshot)) as
      boolean | UrlTree | Observable<boolean | UrlTree>;
  }

  afterEach(() => localStorage.clear());

  it('quem tem um unico sistema entra direto nele', async () => {
    configurar(usuario({}));
    expect(await resolver(executar(entradaHubGuard))).toBe('/inicio');
  });

  it('com ?hub=1 ou com varios sistemas fica em Meus sistemas', async () => {
    configurar(usuario({ sistemas: [GESTAO, OUTRO] }));
    expect(await resolver(executar(entradaHubGuard))).toBe(true);
    TestBed.resetTestingModule();
    configurar(usuario({}));
    expect(await resolver(executar(entradaHubGuard, { hub: '1' }))).toBe(true);
  });

  it('o master vai para o painel master', async () => {
    configurar(usuario({ perfil: 'ADMIN_MASTER', papel: 'ADMIN_MASTER', sistemas: [] }));
    expect(await resolver(executar(entradaHubGuard))).toBe('/master');
    expect(await resolver(executar(sistemaGuard('GESTAO_COMISSOES_EVENTOS')))).toBe('/master');
  });

  it('sem o sistema liberado volta para Meus sistemas', async () => {
    configurar(usuario({ sistemas: [OUTRO] }));
    expect(await resolver(executar(sistemaGuard('GESTAO_COMISSOES_EVENTOS')))).toBe(
      '/sistemas?hub=1',
    );
    expect(await resolver(executar(sistemaGuard('OUTRO')))).toBe(true);
  });

  it('sessao salva antes do hub e completada pelo /auth/me', async () => {
    configurar({ id: 1, nome: 'Ana', email: 'ana@x.com', perfil: 'GESTOR', unidades: [] });
    const resultado = resolver(executar(sistemaGuard('GESTAO_COMISSOES_EVENTOS')));
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/auth/me'))
      .flush(usuario({}));
    expect(await resultado).toBe(true);
    expect(JSON.parse(localStorage.getItem('nexordem.usuario')!).sistemas).toHaveLength(1);
  });
});
