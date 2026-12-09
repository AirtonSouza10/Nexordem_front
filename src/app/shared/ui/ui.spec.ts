import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DataTable } from './data-table';
import { FiltroChips } from './filtro-chips';
import { GraficoBarras } from './grafico-barras';
import { GraficoColunas } from './grafico-colunas';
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

describe('FiltroChips', () => {
  @Component({
    imports: [FiltroChips, ReactiveFormsModule],
    template: `<app-filtro-chips
      [formControl]="ctrl"
      rotulo="Situação"
      [opcoes]="[
        { valor: true, rotulo: 'Ativas' },
        { valor: false, rotulo: 'Inativas' },
      ]"
    />`,
  })
  class Hospedeiro {
    readonly ctrl = new FormControl<boolean | null>(true);
  }

  it('funciona como um select: marca o valor atual e o chip Todos vale null', () => {
    const f = TestBed.createComponent(Hospedeiro);
    f.detectChanges();
    const botoes = [...(f.nativeElement as HTMLElement).querySelectorAll('button')];
    expect(botoes.map((b) => b.textContent?.trim())).toEqual(['Todos', 'Ativas', 'Inativas']);
    expect(botoes[1].getAttribute('aria-pressed')).toBe('true');
    botoes[2].click();
    expect(f.componentInstance.ctrl.value).toBe(false);
    botoes[0].click();
    expect(f.componentInstance.ctrl.value).toBeNull();
  });
});

describe('Graficos', () => {
  it('barras: largura proporcional ao maior valor e numero em texto', () => {
    const f = TestBed.createComponent(GraficoBarras);
    f.componentRef.setInput('itens', [
      { rotulo: 'A', valor: 10, valor2: 5 },
      { rotulo: 'B', valor: 5, valor2: 0 },
    ]);
    f.componentRef.setInput('serie2', 'Confirmados');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const barras = [...el.querySelectorAll<HTMLElement>('.barra.s1')].map((b) => b.style.width);
    expect(barras).toEqual(['100%', '50%']);
    expect(el.querySelector('li')?.getAttribute('aria-label')).toBe('A: Total 10, Confirmados 5');
    expect(el.querySelector('.legenda')).not.toBeNull();
  });

  it('colunas: tabela oculta com os valores para leitores de tela', () => {
    const f = TestBed.createComponent(GraficoColunas);
    f.componentRef.setInput('itens', [
      { rotulo: '01/12', valor: 2, dica: '01/12/2026: 2 inscrições' },
      { rotulo: '02/12', valor: 4, dica: '02/12/2026: 4 inscrições' },
    ]);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect([...el.querySelectorAll('td')].map((t) => t.textContent?.trim())).toEqual([
      '01/12/2026: 2 inscrições',
      '02/12/2026: 4 inscrições',
    ]);
    expect(el.querySelectorAll<HTMLElement>('.barra')[0].style.height).toBe('50%');
  });
});
