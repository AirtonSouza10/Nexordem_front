import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

export type TomStat = 'teal' | 'navy' | 'sucesso' | 'alerta' | 'erro' | 'info';

/**
 * Indicador: icone, valor em destaque, rotulo e variacao opcional.
 * <app-stat-card rotulo="Inscritos" [valor]="285" icone="how_to_reg" [variacao]="12.5" />
 */
@Component({
  selector: 'app-stat-card',
  imports: [MatIconModule, DecimalPipe, NgTemplateOutlet, RouterLink],
  host: { '[class]': '"tom-" + tom()' },
  template: `
    <ng-template #conteudo>
      <div class="topo">
        <span class="rotulo">{{ rotulo() }}</span>
        @if (icone()) {
          <span class="icone" aria-hidden="true"
            ><mat-icon>{{ icone() }}</mat-icon></span
          >
        }
      </div>
      <div class="valor nx-display">
        {{ valorFormatado() }}
        @if (complemento()) {
          <small>{{ complemento() }}</small>
        }
      </div>
      @if (variacao() !== null || legenda()) {
        <div class="rodape">
          @if (variacao(); as v) {
            <span class="variacao" [class.positiva]="v > 0" [class.negativa]="v < 0">
              <mat-icon aria-hidden="true">{{
                v > 0 ? 'trending_up' : v < 0 ? 'trending_down' : 'trending_flat'
              }}</mat-icon>
              {{ v > 0 ? '+' : '' }}{{ v | number: '1.0-1' }}%
            </span>
          } @else if (variacao() === 0) {
            <span class="variacao">0%</span>
          }
          @if (legenda()) {
            <span class="legenda">{{ legenda() }}</span>
          }
        </div>
      }
    </ng-template>
    @if (link(); as l) {
      <a class="cartao clicavel" [routerLink]="l"><ng-container *ngTemplateOutlet="conteudo" /></a>
    } @else {
      <div class="cartao"><ng-container *ngTemplateOutlet="conteudo" /></div>
    }
  `,
  styleUrl: './stat-card.scss',
})
export class StatCard {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<number | string | null>();
  readonly icone = input<string | null>(null);
  /** Texto apos o valor, ex.: "/ 46". */
  readonly complemento = input<string | null>(null);
  /** Variacao percentual (positiva, negativa ou nula). */
  readonly variacao = input<number | null>(null);
  readonly legenda = input<string | null>(null);
  readonly tom = input<TomStat>('teal');
  readonly link = input<string | unknown[] | null>(null);

  protected readonly valorFormatado = computed(() => {
    const v = this.valor();
    if (v === null || v === undefined) return '—';
    return typeof v === 'number' ? v.toLocaleString('pt-BR') : v;
  });
}
