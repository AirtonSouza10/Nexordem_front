import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { VariavelEmail } from '../../core/models/emails.models';
import { MatSelectModule } from '@angular/material/select';
import { montarExpressao } from '../../core/variaveis/variaveis';

export interface DadosVariavelDialog {
  variaveis: VariavelEmail[];
}

/** Escolhe uma variavel (merge tag) e um valor padrao opcional. Devolve o texto pronto: {{x | "padrao"}}. */
@Component({
  selector: 'app-variavel-dialog',
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>Inserir variável</h2>
    <mat-dialog-content>
      <p class="ajuda">
        A variável é trocada pelo dado de cada contato no envio. O valor padrão entra quando o
        contato não tem o dado.
      </p>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="largo">
        <mat-label>Buscar</mat-label>
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [ngModel]="filtro()" (ngModelChange)="filtro.set($event)" cdkFocusInitial />
      </mat-form-field>
      <div class="lista" role="listbox" aria-label="Variáveis">
        @for (g of grupos(); track g.nome) {
          @if (g.nome) {
            <div class="grupo" role="presentation">{{ g.nome }}</div>
          }
          @for (v of g.variaveis; track v.nome) {
            <button
              type="button"
              role="option"
              class="item"
              [attr.aria-selected]="escolhida()?.nome === v.nome"
              [class.ativa]="escolhida()?.nome === v.nome"
              (click)="escolher(v)"
              (dblclick)="escolher(v); inserir()"
            >
              <span class="descricao">{{ v.descricao }}</span>
              <code>{{ '{{' + v.nome + '}}' }}</code>
            </button>
          }
        } @empty {
          <p class="vazio">Nenhuma variável encontrada.</p>
        }
      </div>
      @if (escolhida()?.formatacoes?.length) {
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="largo">
          <mat-label>Formatação</mat-label>
          <mat-select [ngModel]="formatacao()" (ngModelChange)="formatacao.set($event)">
            <mat-option [value]="''"
              >Sem formatação ({{ escolhida()?.exemplo || 'como está' }})</mat-option
            >
            @for (f of escolhida()?.formatacoes ?? []; track f.expressao) {
              <mat-option [value]="f.expressao">{{ f.rotulo }}: {{ f.exemplo }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      }
      <mat-form-field appearance="outline" class="largo padrao">
        <mat-label>Valor padrão (opcional)</mat-label>
        <input
          matInput
          [(ngModel)]="padrao"
          maxlength="60"
          placeholder="Ex.: Prezado(a)"
          [disabled]="!aceitaPadrao()"
        />
        <mat-hint>Ex.: "Olá, {{ '{{' }}contato.primeiroNome | "Prezado(a)"{{ '}}' }}"</mat-hint>
      </mat-form-field>
      @if (escolhida(); as v) {
        <p class="resultado">
          Vai inserir: <code>{{ texto() }}</code>
        </p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancelar</button>
      <button mat-flat-button type="button" [disabled]="!escolhida()" (click)="inserir()">
        Inserir
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .ajuda {
      margin-top: 0;
      color: var(--nx-slate);
    }
    .largo {
      width: 100%;
    }
    .lista {
      display: flex;
      flex-direction: column;
      max-height: 280px;
      overflow-y: auto;
      margin: 12px 0;
      border: 1px solid var(--nx-neutral-200);
      border-radius: 10px;
    }
    .item {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border: 0;
      border-bottom: 1px solid var(--nx-neutral-100);
      background: none;
      font: inherit;
      text-align: left;
      cursor: pointer;
      &:hover {
        background: var(--nx-neutral-25);
      }
      &.ativa {
        background: var(--nx-teal-50);
      }
      code {
        color: var(--nx-teal-700);
        font-size: 12px;
      }
    }
    .padrao {
      margin-top: 12px;
    }
    .grupo {
      position: sticky;
      top: 0;
      padding: 6px 12px;
      background: var(--nx-neutral-50);
      color: var(--nx-slate);
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .vazio {
      margin: 0;
      padding: 12px;
      color: var(--nx-slate);
    }
    .resultado code {
      background: var(--nx-neutral-50);
      padding: 2px 6px;
      border-radius: 4px;
    }
  `,
})
export class VariavelDialog {
  private readonly dados = inject<DadosVariavelDialog>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<VariavelDialog, string>);
  protected readonly filtro = signal('');
  protected readonly escolhida = signal<VariavelEmail | null>(null);
  protected readonly formatacao = signal('');
  protected padrao = '';

  protected readonly filtradas = computed(() => {
    const f = this.filtro().trim().toLowerCase();
    return this.dados.variaveis.filter(
      (v) => !f || v.nome.toLowerCase().includes(f) || v.descricao.toLowerCase().includes(f),
    );
  });
  /** Agrupadas como no registro central (Participante, Evento...); sem grupo = lista unica. */
  protected readonly grupos = computed(() => {
    const r: { nome: string; variaveis: VariavelEmail[] }[] = [];
    for (const v of this.filtradas()) {
      const nome = v.grupo ?? '';
      let g = r.find((x) => x.nome === nome);
      if (!g) r.push((g = { nome, variaveis: [] }));
      g.variaveis.push(v);
    }
    return r;
  });
  /** Links e logo nao tem padrao (sao sempre preenchidos pelo sistema). */
  protected readonly aceitaPadrao = computed(() => {
    const v = this.escolhida();
    return !!v && !v.bruta && !v.nome.startsWith('link.') && v.nome !== 'unidade.logo';
  });

  protected texto(): string {
    const v = this.escolhida();
    return v
      ? montarExpressao(v.nome, this.formatacao() || null, this.aceitaPadrao() ? this.padrao : null)
      : '';
  }

  protected escolher(v: VariavelEmail): void {
    if (this.escolhida()?.nome !== v.nome) this.formatacao.set('');
    this.escolhida.set(v);
  }

  protected inserir(): void {
    if (this.escolhida()) this.ref.close(this.texto());
  }
}
