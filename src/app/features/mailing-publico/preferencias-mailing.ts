import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { RouterLink } from '@angular/router';
import { DescadastroMailing } from '../../core/models/mailing.models';
import { TopoPublico } from '../agenda/topo-publico';
import { MailingPublicoService } from '../mailing/mailing.service';

/** Motivos oferecidos no descadastro; "Outro" abre um campo livre. */
export const MOTIVOS_DESCADASTRO = [
  'Recebo e-mails demais',
  'O conteúdo não me interessa mais',
  'Não me lembro de ter me cadastrado',
  'Outro',
] as const;

/** Junta o motivo escolhido com o texto livre (so quando "Outro"). */
export function montarMotivo(escolhido: string | null, outro: string): string | null {
  if (!escolhido) return null;
  if (escolhido !== 'Outro') return escolhido;
  const texto = outro.trim();
  return texto ? texto.slice(0, 300) : 'Outro';
}

/**
 * Paginas publicas dos links dos e-mails do Mailing: /m/descadastro/:token e /m/preferencias/:token.
 * Sem login; o token identifica o envio. O token "exemplo" (e-mails de teste) mostra a pagina sem alterar nada.
 */
@Component({
  selector: 'app-preferencias-mailing',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatRadioModule,
    TopoPublico,
  ],
  template: `
    <app-topo-publico [unidadeId]="dados()?.unidadeId ?? null" />
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <main class="conteudo estreito">
      <h1>{{ modo() === 'preferencias' ? 'Preferências de e-mail' : 'Cancelar inscrição' }}</h1>
      @if (invalido()) {
        <div class="painel">
          <p>Este link não é válido ou expirou. Confira se copiou o endereço inteiro do e-mail.</p>
        </div>
      } @else if (dados(); as d) {
        <p class="secundario">
          E-mails de <strong>{{ d.unidadeNome }}</strong> para
          <strong>{{ d.emailMascarado }}</strong>
        </p>
        @if (d.exemplo) {
          <div class="aviso">
            <mat-icon>info</mat-icon>
            <span>Este é o link de um e-mail de teste. Nada é alterado nesta página.</span>
          </div>
        }

        @if (d.descadastrado) {
          <div class="painel">
            <p class="ok">
              <mat-icon>check_circle</mat-icon>
              <span>Pronto. Você não recebe mais estes e-mails.</span>
            </p>
            <p class="secundario">
              Os e-mails das suas próprias inscrições em eventos (confirmação, lembrete,
              certificado) continuam chegando.
            </p>
          </div>
        } @else if (modo() === 'preferencias') {
          <div class="painel">
            <h2>Assuntos que você recebe</h2>
            @if (d.categorias.length) {
              <mat-radio-group
                class="opcoes"
                aria-label="Assunto dos e-mails"
                [(ngModel)]="categoriaId"
              >
                @for (c of d.categorias; track c.id) {
                  <mat-radio-button [value]="c.id">
                    {{ c.nome }}
                    @if (c.descricao) {
                      <span class="secundario"> · {{ c.descricao }}</span>
                    }
                  </mat-radio-button>
                }
              </mat-radio-group>
              @if (salvo()) {
                <p class="ok" role="status"><mat-icon>check_circle</mat-icon> Preferência salva.</p>
              }
              <button
                mat-flat-button
                type="button"
                (click)="salvar()"
                [disabled]="carregando() || !categoriaId() || categoriaId() === d.categoriaAtualId"
              >
                Salvar preferência
              </button>
            } @else {
              <p class="secundario">Não há outros assuntos para escolher nesta lista.</p>
            }
          </div>
          <div class="painel sair">
            <h2>Sair da lista</h2>
            <p class="secundario">Você deixa de receber todos os e-mails desta lista.</p>
            <a mat-stroked-button [routerLink]="['/m/descadastro', token()]">Cancelar inscrição</a>
          </div>
        } @else {
          <div class="painel">
            <p>Você não vai mais receber estes e-mails. Se quiser, conte o motivo:</p>
            <mat-radio-group class="opcoes" aria-label="Motivo" [(ngModel)]="motivo">
              @for (m of motivos; track m) {
                <mat-radio-button [value]="m">{{ m }}</mat-radio-button>
              }
            </mat-radio-group>
            @if (motivo() === 'Outro') {
              <mat-form-field class="largo">
                <mat-label>Conte com suas palavras</mat-label>
                <textarea matInput rows="3" maxlength="300" [(ngModel)]="outro"></textarea>
              </mat-form-field>
            }
            <div class="acoes">
              <button mat-flat-button type="button" (click)="confirmar()" [disabled]="carregando()">
                Confirmar cancelamento
              </button>
              @if (d.categorias.length) {
                <a mat-button [routerLink]="['/m/preferencias', token()]">
                  Prefiro mudar o assunto
                </a>
              }
            </div>
          </div>
        }
      }
    </main>
  `,
  styleUrl: '../agenda/publico.scss',
  styles: `
    .ok {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .ok mat-icon {
      color: var(--nx-success-text);
      flex: none;
    }
    .opcoes {
      display: flex;
      flex-direction: column;
      margin: 8px 0 16px;
    }
    .largo {
      width: 100%;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .sair {
      margin-top: 16px;
    }
    .painel h2 {
      margin-top: 0;
    }
  `,
})
export class PreferenciasMailing {
  readonly token = input.required<string>();
  /** Vem do data da rota. */
  readonly modo = input<'descadastro' | 'preferencias'>('descadastro');

  private readonly service = inject(MailingPublicoService);
  protected readonly motivos = MOTIVOS_DESCADASTRO;
  protected readonly dados = signal<DescadastroMailing | null>(null);
  protected readonly invalido = signal(false);
  protected readonly carregando = signal(false);
  protected readonly salvo = signal(false);
  protected readonly motivo = signal<string | null>(null);
  protected readonly outro = signal('');
  protected readonly categoriaId = signal<number | null>(null);
  protected readonly exemplo = computed(() => this.dados()?.exemplo ?? false);

  constructor() {
    effect(() => {
      const t = this.token();
      untracked(() => {
        this.carregando.set(true);
        this.service.consultar(t).subscribe({
          next: (d) => this.receber(d),
          error: (e: HttpErrorResponse) => this.falhou(e),
        });
      });
    });
  }

  protected confirmar(): void {
    if (this.exemplo()) {
      this.dados.update((d) => (d ? { ...d, descadastrado: true } : d));
      return;
    }
    this.carregando.set(true);
    this.service.descadastrar(this.token(), montarMotivo(this.motivo(), this.outro())).subscribe({
      next: (d) => this.receber(d),
      error: (e: HttpErrorResponse) => this.falhou(e),
    });
  }

  protected salvar(): void {
    const id = this.categoriaId();
    if (!id) return;
    this.carregando.set(true);
    this.salvo.set(false);
    this.service.trocarCategoria(this.token(), id).subscribe({
      next: (d) => {
        this.receber(d);
        this.salvo.set(true);
      },
      error: (e: HttpErrorResponse) => this.falhou(e),
    });
  }

  private receber(d: DescadastroMailing): void {
    this.dados.set(d);
    this.categoriaId.set(d.categoriaAtualId);
    this.carregando.set(false);
  }

  private falhou(e: HttpErrorResponse): void {
    this.carregando.set(false);
    if (e.status === 404) this.invalido.set(true);
  }
}
