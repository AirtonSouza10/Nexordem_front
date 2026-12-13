import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ValidacaoCertificado } from '../../core/models/certificados.models';
import { TopoPublico } from '../agenda/topo-publico';
import { CertificadosService } from './certificados.service';

/** Pagina publica aberta pelo QR code do certificado: confere se e autentico e se ainda vale. */
@Component({
  selector: 'app-validar-certificado',
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    TopoPublico,
  ],
  template: `
    <app-topo-publico [unidadeId]="unidadeDoTopo()" />
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <main class="conteudo estreito">
      <h1>Validar certificado</h1>
      <form class="painel consulta" (ngSubmit)="buscar()">
        <p class="secundario">
          Digite o código impresso no certificado (ex.: 8F2K-91QX-7TZ3) ou leia o QR code.
        </p>
        <div class="linha">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Código de validação</mat-label>
            <input
              matInput
              name="codigo"
              [(ngModel)]="texto"
              maxlength="20"
              autocomplete="off"
              class="maiusculas"
            />
          </mat-form-field>
          <button mat-flat-button type="submit" [disabled]="carregando() || !texto.trim()">
            Validar
          </button>
        </div>
      </form>

      @if (naoEncontrado()) {
        <div class="resultado invalido" role="status">
          <mat-icon>gpp_bad</mat-icon>
          <div>
            <strong>Certificado não encontrado</strong>
            <p>
              Confira o código. Se ele estiver correto, este certificado não foi emitido por este
              sistema.
            </p>
          </div>
        </div>
      }

      @if (resultado(); as r) {
        <div
          class="resultado"
          [class.valido]="r.status === 'VALIDO'"
          [class.invalido]="r.status !== 'VALIDO'"
          role="status"
        >
          <mat-icon>{{ r.status === 'VALIDO' ? 'verified' : 'gpp_bad' }}</mat-icon>
          <div>
            @switch (r.status) {
              @case ('VALIDO') {
                <strong>{{ r.documento ?? 'Certificado' }} válido</strong>
              }
              @case ('REVOGADO') {
                <strong>{{ r.documento ?? 'Certificado' }} revogado</strong>
                <p>
                  Revogado em {{ r.revogadoEm | date: 'dd/MM/yyyy'
                  }}{{ r.motivoRevogacao ? ': ' + r.motivoRevogacao : '' }}
                </p>
              }
              @case ('SUBSTITUIDO') {
                <strong>{{ r.documento ?? 'Certificado' }} substituído</strong>
                <p>Este documento foi reemitido; vale a versão mais recente, com outro código.</p>
              }
            }
          </div>
        </div>
        <dl class="painel dados">
          <dt>Nome</dt>
          <dd>{{ r.nome }}</dd>
          @if (r.comissao) {
            <dt>Documento</dt>
            <dd>{{ r.documento ?? r.tipo }}</dd>
            <dt>Comissão</dt>
            <dd>{{ r.comissao }}</dd>
          } @else {
            <dt>Certificado de</dt>
            <dd>
              {{ r.tipo }}{{ r.funcao && r.tipo !== 'Participante' ? ' (' + r.funcao + ')' : '' }}
            </dd>
          }
          <dt>Evento</dt>
          <dd>{{ r.eventoTitulo }}</dd>
          <dt>Realizado</dt>
          <dd>{{ r.eventoPeriodo }}</dd>
          <dt>Promovido por</dt>
          <dd>{{ r.unidade }}</dd>
          @if (r.cargaHoraria) {
            <dt>Carga horária</dt>
            <dd>{{ r.cargaHoraria }}</dd>
          }
          <dt>Emitido em</dt>
          <dd>{{ r.emitidoEm | date: 'dd/MM/yyyy' }}</dd>
          <dt>Código</dt>
          <dd>{{ r.codigo }}</dd>
          <dt>Hash do arquivo (SHA-256)</dt>
          <dd class="hash">{{ r.hashArquivo }}</dd>
        </dl>
      }
    </main>
  `,
  styleUrl: '../agenda/publico.scss',
  styles: `
    .consulta {
      margin-bottom: 16px;
    }
    .linha {
      display: flex;
      gap: 8px 12px;
      align-items: center;
      flex-wrap: wrap;
    }
    .linha mat-form-field {
      flex: 1 1 220px;
    }
    .maiusculas {
      text-transform: uppercase;
    }
    .resultado {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 16px 20px;
      border-radius: 16px;
      margin-bottom: 16px;
    }
    .resultado mat-icon {
      font-size: 36px;
      width: 36px;
      height: 36px;
      flex: none;
    }
    .resultado strong {
      font: var(--mat-sys-title-medium);
    }
    .resultado p {
      margin: 4px 0 0;
    }
    .valido {
      background: var(--nx-success-bg);
      color: var(--nx-success-text);
    }
    .invalido {
      background: var(--nx-error-bg);
      color: var(--nx-error-text);
    }
    .dados {
      display: grid;
      grid-template-columns: minmax(120px, max-content) minmax(0, 1fr);
      gap: 8px 16px;
      margin: 0;
    }
    .dados dt {
      color: var(--nx-text-muted);
      font: var(--mat-sys-body-small);
      padding-top: 2px;
    }
    .dados dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .hash {
      font-family: ui-monospace, monospace;
      font-size: 12px;
    }
    @media (max-width: 480px) {
      .dados {
        grid-template-columns: minmax(0, 1fr);
        gap: 0;
      }
      .dados dd {
        margin-bottom: 8px;
      }
    }
  `,
})
export class ValidarCertificado {
  /** Codigo da rota /validar/:codigo (vem do QR code). */
  readonly codigo = input<string>();

  private readonly service = inject(CertificadosService);
  private readonly router = inject(Router);
  protected texto = '';
  protected readonly resultado = signal<ValidacaoCertificado | null>(null);
  protected readonly naoEncontrado = signal(false);
  protected readonly carregando = signal(false);
  /** Com um certificado encontrado, o topo mostra o logo da unidade que o emitiu. */
  protected readonly unidadeDoTopo = computed(() =>
    this.carregando() ? undefined : (this.resultado()?.unidadeId ?? null),
  );

  constructor() {
    effect(() => {
      const c = this.codigo();
      untracked(() => {
        if (c) {
          this.texto = c.toUpperCase();
          this.consultar(c);
        }
      });
    });
  }

  protected buscar(): void {
    const c = this.texto.trim().toUpperCase();
    if (!c) return;
    if (c === this.codigo()?.toUpperCase()) {
      this.consultar(c);
    } else {
      this.router.navigate(['/validar', c]);
    }
  }

  private consultar(codigo: string): void {
    this.carregando.set(true);
    this.resultado.set(null);
    this.naoEncontrado.set(false);
    this.service.validar(codigo).subscribe({
      next: (r) => {
        this.resultado.set(r);
        this.carregando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.carregando.set(false);
        if (e.status === 404) this.naoEncontrado.set(true);
      },
    });
  }
}
