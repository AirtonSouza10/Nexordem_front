import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, switchMap } from 'rxjs';
import { CategoriaParticipante } from '../../core/models/eventos.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { CategoriaDialog } from './categoria-dialog';
import { PrecosService } from './precos.service';

/** Categorias de participante dos eventos (advogado, estudante...). Cadastro do administrador geral. */
@Component({
  selector: 'app-categorias-lista',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="cabecalho">
      <h1>Categorias de participante</h1>
      <button mat-flat-button (click)="abrir()"><mat-icon>add</mat-icon> Nova categoria</button>
    </div>
    <p class="ajuda">
      O participante escolhe a categoria ao se inscrever num evento. Os descontos por categoria usam
      esta lista.
    </p>
    <ul class="cartoes" style="margin-top: 12px">
      @for (c of service.categorias(); track c.id) {
        <li class="cartao" [class.inativo]="!c.ativo">
          <div class="corpo">
            <strong>{{ c.nome }}</strong>
            @if (c.descricao) {
              <span class="secundario">{{ c.descricao }}</span>
            }
            <div class="chips">
              <span class="chip apagado">{{ c.codigo }}</span>
              @if (c.exigeComprovante) {
                <span class="chip destaque">Exige comprovante</span>
              }
              @if (!c.ativo) {
                <span class="chip apagado">Inativa</span>
              }
            </div>
          </div>
          <div class="acoes">
            <button mat-icon-button matTooltip="Editar" aria-label="Editar" (click)="abrir(c)">
              <mat-icon>edit</mat-icon>
            </button>
            <button
              mat-icon-button
              [matTooltip]="c.ativo ? 'Inativar' : 'Reativar'"
              [attr.aria-label]="c.ativo ? 'Inativar' : 'Reativar'"
              (click)="alternar(c)"
            >
              <mat-icon>{{ c.ativo ? 'block' : 'settings_backup_restore' }}</mat-icon>
            </button>
          </div>
        </li>
      } @empty {
        <li class="vazio">Nenhuma categoria cadastrada.</li>
      }
    </ul>
  `,
  styleUrl: './precos.scss',
})
export class CategoriasLista {
  protected readonly service = inject(PrecosService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);

  constructor() {
    this.service.carregarCategorias(true);
  }

  abrir(c?: CategoriaParticipante): void {
    this.dialog.open(CategoriaDialog, { data: c ?? null, autoFocus: 'first-tabbable' });
  }

  alternar(c: CategoriaParticipante): void {
    const inativar = c.ativo;
    confirmar(this.dialog, {
      titulo: inativar ? 'Inativar categoria' : 'Reativar categoria',
      mensagem: inativar
        ? `Inativar "${c.nome}"? Ela some das novas inscrições; inscrições e descontos já feitos continuam iguais.`
        : `Reativar "${c.nome}"?`,
      confirmar: inativar ? 'Inativar' : 'Reativar',
      perigo: inativar,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.alterarStatusCategoria(c.id, !c.ativo)),
      )
      .subscribe(() =>
        this.notificacao.sucesso(inativar ? 'Categoria inativada.' : 'Categoria reativada.'),
      );
  }
}
