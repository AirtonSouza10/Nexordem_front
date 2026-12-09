import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RegraDesconto, resumoCriterio, resumoDesconto } from '../../core/models/eventos.models';

/** Cartao de uma regra de desconto (evento ou desconto padrao). */
@Component({
  selector: 'app-regra-cartao',
  imports: [DatePipe, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    @let r = regra();
    <div class="cartao" [class.inativo]="!r.ativo">
      <div class="corpo">
        <span class="valor">{{ desconto(r) }}</span>
        <strong>{{ r.nome }}</strong>
        <span class="secundario">{{ criterio(r) }}</span>
        @if (r.inicioVigencia || r.fimVigencia) {
          <span class="secundario">
            Vale {{ r.inicioVigencia ? 'de ' + (r.inicioVigencia | date: 'dd/MM/yy HH:mm') : '' }}
            {{ r.fimVigencia ? 'até ' + (r.fimVigencia | date: 'dd/MM/yy HH:mm') : '' }}
          </span>
        }
        <div class="chips">
          @if (mostrarUnidade()) {
            <span class="chip">{{ r.unidadeNome ?? 'Todas as unidades' }}</span>
          }
          @if (r.cumulativa) {
            <span class="chip">Cumulativa</span>
          }
          @if (r.exigeComprovante) {
            <span class="chip destaque">Exige comprovante</span>
          }
          @if (r.limiteUsos) {
            <span class="chip">{{ r.usosRealizados }}/{{ r.limiteUsos }} usos</span>
          } @else if (r.usosRealizados) {
            <span class="chip">{{ r.usosRealizados }} uso(s)</span>
          }
          @if (r.prioridade) {
            <span class="chip apagado">Prioridade {{ r.prioridade }}</span>
          }
          @if (!r.ativo) {
            <span class="chip apagado">Inativa</span>
          }
        </div>
      </div>
      @if (podeEditar()) {
        <div class="acoes">
          <button
            mat-icon-button
            matTooltip="Editar"
            aria-label="Editar desconto"
            (click)="editar.emit()"
          >
            <mat-icon>edit</mat-icon>
          </button>
          <button
            mat-icon-button
            matTooltip="Excluir"
            aria-label="Excluir desconto"
            (click)="excluir.emit()"
          >
            <mat-icon>delete</mat-icon>
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: './precos.scss',
  styles: `
    .cartao {
      height: 100%;
      box-sizing: border-box;
    }
  `,
})
export class RegraCartao {
  readonly regra = input.required<RegraDesconto>();
  readonly podeEditar = input(false);
  readonly mostrarUnidade = input(false);
  readonly editar = output<void>();
  readonly excluir = output<void>();

  protected readonly desconto = resumoDesconto;
  protected readonly criterio = resumoCriterio;
}
