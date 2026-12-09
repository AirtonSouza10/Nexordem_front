import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, switchMap } from 'rxjs';
import { NOME_CARGO, TipoPessoaInfo } from '../../core/models/comissoes.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { TipoPessoaFormDialog } from './tipo-pessoa-form-dialog';
import { TiposPessoaService } from './tipos-pessoa.service';
import { EmptyState, PageHeader, StatusBadge } from '../../shared/ui';

/** Cadastro dos tipos de pessoa (Advogado, Estudante, Ouvinte e outros que forem necessarios). */
@Component({
  selector: 'app-tipos-pessoa-lista',
  imports: [
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    PageHeader,
    StatusBadge,
    EmptyState,
  ],
  templateUrl: './tipos-pessoa-lista.html',
  styleUrl: '../../shared/lista.scss',
})
export class TiposPessoaLista {
  protected readonly service = inject(TiposPessoaService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly nomeCargo = NOME_CARGO;
  protected readonly colunas = [
    'nome',
    'cargoPadrao',
    'permiteDiretoria',
    'publico',
    'pessoas',
    'ativo',
    'acoes',
  ];

  constructor() {
    this.service.carregar(true);
  }

  abrirFormulario(tipo?: TipoPessoaInfo): void {
    this.dialog.open(TipoPessoaFormDialog, { data: tipo ?? null, autoFocus: 'first-tabbable' });
  }

  alternarStatus(t: TipoPessoaInfo): void {
    const inativar = t.ativo;
    confirmar(this.dialog, {
      titulo: inativar ? 'Inativar tipo' : 'Reativar tipo',
      mensagem: inativar
        ? `Deseja inativar "${t.nome}"? Não poderá ser usado em novos cadastros; quem já tem este tipo continua igual.`
        : `Deseja reativar "${t.nome}"?`,
      confirmar: inativar ? 'Inativar' : 'Reativar',
      perigo: inativar,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatus(t.id, !t.ativo)),
      )
      .subscribe(() => this.notificacao.sucesso(inativar ? 'Tipo inativado.' : 'Tipo reativado.'));
  }
}
