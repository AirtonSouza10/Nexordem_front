import { DatePipe } from '@angular/common';
import { Component, inject, input, signal, effect } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import {
  NOME_CARGO,
  NOME_STATUS_CONTATO,
  NOME_STATUS_VINCULO,
  Pessoa,
  PessoaVinculo,
} from '../../core/models/comissoes.models';
import { AuthService } from '../../core/auth/auth.service';
import { confirmar } from '../../shared/confirmacao-dialog';
import { formatarTelefone } from '../../shared/formatos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { PessoaFormDialog } from './pessoa-form-dialog';
import { PessoasService } from './pessoas.service';
import { TiposPessoaService } from '../tipos-pessoa/tipos-pessoa.service';
import { StatusBadge } from '../../shared/ui';

@Component({
  selector: 'app-pessoa-ficha',
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatTooltipModule,
    StatusBadge,
  ],
  templateUrl: './pessoa-ficha.html',
  styleUrls: ['../../shared/lista.scss', '../../shared/detalhe.scss', './pessoa-ficha.scss'],
})
export class PessoaFicha {
  readonly id = input.required<string>();

  private readonly service = inject(PessoasService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  protected readonly tipos = inject(TiposPessoaService);
  protected readonly admin = inject(AuthService).temPerfil('SUPER_ADMIN');
  protected readonly nomeCargo = NOME_CARGO;
  protected readonly nomeContato = NOME_STATUS_CONTATO;
  protected readonly nomeStatus = NOME_STATUS_VINCULO;
  protected readonly telefone = formatarTelefone;
  protected readonly colunas = ['comissao', 'unidade', 'cargo', 'status', 'contato', 'data'];

  protected readonly pessoa = signal<Pessoa | null>(null);
  protected readonly vinculos = signal<PessoaVinculo[]>([]);

  constructor() {
    effect(() => this.carregar(Number(this.id())));
  }

  carregar(id: number): void {
    this.service.buscar(id).subscribe((p) => this.pessoa.set(p));
    this.service.vinculos(id).subscribe((v) => this.vinculos.set(v));
  }

  editar(): void {
    this.dialog
      .open(PessoaFormDialog, { data: { pessoa: this.pessoa() } })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.carregar(this.pessoa()!.id));
  }

  alternarStatus(): void {
    const p = this.pessoa()!;
    confirmar(this.dialog, {
      titulo: p.ativo ? 'Inativar cadastro' : 'Reativar cadastro',
      mensagem: p.ativo
        ? `Deseja inativar o cadastro de "${p.nomeCompleto}"? A pessoa precisa ter sido removida das comissões antes.`
        : `Deseja reativar o cadastro de "${p.nomeCompleto}"?`,
      confirmar: p.ativo ? 'Inativar' : 'Reativar',
      perigo: p.ativo,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatus(p.id, !p.ativo)),
      )
      .subscribe((atualizada) => {
        this.pessoa.set(atualizada);
        this.notificacao.sucesso(atualizada.ativo ? 'Cadastro reativado.' : 'Cadastro inativado.');
      });
  }
}
