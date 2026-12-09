import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DataTable } from './data-table';
import { FileUpload, formatarTamanho, validarArquivo } from './file-upload';
import { StatCard } from './stat-card';
import { StatusBadge, rotuloStatus } from './status-badge';

describe('StatusBadge', () => {
  function montar(status: string, rotulo?: string) {
    const f = TestBed.createComponent(StatusBadge);
    f.componentRef.setInput('status', status);
    if (rotulo) f.componentRef.setInput('rotulo', rotulo);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('usa a cor semantica de cada status', () => {
    expect(montar('CONFIRMADA').className).toContain('tom-sucesso');
    expect(montar('PENDENTE_PAGAMENTO').className).toContain('tom-alerta');
    expect(montar('CANCELADA').className).toContain('tom-erro');
    expect(montar('DESCONHECIDO').className).toContain('tom-neutro');
  });

  it('gera rotulos legiveis com acentuacao', () => {
    expect(rotuloStatus('PENDENTE_APROVACAO')).toBe('Aguardando aprovação');
    expect(rotuloStatus('LISTA_ESPERA')).toBe('Lista de espera');
    expect(rotuloStatus('APROVADO')).toBe('Aprovado');
    expect(montar('CONFIRMADA', 'Paga').textContent?.trim()).toBe('Paga');
  });
});

describe('StatCard', () => {
  it('formata o valor e mostra a variacao', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(StatCard);
    f.componentRef.setInput('rotulo', 'Inscrições');
    f.componentRef.setInput('valor', 1284);
    f.componentRef.setInput('variacao', -8.3);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.valor')?.textContent).toContain('1.284');
    expect(el.querySelector('.variacao')?.classList).toContain('negativa');
  });
});

describe('validarArquivo', () => {
  const arquivo = (nome: string, tipo: string, bytes: number) =>
    new File([new Uint8Array(bytes)], nome, { type: tipo });

  it('aceita extensao e tipo permitidos', () => {
    expect(validarArquivo(arquivo('logo.svg', 'image/svg+xml', 10), '.svg,.png', 1000)).toBeNull();
    expect(validarArquivo(arquivo('foto.jpg', 'image/jpeg', 10), 'image/*', 1000)).toBeNull();
  });

  it('recusa formato e tamanho', () => {
    expect(validarArquivo(arquivo('doc.pdf', 'application/pdf', 10), '.svg,.png', 1000)).toContain(
      'Formato não aceito',
    );
    expect(
      validarArquivo(arquivo('logo.png', 'image/png', 3 * 1024 * 1024), '.png', 2 * 1024 * 1024),
    ).toContain('muito grande');
    expect(formatarTamanho(2 * 1024 * 1024)).toBe('2,0 MB');
  });
});

describe('FileUpload', () => {
  it('emite o arquivo valido e mostra erro no invalido', () => {
    const f = TestBed.createComponent(FileUpload);
    f.componentRef.setInput('aceitar', '.png');
    f.componentRef.setInput('maxBytes', 100);
    const emitidos: File[] = [];
    f.componentInstance.selecionado.subscribe((a) => emitidos.push(a));
    f.detectChanges();
    const soltar = (file: File) => {
      const ev = new Event('drop') as DragEvent;
      Object.defineProperty(ev, 'dataTransfer', { value: { files: [file] } });
      f.nativeElement.querySelector('.zona').dispatchEvent(ev);
      f.detectChanges();
    };

    soltar(new File(['x'], 'grande.png', { type: 'image/png' }));
    expect(emitidos.length).toBe(1);

    soltar(new File(['x'], 'texto.txt', { type: 'text/plain' }));
    expect(emitidos.length).toBe(1);
    expect(f.nativeElement.querySelector('.erro')?.textContent).toContain('Formato não aceito');
  });
});

@Component({
  imports: [DataTable],
  template: `
    <app-data-table [total]="total()" [carregando]="carregando()" tituloVazio="Nenhuma pessoa">
      <table class="tabela"></table>
    </app-data-table>
  `,
})
class Host {
  total = signal(0);
  carregando = signal(true);
}

describe('DataTable', () => {
  let f: ComponentFixture<Host>;
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    f.detectChanges();
  });
  const el = () => f.nativeElement as HTMLElement;

  it('mostra skeleton ao carregar, estado vazio sem dados e a tabela com dados', () => {
    expect(el().querySelector('app-skeleton')).toBeTruthy();

    f.componentInstance.carregando.set(false);
    f.detectChanges();
    expect(el().querySelector('app-empty-state')?.textContent).toContain('Nenhuma pessoa');

    f.componentInstance.total.set(3);
    f.detectChanges();
    expect(el().querySelector('table.tabela')).toBeTruthy();
    expect(el().querySelector('mat-paginator')).toBeTruthy();
  });

  it('emite a busca com atraso e sem espacos', async () => {
    const dt = f.debugElement.children[0].componentInstance as DataTable;
    const termos: string[] = [];
    dt.busca.subscribe((t) => termos.push(t));
    const input = el().querySelector('input[type=search]') as HTMLInputElement;
    input.value = '  maria ';
    input.dispatchEvent(new Event('input'));
    expect(termos).toEqual([]);
    await new Promise((r) => setTimeout(r, 350));
    expect(termos).toEqual(['maria']);
  });
});
