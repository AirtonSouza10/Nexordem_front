import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import {
  Cargo,
  CARGOS_DIRETORIA,
  Comissao,
  NOME_CARGO,
  NOME_STATUS_CONTATO,
  NOME_STATUS_DIRETORIA,
  StatusDiretoria,
  Vinculo,
} from '../../core/models/comissoes.models';
import { AuthService } from '../../core/auth/auth.service';
import { confirmar } from '../../shared/confirmacao-dialog';
import { formatarTelefone } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { ComissaoFormDialog } from './comissao-form-dialog';
import { ComissoesService } from './comissoes.service';
import { IntegranteDialog } from './integrante-dialog';
import { InscricoesService } from '../inscricoes/inscricoes.service';
import { DadosDecisao, DecisaoDialog, ResultadoDecisao } from '../inscricoes/decisao-dialog';
import { StatusBadge } from '../../shared/ui';

@Component({
  selector: 'app-comissao-detalhe',
  imports: [
    RouterLink,
    DatePipe,
    NgTemplateOutlet,
    MatTabsModule,
    MatTableModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule,
    StatusBadge,
  ],
  templateUrl: './comissao-detalhe.html',
  styleUrls: ['../../shared/lista.scss', '../../shared/detalhe.scss', './comissao-detalhe.scss'],
})
export class ComissaoDetalhe {
  readonly id = input.required<string>();

  private readonly service = inject(ComissoesService);
  private readonly inscricoes = inject(InscricoesService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeCargo = NOME_CARGO;
  protected readonly admin = inject(AuthService).temPerfil('SUPER_ADMIN');
  protected readonly nomeContato = NOME_STATUS_CONTATO;
  protected readonly nomeStatusDiretoria = NOME_STATUS_DIRETORIA;
  protected readonly cargosDiretoria = CARGOS_DIRETORIA;
  protected readonly telefone = formatarTelefone;
  protected readonly colunas = ['nome', 'documento', 'contato', 'statusContato', 'acoes'];
  protected readonly colunasEstudantes = [
    'nome',
    'cargo',
    'documento',
    'contato',
    'statusContato',
    'acoes',
  ];
  protected readonly colunasPendentes = [
    'nome',
    'cargo',
    'documento',
    'contato',
    'data',
    'origem',
    'decisao',
  ];

  protected readonly comissao = signal<Comissao | null>(null);
  protected readonly vinculos = signal<Vinculo[]>([]);

  protected readonly aprovados = computed(() =>
    this.vinculos().filter((v) => v.status === 'APROVADO'),
  );
  protected readonly diretoria = computed(() => {
    const mapa = new Map<Cargo, Vinculo>();
    this.aprovados()
      .filter((v) => CARGOS_DIRETORIA.includes(v.cargo))
      .forEach((v) => mapa.set(v.cargo, v));
    return mapa;
  });
  protected readonly membros = computed(() => this.aprovados().filter((v) => v.cargo === 'MEMBRO'));
  protected readonly estudantes = computed(() =>
    this.aprovados().filter((v) => v.cargo === 'ESTUDANTE' || v.cargo === 'OUVINTE'),
  );
  protected readonly pendentes = computed(() =>
    this.vinculos().filter((v) => v.status === 'PENDENTE'),
  );

  constructor() {
    effect(() => this.carregar(Number(this.id())));
  }

  carregar(id = this.comissao()?.id ?? Number(this.id())): void {
    this.service.buscar(id).subscribe((c) => this.comissao.set(c));
    this.service.vinculos(id, {}).subscribe((p) => this.vinculos.set(p.content));
  }

  documento(v: Vinculo): string {
    return (
      [v.oabNumero ? `OAB ${v.oabNumero}/${v.oabUf}` : null, v.cpfMascarado]
        .filter(Boolean)
        .join(' · ') || '—'
    );
  }

  adicionar(cargoSugerido?: Cargo): void {
    this.abrirIntegrante({ cargoSugerido });
  }

  editarIntegrante(v: Vinculo): void {
    this.abrirIntegrante({ vinculo: v });
  }

  private abrirIntegrante(extra: { vinculo?: Vinculo; cargoSugerido?: Cargo }): void {
    this.dialog
      .open(IntegranteDialog, {
        data: {
          comissao: this.comissao()!,
          cargosOcupados: [...this.diretoria().keys()],
          ...extra,
        },
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  remover(v: Vinculo): void {
    confirmar(this.dialog, {
      titulo: 'Remover integrante',
      mensagem: `Remover ${v.pessoaNome} (${this.nomeCargo[v.cargo]}) desta comissão? O cadastro da pessoa continua existindo.`,
      confirmar: 'Remover',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.removerVinculo(v.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Integrante removido.');
        this.carregar();
      });
  }

  aprovar(v: Vinculo): void {
    this.inscricoes.aprovar(v.id).subscribe(() => {
      this.notificacao.sucesso(`${v.pessoaNome} aprovado(a).`);
      this.carregar();
    });
  }

  rejeitar(v: Vinculo): void {
    this.dialog
      .open<DecisaoDialog, DadosDecisao, ResultadoDecisao>(DecisaoDialog, {
        data: {
          acao: 'rejeitar',
          titulo: 'Rejeitar inscrição',
          descricao: `Rejeitar a inscrição de ${v.pessoaNome}?`,
        },
      })
      .afterClosed()
      .pipe(
        filter((r): r is ResultadoDecisao => !!r),
        switchMap((r) => this.inscricoes.rejeitar(v.id, r.motivo ?? null)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Inscrição rejeitada.');
        this.carregar();
      });
  }

  editarComissao(): void {
    const c = this.comissao()!;
    this.dialog
      .open(ComissaoFormDialog, {
        data: { unidadeId: c.unidadeId, unidadeNome: c.unidadeNome, comissao: c },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar());
  }

  definirStatus(automatico: boolean, status?: StatusDiretoria): void {
    this.service.alterarStatusDiretoria(this.comissao()!.id, automatico, status).subscribe((c) => {
      this.comissao.set(c);
      this.notificacao.sucesso('Status da diretoria atualizado.');
    });
  }

  alternarAtivo(): void {
    const c = this.comissao()!;
    confirmar(this.dialog, {
      titulo: c.ativo ? 'Inativar comissão' : 'Reativar comissão',
      mensagem: c.ativo
        ? `Inativar "${c.nome}"? Ela não receberá novos integrantes.`
        : `Reativar "${c.nome}"?`,
      confirmar: c.ativo ? 'Inativar' : 'Reativar',
      perigo: c.ativo,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatus(c.id, !c.ativo)),
      )
      .subscribe((atual) => {
        this.comissao.set(atual);
        this.notificacao.sucesso(atual.ativo ? 'Comissão reativada.' : 'Comissão inativada.');
      });
  }
}
