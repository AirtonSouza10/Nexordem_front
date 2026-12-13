import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, Observable, switchMap } from 'rxjs';
import {
  ComissoesPosse,
  InscricaoEvento,
  NOME_FORMA_PAGAMENTO,
  NOME_ORIGEM,
  NOME_STATUS_COMPROVANTE,
  NOME_STATUS_INSCRICAO,
  NOME_STATUS_PAGAMENTO,
  Pagamento,
} from '../../core/models/inscricoes-evento.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { formatarCpf, formatarTelefone } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { MotivoDialog } from '../eventos/motivo-dialog';
import { InscricoesEventoService } from './inscricoes-evento.service';
import { PagamentoDialog } from './pagamento-dialog';

export interface DadosDetalhe {
  eventoId: number;
  inscricaoId: number;
  /** Evento encerrado/cancelado: so leitura. */
  somenteLeitura: boolean;
  /** Evento de termo de posse: mostra as comissoes da posse mesmo sem nenhuma escolhida. */
  termoPosse?: boolean;
}

/** Detalhe de uma inscricao: dados, valor, respostas, comprovante, pagamentos e acoes. */
@Component({
  selector: 'app-inscricao-detalhe-dialog',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  template: `
    @if (ocupado()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    @if (i(); as i) {
      <h2 mat-dialog-title>{{ i.nome }}</h2>
      <mat-dialog-content class="conteudo">
        <div class="topo">
          <span class="st-insc" [class]="'st-insc st-' + i.status">{{ nomeStatus[i.status] }}</span>
          <span class="secundario"
            >{{ i.codigo }} · {{ nomeOrigem[i.origem] }} ·
            {{ i.dataInscricao | date: 'dd/MM/yyyy HH:mm' }}</span
          >
        </div>
        @if (i.motivoCancelamento) {
          <p class="aviso">Motivo: {{ i.motivoCancelamento }}</p>
        }

        <section>
          <h3>Participante</h3>
          <dl>
            <dt>CPF</dt>
            <dd>{{ cpf(i.cpf) }}</dd>
            @if (i.oab) {
              <dt>OAB</dt>
              <dd>{{ i.oab }}</dd>
            }
            <dt>E-mail</dt>
            <dd>{{ i.email || '—' }}</dd>
            <dt>Telefone</dt>
            <dd>{{ i.telefone ? tel(i.telefone) : '—' }}</dd>
            <dt>Categoria</dt>
            <dd>{{ i.categoriaNome }}</dd>
          </dl>
          <a mat-button [routerLink]="['/pessoas', i.pessoaId]" mat-dialog-close>
            <mat-icon>person</mat-icon> Ver ficha da pessoa
          </a>
        </section>

        <section>
          <h3>Valor</h3>
          <div class="valores">
            <span>{{ i.loteNome ? i.loteNome : 'Valor base' }}</span><span>{{
              i.valorBase | currency: 'BRL'
            }}</span>
            @for (d of i.descontos; track d.regraId) {
              <span class="secundario">{{ d.nome }}</span><span class="secundario"
                >− {{ d.valorDesconto | currency: 'BRL' }}</span
              >
            }
            <strong>Total</strong
            ><strong>{{ i.isento ? 'Isento' : (i.valorFinal | currency: 'BRL') }}</strong>
          </div>
          @if (i.cupomInformado) {
            <p class="secundario">Cupom informado: {{ i.cupomInformado }}</p>
          }
        </section>

        @if (i.exigeComprovante) {
          <section>
            <h3>Comprovante de categoria</h3>
            <p>
              @if (i.comprovanteStatus) {
                <span
                  class="chip"
                  [class.ok]="i.comprovanteStatus === 'APROVADO'"
                  [class.alerta]="i.comprovanteStatus === 'PENDENTE'"
                  [class.perigo]="i.comprovanteStatus === 'RECUSADO'"
                  >{{ nomeComprovante[i.comprovanteStatus] }}</span
                >
              } @else {
                <span class="chip alerta">Ainda não enviado</span>
              }
              @if (i.comprovanteObservacao) {
                <span class="secundario"> {{ i.comprovanteObservacao }}</span>
              }
            </p>
            <div class="botoes">
              @if (i.temComprovante) {
                <button mat-stroked-button (click)="verComprovante()">
                  <mat-icon>visibility</mat-icon> Ver
                </button>
              }
              @if (podeAgir() && ativa()) {
                @if (i.comprovanteStatus !== 'APROVADO') {
                  <button mat-flat-button (click)="aprovarComprovante()">
                    <mat-icon>check</mat-icon> Aprovar
                  </button>
                  @if (i.temComprovante) {
                    <button mat-stroked-button (click)="recusarComprovante()">
                      <mat-icon>close</mat-icon> Recusar
                    </button>
                  }
                  <button mat-button (click)="entrada.click()">
                    <mat-icon>upload</mat-icon> Anexar
                  </button>
                  <input
                    #entrada
                    type="file"
                    hidden
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    (change)="anexar($event)"
                  />
                }
              }
            </div>
          </section>
        }

        @if (comissoes(); as c) {
          @if (dados.termoPosse || c.selecionadas.length) {
            <section aria-labelledby="titulo-posse">
              <h3 id="titulo-posse">Comissões da posse</h3>
              <p class="secundario">
                Um termo de posse para cada comissão. Termos já emitidos não mudam.
              </p>
              <ul class="comissoes">
                @for (x of c.selecionadas; track x.comissaoId) {
                  <li>
                    <div class="corpo">
                      <strong>{{ x.nome }}</strong>
                      <span class="secundario">{{
                        x.vinculoAprovado ? (x.cargo ?? 'membro(a)') : 'Sem vínculo aprovado'
                      }}</span>
                    </div>
                    @if (podeAgir()) {
                      <button
                        mat-icon-button
                        type="button"
                        (click)="removerComissao(x.comissaoId)"
                        [disabled]="ocupado()"
                        matTooltip="Tirar a comissão"
                        [attr.aria-label]="'Tirar a comissão ' + x.nome"
                      >
                        <mat-icon>close</mat-icon>
                      </button>
                    }
                  </li>
                } @empty {
                  <li class="secundario pendente">
                    Nenhuma comissão escolhida: o termo desta pessoa não é emitido.
                  </li>
                }
              </ul>
              @if (podeAgir() && disponiveis().length) {
                <mat-form-field
                  appearance="outline"
                  subscriptSizing="dynamic"
                  class="nova-comissao"
                >
                  <mat-label>Acrescentar comissão</mat-label>
                  <mat-select
                    [value]="null"
                    (valueChange)="adicionarComissao($event)"
                    [disabled]="ocupado()"
                  >
                    @for (o of disponiveis(); track o.comissaoId) {
                      <mat-option [value]="o.comissaoId"
                        >{{ o.nome
                        }}{{
                          o.vinculoAprovado ? ' · ' + (o.cargo ?? 'membro(a)') : ''
                        }}</mat-option
                      >
                    }
                  </mat-select>
                </mat-form-field>
              }
            </section>
          }
        }

        @if (!i.isento || i.pagamentos.length) {
          <section>
            <div class="titulo-secao">
              <h3>Pagamentos</h3>
              @if (podeAgir() && ativa() && i.status !== 'LISTA_ESPERA' && i.valorFinal > 0) {
                <button mat-stroked-button (click)="registrarPagamento()">
                  <mat-icon>add</mat-icon> Registrar
                </button>
              }
            </div>
            <ul class="pagamentos">
              @for (p of i.pagamentos; track p.id) {
                <li>
                  <div class="corpo">
                    <strong>{{ p.valor | currency: 'BRL' }} · {{ nomeForma[p.forma] }}</strong>
                    <span class="secundario">
                      {{ p.criadoEm | date: 'dd/MM/yyyy HH:mm' }}
                      {{ p.enviadoPeloParticipante ? '· enviado pelo participante' : '' }}
                      {{ p.confirmadoPorNome ? '· por ' + p.confirmadoPorNome : '' }}
                    </span>
                    @if (p.observacao) {
                      <span class="secundario">{{ p.observacao }}</span>
                    }
                  </div>
                  <span
                    class="chip"
                    [class.ok]="p.status === 'CONFIRMADO'"
                    [class.alerta]="p.status === 'PENDENTE'"
                    [class.perigo]="p.status === 'ESTORNADO' || p.status === 'CANCELADO'"
                    >{{ nomePagamento[p.status] }}</span
                  >
                  <div class="botoes">
                    @if (p.temComprovante) {
                      <button
                        mat-icon-button
                        aria-label="Ver comprovante"
                        (click)="verPagamento(p)"
                      >
                        <mat-icon>receipt_long</mat-icon>
                      </button>
                    }
                    @if (podeAgir()) {
                      @if (p.status === 'PENDENTE') {
                        <button mat-flat-button (click)="pagamento(p, 'confirmar')">
                          Confirmar
                        </button>
                        <button mat-button (click)="pagamento(p, 'recusar')">Recusar</button>
                      }
                      @if (p.status === 'CONFIRMADO') {
                        <button mat-button (click)="pagamento(p, 'estornar')">Estornar</button>
                      }
                    }
                  </div>
                </li>
              } @empty {
                <li class="secundario">Nenhum pagamento registrado.</li>
              }
            </ul>
          </section>
        }

        @if (i.respostas.length) {
          <section>
            <h3>Respostas do formulário</h3>
            <dl>
              @for (r of i.respostas; track r.perguntaId) {
                <dt>{{ r.pergunta }}</dt>
                <dd>{{ r.resposta }}</dd>
              }
            </dl>
          </section>
        }

        @if (i.aceiteLgpd) {
          <p class="secundario">
            Aceitou o uso dos dados (LGPD) em {{ i.dataAceite | date: 'dd/MM/yyyy HH:mm' }}.
          </p>
        }
      </mat-dialog-content>
      <mat-dialog-actions>
        @if (podeAgir() && ativa()) {
          @if (i.status === 'LISTA_ESPERA') {
            <button mat-button (click)="promover()">
              <mat-icon>upgrade</mat-icon> Tirar da lista
            </button>
          }
          <button mat-button class="texto-perigo" (click)="encerrar('cancelar')">
            Cancelar inscrição
          </button>
          <button mat-button class="texto-perigo" (click)="encerrar('recusar')">Recusar</button>
        }
        <span class="espaco"></span>
        <button mat-flat-button [mat-dialog-close]="alterado()">Fechar</button>
      </mat-dialog-actions>
    } @else {
      <mat-dialog-content
        ><mat-progress-bar mode="indeterminate" aria-label="Carregando"
      /></mat-dialog-content>
    }
  `,
  styleUrl: './inscricoes-evento.scss',
  styles: `
    .conteudo {
      width: min(640px, 86vw);
      overflow-wrap: anywhere;
    }
    .topo {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    section {
      margin-top: 16px;
    }
    h3 {
      font: var(--mat-sys-title-small);
      color: var(--nx-primary);
      margin: 0 0 8px;
    }
    dl {
      display: grid;
      grid-template-columns: minmax(90px, max-content) 1fr;
      gap: 4px 12px;
      margin: 0;
    }
    dt {
      color: var(--nx-text-muted);
    }
    dd {
      margin: 0;
    }
    .valores {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 4px 12px;
      max-width: 420px;
    }
    .titulo-secao {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .botoes {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
    }
    .pagamentos {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pagamentos li {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      padding: 8px 12px;
      border: 1px solid var(--nx-border);
      border-radius: 12px;
    }
    .pagamentos .corpo {
      display: flex;
      flex-direction: column;
      flex: 1 1 220px;
      min-width: 0;
    }
    .comissoes {
      list-style: none;
      margin: 0 0 8px;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .comissoes li {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px 6px 12px;
      border: 1px solid var(--nx-border);
      border-radius: 12px;
    }
    .comissoes li.pendente {
      border-style: dashed;
      padding: 10px 12px;
    }
    .comissoes .corpo {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .nova-comissao {
      width: min(420px, 100%);
    }
    .aviso {
      color: var(--nx-error);
      margin: 8px 0 0;
    }
    .espaco {
      flex: 1;
    }
    .texto-perigo {
      color: var(--nx-error);
    }
    mat-dialog-actions {
      flex-wrap: wrap;
    }
  `,
})
export class InscricaoDetalheDialog {
  protected readonly dados = inject<DadosDetalhe>(MAT_DIALOG_DATA);
  private readonly service = inject(InscricoesEventoService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeStatus = NOME_STATUS_INSCRICAO;
  protected readonly nomeOrigem = NOME_ORIGEM;
  protected readonly nomeComprovante = NOME_STATUS_COMPROVANTE;
  protected readonly nomePagamento = NOME_STATUS_PAGAMENTO;
  protected readonly nomeForma = NOME_FORMA_PAGAMENTO;
  protected readonly cpf = formatarCpf;
  protected readonly tel = formatarTelefone;

  protected readonly i = signal<InscricaoEvento | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly alterado = signal(false);
  protected readonly podeAgir = computed(() => !this.dados.somenteLeitura);
  protected readonly ativa = computed(() => {
    const s = this.i()?.status;
    return !!s && s !== 'CANCELADA' && s !== 'RECUSADA';
  });

  protected readonly comissoes = signal<ComissoesPosse | null>(null);
  /** Comissoes que ainda podem ser acrescentadas (as com vinculo aprovado primeiro). */
  protected readonly disponiveis = computed(() => {
    const c = this.comissoes();
    if (!c) return [];
    const ja = new Set(c.selecionadas.map((x) => x.comissaoId));
    return c.opcoes
      .filter((o) => !ja.has(o.comissaoId))
      .sort((a, b) => Number(b.vinculoAprovado) - Number(a.vinculoAprovado));
  });

  constructor() {
    this.service
      .buscar(this.dados.eventoId, this.dados.inscricaoId)
      .subscribe((i) => this.i.set(i));
    this.service
      .comissoesPosse(this.dados.eventoId, this.dados.inscricaoId)
      .subscribe((c) => this.comissoes.set(c));
  }

  protected adicionarComissao(comissaoId: number | null): void {
    if (comissaoId == null) return;
    this.alterarComissoes(
      this.service.adicionarComissaoPosse(this.dados.eventoId, this.dados.inscricaoId, comissaoId),
      'Comissão acrescentada.',
    );
  }

  protected removerComissao(comissaoId: number): void {
    this.alterarComissoes(
      this.service.removerComissaoPosse(this.dados.eventoId, this.dados.inscricaoId, comissaoId),
      'Comissão retirada.',
    );
  }

  private alterarComissoes(req: Observable<ComissoesPosse>, mensagem: string): void {
    this.ocupado.set(true);
    req.subscribe({
      next: (c) => {
        this.comissoes.set(c);
        this.alterado.set(true);
        this.ocupado.set(false);
        this.notificacao.sucesso(mensagem);
      },
      error: () => this.ocupado.set(false),
    });
  }

  private executar(req: Observable<InscricaoEvento>, mensagem: string): void {
    this.ocupado.set(true);
    req.subscribe({
      next: (i) => {
        this.i.set(i);
        this.alterado.set(true);
        this.ocupado.set(false);
        this.notificacao.sucesso(mensagem);
      },
      error: () => this.ocupado.set(false),
    });
  }

  private motivo(titulo: string, mensagem: string, botao: string): Observable<string> {
    return this.dialog
      .open(MotivoDialog, { data: { titulo, mensagem, confirmar: botao } })
      .afterClosed()
      .pipe(filter((m): m is string => !!m));
  }

  aprovarComprovante(): void {
    const i = this.i()!;
    this.executar(
      this.service.acao(i.eventoId, i.id, 'comprovante/aprovar'),
      'Comprovante aprovado.',
    );
  }

  recusarComprovante(): void {
    const i = this.i()!;
    this.motivo(
      'Recusar comprovante',
      'O participante verá o motivo e poderá enviar outro.',
      'Recusar',
    ).subscribe((m) =>
      this.executar(
        this.service.acao(i.eventoId, i.id, 'comprovante/recusar', m),
        'Comprovante recusado.',
      ),
    );
  }

  anexar(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    const i = this.i()!;
    if (arquivo)
      this.executar(
        this.service.anexarComprovante(i.eventoId, i.id, arquivo),
        'Comprovante anexado.',
      );
  }

  verComprovante(): void {
    const i = this.i()!;
    this.service.abrirComprovante(i.eventoId, i.id);
  }

  verPagamento(p: Pagamento): void {
    const i = this.i()!;
    this.service.abrirComprovantePagamento(i.eventoId, i.id, p.id);
  }

  registrarPagamento(): void {
    this.dialog
      .open(PagamentoDialog, { data: this.i() })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe((i: InscricaoEvento) => {
        this.i.set(i);
        this.alterado.set(true);
      });
  }

  pagamento(p: Pagamento, acao: 'confirmar' | 'recusar' | 'estornar'): void {
    const i = this.i()!;
    if (acao === 'confirmar') {
      this.executar(
        this.service.acaoPagamento(i.eventoId, i.id, p.id, 'confirmar'),
        'Pagamento confirmado.',
      );
    } else if (acao === 'recusar') {
      this.motivo(
        'Recusar pagamento',
        'O comprovante enviado não confere? Diga o motivo.',
        'Recusar',
      ).subscribe((m) =>
        this.executar(
          this.service.acaoPagamento(i.eventoId, i.id, p.id, 'recusar', m),
          'Pagamento recusado.',
        ),
      );
    } else {
      this.motivo(
        'Estornar pagamento',
        'A inscrição volta a aguardar pagamento.',
        'Estornar',
      ).subscribe((m) =>
        this.executar(
          this.service.acaoPagamento(i.eventoId, i.id, p.id, 'estornar', m),
          'Pagamento estornado.',
        ),
      );
    }
  }

  promover(): void {
    const i = this.i()!;
    confirmar(this.dialog, {
      titulo: 'Tirar da lista de espera',
      mensagem: 'A inscrição sai da lista mesmo que as vagas estejam ocupadas. Continuar?',
      confirmar: 'Tirar da lista',
    })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ocupado.set(true);
          return this.service.acao(i.eventoId, i.id, 'promover');
        }),
      )
      .subscribe({
        next: (n) => {
          this.i.set(n);
          this.alterado.set(true);
          this.ocupado.set(false);
          this.notificacao.sucesso('Inscrição saiu da lista de espera.');
        },
        error: () => this.ocupado.set(false),
      });
  }

  encerrar(acao: 'cancelar' | 'recusar'): void {
    const i = this.i()!;
    const titulo = acao === 'cancelar' ? 'Cancelar inscrição' : 'Recusar inscrição';
    this.motivo(
      titulo,
      `${i.nome} (${i.codigo}). A vaga é liberada para a lista de espera.`,
      titulo,
    ).subscribe((m) =>
      this.executar(
        this.service.acao(i.eventoId, i.id, acao, m),
        acao === 'cancelar' ? 'Inscrição cancelada.' : 'Inscrição recusada.',
      ),
    );
  }
}
