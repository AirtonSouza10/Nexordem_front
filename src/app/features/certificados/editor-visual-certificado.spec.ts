import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { camposPadrao } from './campos-certificado';
import { EditorVisualCertificado } from './editor-visual-certificado';

describe('EditorVisualCertificado', () => {
  it('posiciona os campos em % e edita o selecionado', async () => {
    const fixture = TestBed.createComponent(EditorVisualCertificado);
    fixture.componentRef.setInput('orientacao', 'PAISAGEM');
    fixture.componentRef.setInput('campos', camposPadrao('PAISAGEM'));
    fixture.componentRef.setInput('variaveis', [
      { nome: 'participante.nome', descricao: 'Nome', exemplo: 'Maria Souza' },
    ]);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const campos = el.querySelectorAll<HTMLElement>('.campo');
    expect(campos.length).toBe(7);
    expect(campos[1].style.left).toBe('10%');
    expect(campos[1].textContent).toContain('Maria Souza');

    campos[1].click();
    campos[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.campos()[1].x).toBe(12);
    expect(el.querySelector('.propriedades h3')?.textContent).toContain('Texto');
  });
});
