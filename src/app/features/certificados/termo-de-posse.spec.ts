import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { ComissoesPosse } from '../../core/models/inscricoes-evento.models';
import { InscricaoDetalheDialog } from '../inscricoes-evento/inscricao-detalhe-dialog';
import { alvosDaSelecao } from './aba-certificados';
import { CATEGORIAS_CERTIFICADO } from './editor-certificado/editor-certificado.service';

describe('termo de posse no front', () => {
  it('tem a categoria "Termo de posse" nos filtros de modelo', () => {
    expect(CATEGORIAS_CERTIFICADO).toContainEqual({ valor: 'POSSE', rotulo: 'Termo de posse' });
  });

  it('separa a selecao em inscricoes, equipe e termos (um por comissao)', () => {
    expect(alvosDaSelecao(['i1', 'e4', 'i7c30', 'i7c31'])).toEqual({
      inscricaoIds: [1],
      equipeIds: [4],
      termos: [
        { inscricaoId: 7, comissaoId: 30 },
        { inscricaoId: 7, comissaoId: 31 },
      ],
    });
  });
});

describe('ficha da inscricao: comissoes da posse', () => {
  const inscricao = {
    id: 5,
    eventoId: 2,
    nome: 'Ana Carolina',
    status: 'CONFIRMADA',
    codigo: 'ABC',
    origem: 'MANUAL',
    dataInscricao: '2026-12-01T10:00:00',
    cpf: '12345678909',
    email: null,
    telefone: null,
    categoriaNome: 'Advogado',
    valorBase: 0,
    valorFinal: 0,
    isento: true,
    descontos: [],
    pagamentos: [],
    respostas: [],
    exigeComprovante: false,
  };
  const comissoes = (selecionadas: number[]): ComissoesPosse => {
    const opcoes = [
      { comissaoId: 30, nome: 'Comissão da Criança', cargo: 'membro(a)', vinculoAprovado: true },
      { comissaoId: 31, nome: 'Comissão da Mulher', cargo: null, vinculoAprovado: false },
    ];
    return { selecionadas: opcoes.filter((o) => selecionadas.includes(o.comissaoId)), opcoes };
  };

  function montar(termoPosse: boolean, selecionadas: number[]) {
    TestBed.configureTestingModule({
      imports: [InscricaoDetalheDialog],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: MAT_DIALOG_DATA,
          useValue: { eventoId: 2, inscricaoId: 5, somenteLeitura: false, termoPosse },
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });
    const f = TestBed.createComponent(InscricaoDetalheDialog);
    const http = TestBed.inject(HttpTestingController);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/eventos/2/inscricoes/5')).flush(inscricao);
    http
      .expectOne((r) => r.url.endsWith('/eventos/2/inscricoes/5/comissoes-posse'))
      .flush(comissoes(selecionadas));
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, http, el, c: f.componentInstance as unknown as Record<string, any> };
  }

  it('evento de posse sem comissao: avisa que o termo nao sai e oferece as comissoes', () => {
    const { el, c } = montar(true, []);
    expect(el.textContent).toContain('Comissões da posse');
    expect(el.textContent).toContain('o termo desta pessoa não é emitido');
    // as com vinculo aprovado primeiro
    expect(c['disponiveis']().map((o: { comissaoId: number }) => o.comissaoId)).toEqual([30, 31]);
  });

  it('evento comum sem comissao: nao mostra a secao', () => {
    const { el } = montar(false, []);
    expect(el.textContent).not.toContain('Comissões da posse');
  });

  it('acrescenta e tira comissoes (um termo por comissao)', () => {
    const { f, http, el, c } = montar(false, [30]);
    expect(el.textContent).toContain('Comissão da Criança');

    c['adicionarComissao'](31);
    const add = http.expectOne(
      (r) => r.method === 'POST' && r.url.endsWith('/inscricoes/5/comissoes-posse'),
    );
    expect(add.request.body).toEqual({ comissaoId: 31 });
    add.flush(comissoes([30, 31]));
    f.detectChanges();
    expect(c['disponiveis']()).toEqual([]);

    c['removerComissao'](30);
    http
      .expectOne((r) => r.method === 'DELETE' && r.url.endsWith('/inscricoes/5/comissoes-posse/30'))
      .flush(comissoes([31]));
    f.detectChanges();
    expect(el.textContent).not.toContain('Comissão da Criança');
    expect(c['alterado']()).toBe(true);
  });
});
