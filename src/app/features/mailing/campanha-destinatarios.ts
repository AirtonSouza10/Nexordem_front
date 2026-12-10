import { DecimalPipe } from '@angular/common';
import { Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { RouterLink } from '@angular/router';
import {
  CategoriaContato,
  ContagemDestinatarios,
  Contato,
  TipoDestinatario,
} from '../../core/models/mailing.models';
import { SeletorContato } from './seletor-contato';

type ContatoEscolhido = { id: number; nome: string; email: string };

/**
 * Passo "Destinatarios" do assistente de campanha: categorias, contatos escolhidos ou envio individual, com a
 * contagem de quem recebe ao lado.
 */
@Component({
  selector: 'app-campanha-destinatarios',
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    SeletorContato,
  ],
  template: `
    <div class="destinos">
      <div class="escolha">
        <mat-radio-group
          class="tipos"
          aria-label="Para quem vai"
          [ngModel]="tipo()"
          (ngModelChange)="escolherTipo($event)"
        >
          <mat-radio-button value="CATEGORIAS">
            <strong>Categorias</strong>
            <span>Todos os contatos ativos das categorias escolhidas.</span>
          </mat-radio-button>
          <mat-radio-button value="CONTATOS">
            <strong>Contatos específicos</strong>
            <span>Busque e escolha um a um.</span>
          </mat-radio-button>
          <mat-radio-button value="INDIVIDUAL">
            <strong>Envio individual</strong>
            <span>Um contato ou um e-mail avulso.</span>
          </mat-radio-button>
        </mat-radio-group>

        @switch (tipo()) {
          @case ('CATEGORIAS') {
            <div class="lista-categorias">
              <div class="topo-lista">
                <span>{{ categoriaIds().length }} de {{ categorias().length }} escolhidas</span>
                <button mat-button type="button" (click)="todasCategorias(true)">Todas</button>
                <button mat-button type="button" (click)="todasCategorias(false)">Nenhuma</button>
              </div>
              @for (cat of categorias(); track cat.id) {
                <mat-checkbox
                  [checked]="categoriaIds().includes(cat.id)"
                  (change)="alternarCategoria(cat.id, $event.checked)"
                >
                  <span class="cor" [style.background]="cat.cor"></span>
                  {{ cat.nome }}
                  <span class="qtd">{{ cat.totalAtivos | number }} ativos</span>
                </mat-checkbox>
              } @empty {
                <p class="vazio">
                  Nenhuma categoria ainda.
                  <a routerLink="/mailing/categorias">Crie categorias</a> e cadastre contatos.
                </p>
              }
            </div>
          }
          @case ('CONTATOS') {
            <app-seletor-contato
              [unidadeId]="unidadeId()"
              rotulo="Adicionar contato"
              dica="Busque por nome ou e-mail"
              [limparAoEscolher]="true"
              (contatoChange)="adicionarContato($event)"
            />
            <ul class="escolhidos">
              @for (ct of contatosEscolhidos(); track ct.id) {
                <li>
                  <span>
                    <strong>{{ ct.nome || ct.email }}</strong> {{ ct.email }}
                  </span>
                  <button
                    mat-icon-button
                    type="button"
                    (click)="removerContato(ct.id)"
                    [attr.aria-label]="'Remover ' + ct.email"
                  >
                    <mat-icon>close</mat-icon>
                  </button>
                </li>
              } @empty {
                <li class="vazio">Nenhum contato escolhido.</li>
              }
            </ul>
          }
          @case ('INDIVIDUAL') {
            <mat-radio-group
              class="sub"
              aria-label="Contato ou e-mail avulso"
              [ngModel]="individual()"
              (ngModelChange)="individual.set($event); alterouDestinos()"
            >
              <mat-radio-button value="contato">Um contato</mat-radio-button>
              <mat-radio-button value="email">E-mail avulso</mat-radio-button>
            </mat-radio-group>
            @if (individual() === 'contato') {
              @if (contatoIndividual(); as ct) {
                <div class="escolhido-unico">
                  <mat-icon>person</mat-icon>
                  <span
                    ><strong>{{ ct.nome || ct.email }}</strong> {{ ct.email }}</span
                  >
                  <button mat-button type="button" (click)="escolherIndividual(null)">
                    Trocar
                  </button>
                </div>
              } @else {
                <app-seletor-contato
                  [unidadeId]="unidadeId()"
                  rotulo="Contato"
                  dica="Busque por nome ou e-mail"
                  (contatoChange)="escolherIndividual($event)"
                />
              }
            } @else {
              <div class="grade">
                <mat-form-field appearance="outline">
                  <mat-label>E-mail</mat-label>
                  <input
                    matInput
                    type="email"
                    maxlength="150"
                    [ngModel]="emailAvulso()"
                    (ngModelChange)="emailAvulso.set($event); alterouDestinos()"
                  />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Nome (opcional)</mat-label>
                  <input
                    matInput
                    maxlength="200"
                    [ngModel]="nomeAvulso()"
                    (ngModelChange)="nomeAvulso.set($event); alterouDestinos()"
                  />
                </mat-form-field>
              </div>
            }
          }
        }
      </div>

      <aside class="contagem" aria-live="polite">
        <span class="rotulo">Vão receber</span>
        <span class="total">
          @if (contando() && !contagem()) {
            …
          } @else {
            {{ contagem()?.total ?? 0 | number }}
          }
        </span>
        <span class="rotulo">destinatário(s)</span>
        @if (contagem(); as n) {
          <ul class="fora">
            @if (n.descadastrados) {
              <li>{{ n.descadastrados | number }} descadastrado(s)</li>
            }
            @if (n.bounces) {
              <li>{{ n.bounces | number }} com e-mail devolvido</li>
            }
            @if (n.suprimidos) {
              <li>{{ n.suprimidos | number }} na lista de supressão</li>
            }
            @if (n.invalidos) {
              <li>{{ n.invalidos | number }} com e-mail inválido</li>
            }
            @if (n.duplicados) {
              <li>{{ n.duplicados | number }} repetido(s)</li>
            }
          </ul>
          @if (n.porCategoria.length > 1) {
            <ul class="por-categoria">
              @for (p of n.porCategoria; track p.categoriaId) {
                <li>
                  <span class="cor" [style.background]="p.cor"></span>{{ p.nome }}
                  <span>{{ p.total | number }}</span>
                </li>
              }
            </ul>
          }
        }
        <p class="nota">A lista final é montada no momento do envio.</p>
      </aside>
    </div>
  `,
  styles: `
    .destinos {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 260px;
      gap: var(--nx-space-6);
      @media (max-width: 860px) {
        grid-template-columns: 1fr;
      }
    }

    .tipos {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 8px;
      margin-bottom: var(--nx-space-4);

      mat-radio-button {
        padding: 8px 12px 8px 4px;
        border: 1px solid var(--nx-border);
        border-radius: 10px;
      }
      strong,
      span {
        display: block;
      }
      span {
        color: var(--nx-slate);
        font-size: 13px;
      }
    }

    .sub {
      display: flex;
      gap: 16px;
      margin-bottom: 12px;
    }

    .lista-categorias {
      display: flex;
      flex-direction: column;
      .topo-lista {
        display: flex;
        align-items: center;
        gap: 4px;
        margin-bottom: 4px;
        span {
          flex: 1;
          color: var(--nx-slate);
          font-size: 13px;
        }
      }
      .qtd {
        margin-left: 8px;
        color: var(--nx-slate);
        font-size: 13px;
      }
    }

    .escolhidos {
      max-height: 320px;
      margin: 8px 0 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
      li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 2px 0 2px 12px;
        border-bottom: 1px solid var(--nx-border);
        strong {
          margin-right: 6px;
        }
      }
      li.vazio {
        padding: 12px;
        border: 0;
      }
    }

    .escolhido-unico {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border: 1px solid var(--nx-border);
      border-radius: 10px;
      span {
        flex: 1;
      }
      strong {
        margin-right: 6px;
      }
    }

    .contagem {
      display: flex;
      flex-direction: column;
      align-self: start;
      padding: var(--nx-space-4);
      border-radius: 12px;
      background: var(--nx-teal-50, #e6f6f4);
      .rotulo {
        color: var(--nx-slate);
        font-size: 13px;
      }
      .total {
        font-family: var(--nx-font-display);
        font-size: 40px;
        font-weight: 700;
        line-height: 1.1;
        color: var(--nx-navy);
      }
      ul {
        margin: 12px 0 0;
        padding: 0;
        list-style: none;
        font-size: 13px;
      }
      .fora li {
        color: var(--nx-slate);
        &::before {
          content: '− ';
        }
      }
      .por-categoria li {
        display: flex;
        align-items: center;
        span:last-child {
          margin-left: auto;
          font-weight: 600;
        }
      }
      .nota {
        margin: 12px 0 0;
        color: var(--nx-slate);
        font-size: 12px;
      }
    }

    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 8px 16px;
    }

    .vazio {
      color: var(--nx-slate);
    }

    .cor {
      display: inline-block;
      width: 10px;
      height: 10px;
      margin-right: 6px;
      border-radius: 50%;
    }
  `,
})
export class CampanhaDestinatarios {
  readonly unidadeId = input.required<number>();
  readonly categorias = input.required<CategoriaContato[]>();
  readonly contagem = input<ContagemDestinatarios | null>(null);
  readonly contando = input(false);
  readonly tipo = model.required<TipoDestinatario>();
  readonly categoriaIds = model.required<number[]>();
  readonly contatosEscolhidos = model.required<ContatoEscolhido[]>();
  readonly individual = model.required<'contato' | 'email'>();
  readonly contatoIndividual = model.required<ContatoEscolhido | null>();
  readonly emailAvulso = model.required<string>();
  readonly nomeAvulso = model.required<string>();
  /** Qualquer mudanca nos destinatarios (para recontar e salvar). */
  readonly alterou = output<void>();

  protected alterouDestinos(): void {
    this.alterou.emit();
  }

  protected escolherTipo(t: TipoDestinatario): void {
    this.tipo.set(t);
    this.alterou.emit();
  }

  protected alternarCategoria(id: number, marcada: boolean): void {
    this.categoriaIds.update((l) => (marcada ? [...l, id] : l.filter((x) => x !== id)));
    this.alterou.emit();
  }

  protected todasCategorias(marcar: boolean): void {
    this.categoriaIds.set(marcar ? this.categorias().map((c) => c.id) : []);
    this.alterou.emit();
  }

  protected adicionarContato(c: Contato | null): void {
    if (!c || this.contatosEscolhidos().some((x) => x.id === c.id)) return;
    this.contatosEscolhidos.update((l) => [...l, { id: c.id, nome: c.nome, email: c.email }]);
    this.alterou.emit();
  }

  protected removerContato(id: number): void {
    this.contatosEscolhidos.update((l) => l.filter((x) => x.id !== id));
    this.alterou.emit();
  }

  protected escolherIndividual(c: Contato | null): void {
    this.contatoIndividual.set(c ? { id: c.id, nome: c.nome, email: c.email } : null);
    this.alterou.emit();
  }
}
