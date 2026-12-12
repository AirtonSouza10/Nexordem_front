import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmailAutomatico } from '../../core/models/emails.models';
import { Evento } from '../../core/models/eventos.models';
import { EmailsAutomaticos } from './emails-automaticos';

const item = (over: Partial<EmailAutomatico>): EmailAutomatico => ({
  finalidade: 'CONFIRMACAO_INSCRICAO',
  rotulo: 'Inscrição confirmada',
  descricao: 'Com o QR code.',
  automatico: true,
  ativo: true,
  origem: 'SISTEMA',
  origemRotulo: 'Padrão do sistema',
  templateId: 1,
  templateNome: 'Confirmação',
  assunto: 'Inscrição confirmada: {{evento.titulo}}',
  personalizado: false,
  atualizadoEm: null,
  ...over,
});

describe('EmailsAutomaticos', () => {
  let http: HttpTestingController;
  const url = '/eventos/9/emails-automaticos/finalidades';

  function montar(podeEditar = true) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(EmailsAutomaticos);
    f.componentRef.setInput('evento', { id: 9 } as Evento);
    f.componentRef.setInput('podeEditar', podeEditar);
    f.detectChanges();
    http
      .expectOne((r) => r.url.endsWith(url))
      .flush({
        lembreteDiasAntes: 3,
        itens: [
          item({}),
          item({
            finalidade: 'LEMBRETE',
            rotulo: 'Lembrete',
            origem: 'EVENTO',
            origemRotulo: 'Personalizado para este evento',
            personalizado: true,
          }),
          item({
            finalidade: 'CANCELAMENTO_EVENTO',
            rotulo: 'Evento cancelado',
            origem: null,
            origemRotulo: 'Sem template',
          }),
          item({
            finalidade: 'COMUNICADO_PARTICIPANTES',
            rotulo: 'Comunicado',
            automatico: false,
            ativo: false,
            origem: null,
          }),
        ],
      });
    f.detectChanges();
    return f;
  }

  afterEach(() => http.verify());

  it('separa os automaticos das bases do envio manual e mostra a origem do template', () => {
    const f = montar();
    const listas = f.nativeElement.querySelectorAll('ul.itens');
    expect(listas[0].querySelectorAll('li').length).toBe(3);
    expect(listas[1].querySelectorAll('li').length).toBe(1);
    const texto = f.nativeElement.textContent as string;
    expect(texto).toContain('Padrão do sistema');
    expect(texto).toContain('Personalizado para este evento');
    expect(texto).toContain('Sem template: não é enviado');
    // personalizado: editar; os outros: personalizar
    expect(listas[0].querySelectorAll('li')[1].textContent).toContain('Editar');
    expect(listas[0].querySelectorAll('li')[0].textContent).toContain(
      'Personalizar para este evento',
    );
  });

  it('desligar um e-mail grava so aquela finalidade', () => {
    const f = montar();
    const toggle = f.nativeElement.querySelector('li mat-slide-toggle button') as HTMLButtonElement;
    toggle.click();
    const req = http.expectOne((r) => r.url.endsWith(url + '/CONFIRMACAO_INSCRICAO/ativo'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ ativo: false });
    req.flush(item({ ativo: false }));
  });

  it('sem permissao nao mostra as acoes de edicao', () => {
    const f = montar(false);
    expect(f.nativeElement.textContent).not.toContain('Personalizar para este evento');
  });
});
