import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { SistemaDisponivel, Usuario } from '../../core/models/cadastros.models';
import { GestorFormDialog } from './gestor-form-dialog';

const GESTAO: SistemaDisponivel = {
  codigo: 'GESTAO_COMISSOES_EVENTOS',
  nome: 'Gestão de Comissões e Eventos',
  icone: 'event_available',
  cor: '#1F3A8A',
  perfis: ['GESTOR', 'PRESIDENTE_COMISSAO', 'EQUIPE_EVENTO', 'MARKETING'],
};

describe('GestorFormDialog (acesso aos sistemas)', () => {
  function montar(usuario: Usuario | null) {
    const fechar = vi.fn();
    TestBed.configureTestingModule({
      imports: [GestorFormDialog],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: usuario },
        { provide: MatDialogRef, useValue: { close: fechar } },
      ],
    });
    const f = TestBed.createComponent(GestorFormDialog);
    const http = TestBed.inject(HttpTestingController);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/usuarios/sistemas-disponiveis')).flush([GESTAO]);
    http
      .match((r) => r.url.includes('/unidades'))
      .forEach((r) => r.flush({ content: [], page: { totalElements: 0 } }));
    f.detectChanges();
    return { f, http, fechar, c: f.componentInstance as unknown as Record<string, any> };
  }

  it('envia o acesso por sistema com o perfil escolhido', () => {
    const { f, http, c } = montar(null);
    c['form'].patchValue({ nome: 'Ana', email: 'ANA@x.com', senha: 'SenhaBoa#1' });
    c['acesso'](GESTAO.codigo).patchValue({ ligado: true, perfil: 'EQUIPE_EVENTO' });
    f.detectChanges();
    c['salvar']();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/usuarios'));
    expect(req.request.body).toEqual({
      nome: 'Ana',
      email: 'ana@x.com',
      senha: 'SenhaBoa#1',
      administrador: false,
      acessos: [{ sistema: GESTAO.codigo, perfil: 'EQUIPE_EVENTO' }],
      unidadeIds: [],
    });
  });

  it('exige ao menos um sistema para quem nao e administrador', () => {
    const { f, http, c } = montar(null);
    c['form'].patchValue({ nome: 'Ana', email: 'ana@x.com', senha: 'SenhaBoa#1' });
    c['acesso'](GESTAO.codigo).patchValue({ ligado: false });
    c['salvar']();
    f.detectChanges();
    http.expectNone((r) => r.method === 'POST');
    expect((f.nativeElement as HTMLElement).textContent).toContain(
      'Dê acesso a pelo menos um sistema.',
    );
  });

  it('usuario de antes do hub abre com o perfil dele no sistema atual', () => {
    const { c } = montar({
      id: 9,
      nome: 'Beto',
      email: 'beto@x.com',
      perfil: 'MARKETING',
      ativo: true,
      unidades: [],
      criadoEm: '',
      atualizadoEm: '',
    });
    expect(c['acesso'](GESTAO.codigo).getRawValue()).toEqual({
      ligado: false,
      perfil: 'MARKETING',
    });
  });
});
