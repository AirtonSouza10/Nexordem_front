import { Component, computed, input, output } from '@angular/core';

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Cor: paleta da unidade primeiro, depois o seletor do navegador e o codigo em hexadecimal. */
@Component({
  selector: 'app-seletor-cor',
  template: `
    <div class="linha">
      <span class="rotulo" [id]="idRotulo">{{ rotulo() }}</span>
      @if (permitirVazio() && valor()) {
        <button
          type="button"
          class="limpar"
          (click)="mudou.emit(null)"
          [attr.aria-label]="'Sem ' + rotulo()"
        >
          sem cor
        </button>
      }
    </div>
    <div class="cores" role="group" [attr.aria-labelledby]="idRotulo">
      @for (c of paleta(); track c) {
        <button
          type="button"
          class="amostra"
          [style.background]="c"
          [class.ativa]="c.toLowerCase() === (valor() ?? '').toLowerCase()"
          [attr.aria-label]="'Cor ' + c"
          [attr.aria-pressed]="c.toLowerCase() === (valor() ?? '').toLowerCase()"
          (click)="mudou.emit(c)"
        ></button>
      }
      <label class="nativo" [title]="'Escolher outra cor'">
        <input
          type="color"
          [value]="corNativa()"
          (input)="mudou.emit($any($event.target).value)"
          [attr.aria-label]="rotulo() + ': escolher outra cor'"
        />
      </label>
      <input
        class="hex"
        [value]="valor() ?? ''"
        maxlength="7"
        placeholder="#000000"
        [attr.aria-label]="rotulo() + ' em hexadecimal'"
        (change)="digitou($any($event.target).value)"
      />
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: 10px;
    }
    .linha {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .rotulo {
      font-size: 0.8rem;
      color: var(--nx-text-muted);
    }
    .limpar {
      border: 0;
      background: none;
      color: var(--nx-primary);
      font-size: 0.75rem;
      cursor: pointer;
    }
    .cores {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      align-items: center;
      margin-top: 4px;
    }
    .amostra {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      border: 1px solid rgb(15 23 42 / 0.18);
      cursor: pointer;
      padding: 0;
    }
    .amostra.ativa {
      outline: 2px solid var(--nx-primary, #0d9488);
      outline-offset: 1px;
    }
    .nativo {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      overflow: hidden;
      border: 1px dashed #94a3b8;
      position: relative;
      background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
      cursor: pointer;
    }
    .nativo input {
      opacity: 0;
      width: 100%;
      height: 100%;
      cursor: pointer;
    }
    .hex {
      width: 74px;
      font: inherit;
      font-size: 0.8rem;
      padding: 3px 6px;
      border: 1px solid var(--nx-border, #cbd5e1);
      border-radius: 6px;
      background: var(--nx-surface, #fff);
      color: inherit;
    }
  `,
})
export class SeletorCor {
  private static seq = 0;
  readonly rotulo = input('Cor');
  readonly valor = input<string | null | undefined>(null);
  readonly paleta = input<string[]>([]);
  readonly permitirVazio = input(false);
  readonly mudou = output<string | null>();
  protected readonly idRotulo = `cor-${++SeletorCor.seq}`;
  protected readonly corNativa = computed(() => {
    const v = this.valor();
    if (!v || !HEX.test(v)) return '#000000';
    return v.length === 4 ? '#' + [...v.slice(1)].map((c) => c + c).join('') : v;
  });

  protected digitou(v: string): void {
    const t = v.trim();
    const c = t.startsWith('#') ? t : `#${t}`;
    if (HEX.test(c)) this.mudou.emit(c.toLowerCase());
    else if (!t && this.permitirVazio()) this.mudou.emit(null);
  }
}
