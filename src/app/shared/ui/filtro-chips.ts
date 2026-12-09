import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface OpcaoFiltro {
  valor: unknown;
  rotulo: string;
}

/**
 * Filtro de escolha unica em chips. Funciona com formControlName como um mat-select:
 * o primeiro chip ("Todos") vale null, a menos que as opcoes digam outra coisa.
 *
 * <app-filtro-chips formControlName="status" rotulo="Status" [opcoes]="[{ valor: 'OK', rotulo: 'OK' }]" />
 */
@Component({
  selector: 'app-filtro-chips',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FiltroChips), multi: true },
  ],
  template: `
    <span class="rotulo" [id]="id">{{ rotulo() }}</span>
    <div class="chips" role="group" [attr.aria-labelledby]="id">
      @if (rotuloTodos()) {
        <button
          type="button"
          class="chip"
          [attr.aria-pressed]="valor() === null"
          [disabled]="desabilitado()"
          (click)="escolher(null)"
        >
          {{ rotuloTodos() }}
        </button>
      }
      @for (o of opcoes(); track o.rotulo) {
        <button
          type="button"
          class="chip"
          [attr.aria-pressed]="valor() === o.valor"
          [disabled]="desabilitado()"
          (click)="escolher(o.valor)"
        >
          {{ o.rotulo }}
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--nx-space-2);
      flex-wrap: wrap;
    }
    .rotulo {
      font-size: var(--nx-text-xs);
      font-weight: var(--nx-weight-semibold);
      color: var(--nx-text-muted);
      text-transform: uppercase;
      letter-spacing: var(--nx-tracking-wide);
    }
    .chips {
      display: inline-flex;
      flex-wrap: wrap;
      gap: var(--nx-space-1);
    }
    .chip {
      min-height: 32px;
      padding: 0 var(--nx-space-3);
      border: 1px solid var(--nx-border-strong);
      border-radius: var(--nx-radius-full);
      background: var(--nx-surface);
      color: var(--nx-text);
      font: inherit;
      font-size: var(--nx-text-sm);
      cursor: pointer;
      transition:
        background-color var(--nx-duration-fast) var(--nx-ease),
        border-color var(--nx-duration-fast) var(--nx-ease);

      &:hover:not(:disabled) {
        border-color: var(--nx-accent);
      }
      &[aria-pressed='true'] {
        border-color: var(--nx-primary);
        background: var(--nx-primary);
        color: var(--nx-on-primary);
        font-weight: var(--nx-weight-medium);
      }
      &:disabled {
        opacity: 0.5;
        cursor: default;
      }
    }
  `,
})
export class FiltroChips implements ControlValueAccessor {
  private static seq = 0;
  protected readonly id = `filtro-chips-${++FiltroChips.seq}`;

  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<OpcaoFiltro[]>();
  /** Texto do chip que limpa o filtro (valor null). Vazio para nao mostrar. */
  readonly rotuloTodos = input('Todos');

  protected readonly valor = signal<unknown>(null);
  protected readonly desabilitado = signal(false);
  private aoMudar: (v: unknown) => void = () => {};
  private aoTocar: () => void = () => {};

  protected escolher(v: unknown): void {
    this.valor.set(v);
    this.aoMudar(v);
    this.aoTocar();
  }

  writeValue(v: unknown): void {
    this.valor.set(v ?? null);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.aoMudar = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }
  setDisabledState(d: boolean): void {
    this.desabilitado.set(d);
  }
}
