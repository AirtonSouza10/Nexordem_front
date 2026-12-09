import { Component, input } from '@angular/core';

/**
 * Secao de formulario em card: titulo, descricao e campos em grade responsiva.
 * <app-form-section titulo="Dados gerais" descricao="Como o evento aparece ao publico.">
 *   <mat-form-field appearance="outline">...</mat-form-field>
 *   <mat-form-field appearance="outline" class="largo">...</mat-form-field>  <!-- ocupa a linha toda -->
 * </app-form-section>
 */
@Component({
  selector: 'app-form-section',
  template: `
    @if (titulo()) {
      <header>
        <h2>{{ titulo() }}</h2>
        @if (descricao()) {
          <p>{{ descricao() }}</p>
        }
      </header>
    }
    <div class="campos" [style.--colunas]="colunas()"><ng-content /></div>
  `,
  styles: `
    :host {
      display: block;
      padding: var(--nx-space-6);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-surface);
      box-shadow: var(--nx-shadow-xs);
    }
    :host + :host {
      margin-top: var(--nx-space-5);
    }
    header {
      margin-bottom: var(--nx-space-5);
    }
    h2 {
      margin: 0;
      font-size: var(--nx-text-lg);
      font-weight: var(--nx-weight-semibold);
      color: var(--nx-text);
    }
    p {
      margin: var(--nx-space-1) 0 0;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .campos {
      display: grid;
      grid-template-columns: repeat(var(--colunas, 2), minmax(0, 1fr));
      gap: var(--nx-space-1) var(--nx-space-4);
    }
    .campos ::ng-deep > .largo {
      grid-column: 1 / -1;
    }
    @media (max-width: 767.98px) {
      :host {
        padding: var(--nx-space-4);
      }
      .campos {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class FormSection {
  readonly titulo = input<string | null>(null);
  readonly descricao = input<string | null>(null);
  readonly colunas = input(2);
}
