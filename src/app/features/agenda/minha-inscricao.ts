import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { filter, Observable, switchMap } from 'rxjs';
import {
  MinhaInscricao,
  NOME_STATUS_COMPROVANTE,
  NOME_STATUS_INSCRICAO,
  NOME_STATUS_PAGAMENTO,
} from '../../core/models/inscricoes-evento.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { somenteDigitos } from '../../shared/formatos';
import { MascaraDirective } from '../../shared/mascara.directive';
import { NotificacaoService } from '../../shared/notificacao.service';
import { validadorCpf } from '../../shared/validadores';
import { CertificadoParticipante } from '../../core/models/certificados.models';
import { CertificadosService } from '../certificados/certificados.service';
import { PublicoEventosService } from './publico-eventos.service';
import { TopoPublico } from './topo-publico';

/** O participante consulta a inscricao com o codigo e o CPF: situacao, comprovantes e cancelamento. */
@Component({
  selector: 'app-minha-inscricao',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MascaraDirective,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    TopoPublico,
  ],
  template: `
    <app-topo-publico />
    @if (ocupado()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <main class="conteudo estreito">
      <h1>Minha inscrição</h1>
      @if (!inscricao()) {
        <div class="painel">
          <p class="secundario">
            Informe o código recebido na inscrição (ex.: EVT-AB12CD) e o seu CPF.
          </p>
          <form [formGroup]="form" (ngSubmit)="consultar()" class="consulta">
            <mat-form-field appearance="outline">
              <mat-label>Código da inscrição</mat-label>
              <input
                matInput
                formControlName="codigo"
                maxlength="12"
                autocomplete="off"
                class="maiusculas"
              />
              <mat-error>Informe o código</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>CPF</mat-label>
              <input matInput formControlName="cpf" appMascara="cpf" inputmode="numeric" />
              <mat-error>Informe um CPF válido</mat-error>
            </mat-form-field>
            <button mat-flat-button type="submit" [disabled]="ocupado()">Consultar</button>
          </form>
        </div>
      } @else {
        @let i = inscricao()!;
        <div class="painel">
          <span class="st" [class]="'st st-' + i.status">{{ nomeStatus[i.status] }}</span>
          <h2>{{ i.eventoTitulo }}</h2>
          <p class="secundario">
            {{ i.eventoInicio | date: "EEEE, dd/MM/yyyy 'às' HH:mm"
            }}{{ i.eventoLocal ? ' · ' + i.eventoLocal : '' }}
          </p>
          <p>
            {{ i.nome }} · CPF {{ i.cpfMascarado }} · {{ i.categoriaNome }}<br />
            <span class="secundario">Código {{ i.codigo }}</span>
          </p>
          <a mat-button [routerLink]="['/agenda', i.eventoSlug]"
            ><mat-icon>event</mat-icon> Página do evento</a
          >
        </div>

        @if (i.status === 'LISTA_ESPERA') {
          <p class="aviso">
            <mat-icon>hourglass_top</mat-icon>
            <span
              >Você é o nº {{ i.posicaoListaEspera }} da lista de espera. Avisaremos se uma vaga
              abrir.</span
            >
          </p>
        }

        @if (i.valorBase > 0) {
          <div class="painel">
            <h3>Valor</h3>
            <div class="valores">
              <span>Valor</span><span>{{ i.valorBase | currency: 'BRL' }}</span>
              @for (d of i.descontos; track d.regraId) {
                <span class="secundario">{{ d.nome }}</span><span class="secundario"
                  >− {{ d.valorDesconto | currency: 'BRL' }}</span
                >
              }
              <strong class="total">Total</strong>
              <strong class="total">{{
                i.isento ? 'Isento' : (i.valorFinal | currency: 'BRL')
              }}</strong>
            </div>
            @if (i.status === 'PENDENTE_PAGAMENTO' && i.instrucoesPagamento) {
              <h3>Como pagar</h3>
              <p class="instrucoes">{{ i.instrucoesPagamento }}</p>
            }
            @if (i.pagamentos.length) {
              <h3>Pagamentos</h3>
              <ul class="lista">
                @for (p of i.pagamentos; track $index) {
                  <li>
                    {{ p.valor | currency: 'BRL' }} · {{ p.criadoEm | date: 'dd/MM/yyyy HH:mm' }} ·
                    <strong>{{ nomePagamento[p.status] }}</strong>
                  </li>
                }
              </ul>
            }
            @if (i.podeEnviarPagamento) {
              <button mat-flat-button (click)="entradaPagamento.click()">
                <mat-icon>upload</mat-icon> Enviar comprovante de pagamento
              </button>
              <input
                #entradaPagamento
                type="file"
                hidden
                accept="image/png,image/jpeg,image/webp,application/pdf"
                (change)="enviar($event, 'pagamento')"
              />
            }
          </div>
        }

        @if (i.exigeComprovante && ativa(i)) {
          <div class="painel">
            <h3>Comprovante da categoria</h3>
            <p>
              {{
                i.comprovanteStatus ? nomeComprovante[i.comprovanteStatus] : 'Ainda não enviado.'
              }}
              @if (i.comprovanteObservacao) {
                <br /><span class="secundario">{{ i.comprovanteObservacao }}</span>
              }
            </p>
            @if (i.comprovanteStatus !== 'APROVADO') {
              <button mat-stroked-button (click)="entradaCategoria.click()">
                <mat-icon>upload</mat-icon>
                {{ i.comprovanteStatus ? 'Enviar outro' : 'Enviar comprovante' }}
              </button>
              <input
                #entradaCategoria
                type="file"
                hidden
                accept="image/png,image/jpeg,image/webp,application/pdf"
                (change)="enviar($event, 'categoria')"
              />
            }
          </div>
        }

        @if (certificados().length) {
          <div class="painel">
            <h3>Certificados</h3>
            <ul class="certificados">
              @for (c of certificados(); track c.codigo) {
                <li>
                  <div>
                    <strong
                      >{{ c.tipo
                      }}{{ c.funcao && c.tipo !== 'Participante' ? ' · ' + c.funcao : '' }}</strong
                    >
                    <span class="secundario"
                      >{{ c.cargaHoraria }} · emitido em {{ c.emitidoEm | date: 'dd/MM/yyyy' }} ·
                      código {{ c.codigo }}</span
                    >
                  </div>
                  <button mat-flat-button (click)="baixar(c)" [disabled]="ocupado()">
                    <mat-icon>download</mat-icon> Baixar PDF
                  </button>
                </li>
              }
            </ul>
          </div>
        }

        <div class="rodape">
          @if (i.podeCancelar) {
            <button mat-button class="perigo" (click)="cancelar()">Cancelar inscrição</button>
            <span class="secundario"
              >Possível até {{ i.cancelavelAte | date: "dd/MM/yyyy 'às' HH:mm" }}</span
            >
          }
          <span class="espaco"></span>
          <button mat-button (click)="sair()">Consultar outra</button>
        </div>
      }
    </main>
  `,
  styleUrl: './publico.scss',
  styles: `
    .consulta {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .maiusculas {
      text-transform: uppercase;
    }
    .painel {
      margin-bottom: 16px;
    }
    .painel h2 {
      margin: 8px 0 4px;
    }
    .lista {
      margin: 0 0 12px;
      padding-left: 20px;
    }
    .rodape {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .espaco {
      flex: 1;
    }
    .perigo {
      color: var(--nx-error);
    }
    .certificados {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .certificados li {
      display: flex;
      gap: 8px 16px;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
    }
    .certificados li div {
      display: flex;
      flex-direction: column;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .st {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 999px;
      font: var(--mat-sys-label-medium);
      background: var(--nx-neutral-bg);
    }
    .st-CONFIRMADA {
      background: var(--nx-success-bg);
      color: var(--nx-success-text);
    }
    .st-PENDENTE_PAGAMENTO,
    .st-PENDENTE_APROVACAO {
      background: var(--nx-warning-bg);
      color: var(--nx-warning-text);
    }
    .st-CANCELADA,
    .st-RECUSADA {
      background: var(--nx-error-bg);
      color: var(--nx-error-text);
    }
  `,
})
export class MinhaInscricaoPagina {
  /** Query param opcional vindo da confirmacao. */
  readonly codigo = input<string>();

  private readonly service = inject(PublicoEventosService);
  private readonly certificadosService = inject(CertificadosService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeStatus = NOME_STATUS_INSCRICAO;
  protected readonly nomeComprovante = NOME_STATUS_COMPROVANTE;
  protected readonly nomePagamento = NOME_STATUS_PAGAMENTO;
  protected readonly inscricao = signal<MinhaInscricao | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly certificados = signal<CertificadoParticipante[]>([]);

  protected readonly form = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: Validators.required }),
    cpf: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, validadorCpf],
    }),
  });

  constructor() {
    effect(() => {
      const c = this.codigo();
      if (c) this.form.controls.codigo.setValue(c.toUpperCase());
    });
  }

  protected ativa(i: MinhaInscricao): boolean {
    return i.status !== 'CANCELADA' && i.status !== 'RECUSADA';
  }

  private chave(): { codigo: string; cpf: string } {
    const v = this.form.getRawValue();
    return { codigo: v.codigo.trim().toUpperCase(), cpf: somenteDigitos(v.cpf) };
  }

  private executar(req: Observable<MinhaInscricao>, mensagem?: string): void {
    this.ocupado.set(true);
    req.subscribe({
      next: (i) => {
        this.inscricao.set(i);
        this.ocupado.set(false);
        if (mensagem) this.notificacao.sucesso(mensagem);
        this.carregarCertificados(i);
      },
      error: () => this.ocupado.set(false),
    });
  }

  consultar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const k = this.chave();
    this.executar(this.service.consultar(k.codigo, k.cpf));
  }

  enviar(ev: Event, tipo: 'pagamento' | 'categoria'): void {
    const input = ev.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    if (arquivo.size > 5 * 1024 * 1024) {
      this.notificacao.aviso('O arquivo deve ter até 5 MB.');
      return;
    }
    const k = this.chave();
    this.executar(
      tipo === 'pagamento'
        ? this.service.enviarPagamento(k.codigo, k.cpf, arquivo)
        : this.service.enviarComprovante(k.codigo, k.cpf, arquivo),
      'Comprovante enviado. A equipe vai conferir.',
    );
  }

  cancelar(): void {
    const k = this.chave();
    confirmar(this.dialog, {
      titulo: 'Cancelar inscrição',
      mensagem: 'Sua vaga será liberada. Deseja mesmo cancelar?',
      confirmar: 'Cancelar inscrição',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ocupado.set(true);
          return this.service.cancelar(k.codigo, k.cpf);
        }),
      )
      .subscribe({
        next: (i) => {
          this.inscricao.set(i);
          this.ocupado.set(false);
          this.notificacao.sucesso('Inscrição cancelada.');
        },
        error: () => this.ocupado.set(false),
      });
  }

  private carregarCertificados(i: MinhaInscricao): void {
    this.certificados.set([]);
    if (i.status !== 'CONFIRMADA') return;
    const k = this.chave();
    this.certificadosService
      .doParticipante(k.codigo, k.cpf)
      .subscribe((l) => this.certificados.set(l));
  }

  baixar(c: CertificadoParticipante): void {
    const k = this.chave();
    this.ocupado.set(true);
    this.certificadosService.pdfDoParticipante(k.codigo, k.cpf, c.codigo).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `certificado-${c.codigo}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.ocupado.set(false);
      },
      error: () => this.ocupado.set(false),
    });
  }

  sair(): void {
    this.certificados.set([]);
    this.inscricao.set(null);
    this.form.reset();
  }
}
