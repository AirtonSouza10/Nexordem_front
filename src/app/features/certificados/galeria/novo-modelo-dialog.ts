import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, switchMap } from 'rxjs';
import { UnidadeAtualService } from '../../../shared/unidade-atual.service';
import {
  CertificadoTemplate,
  EditorCertificadoService,
} from '../editor-certificado/editor-certificado.service';
import { MiniaturaTemplate } from './miniatura-template';

export interface DadosNovoModelo {
  fabrica: CertificadoTemplate[];
  unidade: CertificadoTemplate[];
}

type Origem = 'fabrica' | 'unidade' | 'branco';
type Branco = 'em-branco' | 'em-branco-retrato';

/** "Novo modelo": escolhe o ponto de partida (do sistema, da unidade ou em branco), cria e devolve o modelo. */
@Component({
  selector: 'app-novo-modelo-dialog',
  imports: [
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatDialogModule,
    MatIconModule,
    MatProgressBarModule,
    MiniaturaTemplate,
  ],
  template: `
    <h2 mat-dialog-title>Novo modelo de certificado</h2>
    <mat-dialog-content>
      <p class="passo">1. Escolha o ponto de partida</p>
      <mat-button-toggle-group
        [value]="origem()"
        (change)="trocarOrigem($event.value)"
        aria-label="Ponto de partida"
        class="origens"
      >
        <mat-button-toggle value="fabrica">Do sistema</mat-button-toggle>
        <mat-button-toggle value="unidade" [disabled]="!dados.unidade.length"
          >Da unidade</mat-button-toggle
        >
        <mat-button-toggle value="branco">Em branco</mat-button-toggle>
      </mat-button-toggle-group>

      <div class="grade" role="radiogroup" aria-label="Modelo de partida">
        @switch (origem()) {
          @case ('branco') {
            @for (b of brancos; track b.chave) {
              <button
                type="button"
                role="radio"
                class="opcao"
                [attr.aria-checked]="branco() === b.chave"
                [class.escolhida]="branco() === b.chave"
                (click)="branco.set(b.chave)"
              >
                <span class="folha" [class.retrato]="b.chave === 'em-branco-retrato'"></span>
                <strong>{{ b.nome }}</strong>
              </button>
            }
          }
          @default {
            @for (t of lista(); track t.id) {
              <button
                type="button"
                role="radio"
                class="opcao"
                [attr.aria-checked]="escolhido()?.id === t.id"
                [class.escolhida]="escolhido()?.id === t.id"
                (click)="escolher(t)"
              >
                <app-miniatura-template [template]="t" />
                <strong>{{ t.nome }}</strong>
                @if (t.descricao) {
                  <small>{{ t.descricao }}</small>
                }
              </button>
            }
          }
        }
      </div>

      <p class="passo">2. Dê um nome e escolha a unidade</p>
      <div class="campos">
        <label>
          <span>Nome</span>
          <input
            [ngModel]="nome()"
            (ngModelChange)="nome.set($event); nomeTocado = true"
            maxlength="120"
            required
          />
        </label>
        <label>
          <span>Unidade</span>
          <select
            [value]="unidadeId() ?? ''"
            (change)="unidadeId.set($any($event.target).value ? +$any($event.target).value : null)"
          >
            <option value="">Todas as unidades</option>
            @for (u of unidades.unidades(); track u.id) {
              <option [value]="u.id" [selected]="u.id === unidadeId()">{{ u.nome }}</option>
            }
          </select>
        </label>
      </div>
      @if (criando()) {
        <mat-progress-bar mode="indeterminate" aria-label="Criando o modelo" />
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="button" (click)="criar()" [disabled]="criando() || !pronto()">
        <mat-icon>design_services</mat-icon> Criar e abrir o editor
      </button>
    </mat-dialog-actions>
  `,
  styleUrl: './novo-modelo-dialog.scss',
})
export class NovoModeloDialog {
  protected readonly dados = inject<DadosNovoModelo>(MAT_DIALOG_DATA);
  protected readonly unidades = inject(UnidadeAtualService);
  private readonly api = inject(EditorCertificadoService);
  private readonly ref = inject(MatDialogRef<NovoModeloDialog, CertificadoTemplate>);

  protected readonly brancos: { chave: Branco; nome: string }[] = [
    { chave: 'em-branco', nome: 'Paisagem (A4 deitado)' },
    { chave: 'em-branco-retrato', nome: 'Retrato (A4 em pé)' },
  ];

  protected readonly origem = signal<Origem>('fabrica');
  protected readonly escolhido = signal<CertificadoTemplate | null>(this.dados.fabrica[0] ?? null);
  protected readonly branco = signal<Branco>('em-branco');
  protected readonly nome = signal(this.sugestao(this.dados.fabrica[0] ?? null));
  protected readonly unidadeId = signal<number | null>(this.unidades.id());
  protected readonly criando = signal(false);
  protected nomeTocado = false;

  protected readonly lista = computed(() =>
    this.origem() === 'unidade' ? this.dados.unidade : this.dados.fabrica,
  );
  protected readonly pronto = computed(
    () => !!this.nome().trim() && (this.origem() === 'branco' || !!this.escolhido()),
  );

  protected trocarOrigem(o: Origem): void {
    this.origem.set(o);
    const t = o === 'branco' ? null : (this.lista()[0] ?? null);
    this.escolhido.set(t);
    this.sugerir(o === 'branco' ? 'Novo certificado' : this.sugestao(t));
  }

  protected escolher(t: CertificadoTemplate): void {
    this.escolhido.set(t);
    this.sugerir(this.sugestao(t));
  }

  private sugerir(nome: string): void {
    if (!this.nomeTocado || !this.nome().trim()) this.nome.set(nome);
  }

  private sugestao(t: CertificadoTemplate | null): string {
    return t ? `${t.nome} (cópia)` : 'Novo certificado';
  }

  protected criar(): void {
    if (!this.pronto() || this.criando()) return;
    const nome = this.nome().trim();
    const unidadeId = this.unidadeId();
    const t = this.escolhido();
    const pedido: Observable<CertificadoTemplate> =
      this.origem() === 'branco' || !t
        ? this.api.exemplo(this.branco()).pipe(
            switchMap((design) =>
              this.api.criar({
                nome,
                descricao: null,
                unidadeId,
                categoria: 'PARTICIPACAO',
                modoEdicao: 'LIVRE',
                design,
              }),
            ),
          )
        : this.api.duplicar(t.id, { nome, unidadeId });
    this.criando.set(true);
    pedido.subscribe({
      next: (r) => this.ref.close(r),
      error: () => this.criando.set(false),
    });
  }
}
