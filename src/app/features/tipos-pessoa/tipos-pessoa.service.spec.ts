import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TipoPessoaInfo } from '../../core/models/comissoes.models';
import { TiposPessoaService } from './tipos-pessoa.service';

function tipo(
  codigo: string,
  cargoPadrao: TipoPessoaInfo['cargoPadrao'],
  extra: Partial<TipoPessoaInfo> = {},
): TipoPessoaInfo {
  return {
    id: codigo.length,
    codigo,
    nome: codigo,
    cargoPadrao,
    permiteDiretoria: false,
    publico: true,
    sistema: false,
    ativo: true,
    exigeOab: cargoPadrao === 'MEMBRO',
    cargosPermitidos: [cargoPadrao],
    pessoas: 0,
    ...extra,
  };
}

describe('TiposPessoaService', () => {
  let service: TiposPessoaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TiposPessoaService);
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/tipos-pessoa'))
      .flush([
        tipo('CONSULTOR', 'MEMBRO'),
        tipo('ADVOGADO', 'MEMBRO', {
          permiteDiretoria: true,
          cargosPermitidos: ['PRESIDENTE', 'MEMBRO'],
        }),
        tipo('ESTUDANTE', 'ESTUDANTE'),
        tipo('ANTIGO', 'OUVINTE', { ativo: false }),
      ]);
  });

  it('informa nome, cargos e regras do tipo', () => {
    expect(service.nome('ESTUDANTE')).toBe('ESTUDANTE');
    expect(service.nome('DESCONHECIDO')).toBe('DESCONHECIDO');
    expect(service.cargos('ADVOGADO')).toContain('PRESIDENTE');
    expect(service.exigeOab('CONSULTOR')).toBe(true);
    expect(service.estudante('ESTUDANTE')).toBe(true);
    expect(service.ativos().map((t) => t.codigo)).not.toContain('ANTIGO');
  });

  it('sugere o tipo pelo cargo, preferindo quem pode ser diretoria', () => {
    expect(service.porCargo('PRESIDENTE')).toBe('ADVOGADO');
    expect(service.porCargo('ESTUDANTE')).toBe('ESTUDANTE');
    expect(service.porCargo('OUVINTE')).toBeUndefined();
  });
});
