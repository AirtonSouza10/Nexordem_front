import { Directive, HostListener, inject, input, OnInit } from '@angular/core';
import { NgControl } from '@angular/forms';
import { formatarCpf, formatarTelefone } from './formatos';

/** Mascara simples para inputs: appMascara="cpf" | "telefone". */
@Directive({ selector: 'input[appMascara]' })
export class MascaraDirective implements OnInit {
  readonly appMascara = input.required<'cpf' | 'telefone'>();
  private readonly ngControl = inject(NgControl, { optional: true });

  ngOnInit(): void {
    const v = this.ngControl?.control?.value;
    if (v) this.aplicar(String(v));
  }

  @HostListener('input', ['$event'])
  aoDigitar(e: Event): void {
    this.aplicar((e.target as HTMLInputElement).value);
  }

  private aplicar(valor: string): void {
    const formatado = this.appMascara() === 'cpf' ? formatarCpf(valor) : formatarTelefone(valor);
    this.ngControl?.control?.setValue(formatado, { emitEvent: true });
  }
}
