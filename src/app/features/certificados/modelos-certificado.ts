import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { ModeloCertificado } from '../../core/models/certificados.models';
import { CertificadosService } from './certificados.service';

/** Lista dos modelos de certificado. */
@Component({
  selector: 'app-modelos-certificado',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule],
  template: `
    <div class="cabecalho">
      <h1>Modelos de certificado</h1>
      <span class="acoes">
        <a mat-stroked-button routerLink="/modelos-certificado/editor-visual-previa"
          ><mat-icon>science</mat-icon> Editor visual (prévia)</a
        >
        <a mat-flat-button routerLink="/modelos-certificado/novo"
          ><mat-icon>add</mat-icon> Novo modelo</a
        >
      </span>
    </div>
    <p class="ajuda">
      Layouts usados nos certificados dos eventos (A4). Cada evento escolhe o modelo e o texto na
      aba "Certificados".
    </p>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <ul class="cartoes">
      @for (m of modelos(); track m.id) {
        <li>
          <a
            class="cartao link-cartao"
            [class.inativo]="!m.ativo"
            [routerLink]="['/modelos-certificado', m.id]"
          >
            <div class="corpo">
              <strong>{{ m.nome }}</strong>
              <div class="chips">
                <span class="chip" [class.destaque]="!!m.unidadeNome">{{
                  m.unidadeNome ?? 'Todas as unidades'
                }}</span>
                <span class="chip apagado">{{
                  m.orientacao === 'PAISAGEM' ? 'Paisagem' : 'Retrato'
                }}</span>
                <span class="chip apagado">{{
                  m.tipo === 'IMAGEM_FUNDO' ? 'Imagem de fundo' : 'HTML'
                }}</span>
                @if (m.versoHtml) {
                  <span class="chip apagado">Com verso</span>
                }
                @if (m.padrao) {
                  <span class="chip apagado">Do sistema</span>
                }
                @if (!m.ativo) {
                  <span class="chip apagado">Desativado</span>
                }
                <span class="chip apagado"
                  >Alterado em {{ m.atualizadoEm | date: 'dd/MM/yyyy' }}</span
                >
              </div>
            </div>
            <mat-icon class="acoes">chevron_right</mat-icon>
          </a>
        </li>
      } @empty {
        @if (!carregando()) {
          <p class="vazio">Nenhum modelo cadastrado.</p>
        }
      }
    </ul>
  `,
  styleUrl: '../precos/precos.scss',
  styles: `
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .link-cartao {
      color: inherit;
      text-decoration: none;
    }
    .link-cartao:hover {
      box-shadow: var(--mat-sys-level1);
    }
  `,
})
export class ModelosCertificado {
  protected readonly modelos = signal<ModeloCertificado[]>([]);
  protected readonly carregando = signal(true);

  constructor() {
    inject(CertificadosService)
      .modelos()
      .subscribe({
        next: (l) => {
          this.modelos.set(l);
          this.carregando.set(false);
        },
        error: () => this.carregando.set(false),
      });
  }
}
