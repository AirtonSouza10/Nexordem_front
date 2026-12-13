import { DatePipe } from '@angular/common';
import { Component, inject, input, numberAttribute, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { NotificacaoService } from '../../shared/notificacao.service';
import { confirmar, EmptyState, StatusBadge } from '../../shared/ui';
import { EmpresaFormDialog } from './empresa-form-dialog';
import { AdministradorDialog, NovoAdministrador, Vigencia, VigenciaDialog } from './master-dialogs';
import {
  AdministradorEmpresa,
  EmpresaMaster,
  formatarCnpj,
  LiberacaoSistema,
} from './master.models';
import { MasterService } from './master.service';

/** Detalhe de uma empresa: dados, sistemas liberados e administradores. */
@Component({
  selector: 'app-empresa-detalhe',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    StatusBadge,
    EmptyState,
  ],
  template: `
    <a class="voltar" routerLink="/master/empresas">
      <mat-icon aria-hidden="true">arrow_back</mat-icon> Empresas
    </a>

    @if (empresa(); as e) {
      <section class="cabecalho-detalhe" aria-labelledby="titulo-empresa">
        <div class="cabecalho">
          <div class="titulos">
            <h1 id="titulo-empresa">{{ e.nomeExibicao }}</h1>
            <p class="sub">
              {{ e.nome }} · {{ e.slug }}{{ e.cnpj ? ' · CNPJ ' + cnpj(e.cnpj) : '' }}
            </p>
            <div class="numeros">
              <app-status-badge
                [status]="e.situacao === 'ATIVA' ? 'ATIVO' : 'CANCELADO'"
                [rotulo]="e.situacao === 'ATIVA' ? 'Ativa' : 'Suspensa'"
              />
              <span>{{ e.usuarios }} {{ e.usuarios === 1 ? 'usuário' : 'usuários' }}</span>
              <span>{{ e.unidades }} {{ e.unidades === 1 ? 'unidade' : 'unidades' }}</span>
              <span>Cliente desde {{ e.criadoEm | date: 'dd/MM/yyyy' }}</span>
            </div>
          </div>
          <div class="acoes-topo">
            <button mat-stroked-button type="button" (click)="editar(e)">
              <mat-icon>edit</mat-icon> Editar
            </button>
            @if (e.situacao === 'ATIVA') {
              <button mat-stroked-button type="button" class="perigo" (click)="suspender(e)">
                <mat-icon>block</mat-icon> Suspender
              </button>
            } @else {
              <button mat-flat-button type="button" (click)="reativar(e)">
                <mat-icon>check_circle</mat-icon> Reativar
              </button>
            }
          </div>
        </div>
      </section>

      <section class="bloco" aria-labelledby="titulo-sistemas">
        <header>
          <h2 id="titulo-sistemas">Sistemas</h2>
          <p>Retirar um sistema só bloqueia o acesso. Os dados da empresa continuam guardados.</p>
        </header>
        <ul class="sistemas">
          @for (s of e.sistemas; track s.codigo) {
            <li>
              <span class="icone" [style.background]="s.cor" aria-hidden="true">
                <mat-icon>{{ s.icone }}</mat-icon>
              </span>
              <div class="info">
                <strong>{{ s.nome }}</strong>
                <span class="sub">{{ descreverLiberacao(s) }}</span>
              </div>
              @if (s.liberado && s.situacao === 'ATIVA') {
                <app-status-badge
                  [status]="s.vigente ? 'ATIVO' : 'PENDENTE'"
                  [rotulo]="s.vigente ? 'Liberado' : 'Fora da vigência'"
                />
                <button
                  mat-icon-button
                  type="button"
                  [matMenuTriggerFor]="menuSistema"
                  [attr.aria-label]="'Ações de ' + s.nome"
                >
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menuSistema="matMenu">
                  <button mat-menu-item type="button" (click)="liberar(e, s)">
                    <mat-icon>event</mat-icon> Alterar vigência
                  </button>
                  <button mat-menu-item type="button" (click)="retirar(e, s)">
                    <mat-icon>lock</mat-icon> Retirar acesso
                  </button>
                </mat-menu>
              } @else {
                <app-status-badge
                  [status]="s.liberado ? 'CANCELADO' : 'INATIVO'"
                  [rotulo]="s.liberado ? 'Retirado' : 'Não liberado'"
                />
                <button mat-stroked-button type="button" (click)="liberar(e, s)">Liberar</button>
              }
            </li>
          }
        </ul>
      </section>

      <section class="bloco" aria-labelledby="titulo-admins">
        <header class="com-acao">
          <div>
            <h2 id="titulo-admins">Administradores da empresa</h2>
            <p>Gerenciam os usuários e os cadastros da empresa em todos os sistemas liberados.</p>
          </div>
          <button mat-flat-button type="button" (click)="novoAdministrador(e)">
            <mat-icon>person_add</mat-icon> Novo administrador
          </button>
        </header>
        @if (e.administradores.length) {
          <ul class="admins">
            @for (a of e.administradores; track a.id) {
              <li [class.inativo]="!a.ativo">
                <div class="info">
                  <strong>{{ a.nome }}</strong>
                  <span class="sub">{{ a.email }}</span>
                </div>
                <app-status-badge
                  [status]="a.ativo ? 'ATIVO' : 'CANCELADO'"
                  [rotulo]="a.ativo ? 'Ativo' : 'Desativado'"
                />
                <button
                  mat-icon-button
                  type="button"
                  [matMenuTriggerFor]="menuAdmin"
                  [attr.aria-label]="'Ações de ' + a.nome"
                >
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menuAdmin="matMenu">
                  <button mat-menu-item type="button" (click)="redefinirSenha(e, a)">
                    <mat-icon>key</mat-icon> Redefinir senha
                  </button>
                  @if (a.ativo) {
                    <button mat-menu-item type="button" (click)="alterarAdministrador(e, a, false)">
                      <mat-icon>person_off</mat-icon> Desativar
                    </button>
                  } @else {
                    <button mat-menu-item type="button" (click)="alterarAdministrador(e, a, true)">
                      <mat-icon>person</mat-icon> Reativar
                    </button>
                  }
                </mat-menu>
              </li>
            }
          </ul>
        } @else {
          <app-empty-state
            compacto
            icone="admin_panel_settings"
            titulo="Nenhum administrador ainda"
            descricao="Crie o primeiro administrador para a empresa começar a usar os sistemas."
          />
        }
      </section>
    }
  `,
  styleUrls: ['../../shared/detalhe.scss'],
  styles: `
    .sub {
      color: var(--nx-text-muted);
      font-size: var(--nx-text-sm);
    }
    p.sub {
      margin: var(--nx-space-1) 0 var(--nx-space-3);
    }
    .numeros {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--nx-space-2) var(--nx-space-4);
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .acoes-topo {
      display: flex;
      flex-wrap: wrap;
      gap: var(--nx-space-2);
    }
    button.perigo {
      color: var(--nx-error-text);
    }
    .bloco {
      margin-bottom: var(--nx-space-5);
      padding: var(--nx-space-5) var(--nx-space-6);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-surface);
      box-shadow: var(--nx-shadow-xs);
    }
    .bloco header {
      margin-bottom: var(--nx-space-4);
    }
    .bloco header.com-acao {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--nx-space-3);
    }
    .bloco h2 {
      margin: 0;
      font-size: var(--nx-text-lg);
      font-weight: var(--nx-weight-semibold);
    }
    .bloco header p {
      margin: var(--nx-space-1) 0 0;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    li {
      display: flex;
      align-items: center;
      gap: var(--nx-space-3);
      padding: var(--nx-space-3) 0;
      border-top: 1px solid var(--nx-border);
    }
    li.inativo .info {
      opacity: 0.6;
    }
    .info {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .icone {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 40px;
      height: 40px;
      border-radius: var(--nx-radius-md);
      color: #fff;
    }
    @media (max-width: 599.98px) {
      .bloco {
        padding: var(--nx-space-4);
      }
      li {
        flex-wrap: wrap;
      }
      .sistemas .info {
        flex-basis: calc(100% - 56px);
      }
      .sistemas app-status-badge {
        margin-left: 52px;
        margin-right: auto;
      }
    }
  `,
})
export class EmpresaDetalhe implements OnInit {
  readonly id = input.required({ transform: numberAttribute });
  private readonly service = inject(MasterService);
  private readonly dialog = inject(MatDialog);
  private readonly aviso = inject(NotificacaoService);
  protected readonly empresa = signal<EmpresaMaster | null>(null);

  ngOnInit(): void {
    this.recarregar();
  }

  protected cnpj(c: string): string {
    return formatarCnpj(c);
  }

  protected descreverLiberacao(s: LiberacaoSistema): string {
    if (!s.liberado) {
      return 'Ainda não liberado para esta empresa';
    }
    const data = (d: string) => d.split('-').reverse().join('/');
    if (s.inicio && s.fim) {
      return `Vigência de ${data(s.inicio)} a ${data(s.fim)}`;
    }
    if (s.inicio) {
      return `A partir de ${data(s.inicio)}`;
    }
    if (s.fim) {
      return `Até ${data(s.fim)}`;
    }
    return 'Sem prazo de vigência';
  }

  editar(e: EmpresaMaster): void {
    this.dialog
      .open(EmpresaFormDialog, { data: e, autoFocus: 'first-tabbable' })
      .afterClosed()
      .subscribe((nova: EmpresaMaster | undefined) => {
        if (nova) {
          this.empresa.set(nova);
          this.aviso.sucesso('Empresa atualizada.');
        }
      });
  }

  suspender(e: EmpresaMaster): void {
    confirmar(this.dialog, {
      titulo: 'Suspender empresa?',
      mensagem: `Ninguém da ${e.nomeExibicao} vai conseguir entrar nos sistemas até a empresa ser reativada. Nenhum dado é apagado.`,
      confirmar: 'Suspender',
      perigo: true,
    }).subscribe((ok) => {
      if (ok) {
        this.aplicar(this.service.alterarSituacao(e.id, 'SUSPENSA'), 'Empresa suspensa.');
      }
    });
  }

  reativar(e: EmpresaMaster): void {
    this.aplicar(this.service.alterarSituacao(e.id, 'ATIVA'), 'Empresa reativada.');
  }

  liberar(e: EmpresaMaster, s: LiberacaoSistema): void {
    this.dialog
      .open(VigenciaDialog, { data: s })
      .afterClosed()
      .subscribe((v: Vigencia | undefined) => {
        if (v) {
          this.aplicar(this.service.liberarSistema(e.id, s.codigo, v), `${s.nome} liberado.`);
        }
      });
  }

  retirar(e: EmpresaMaster, s: LiberacaoSistema): void {
    confirmar(this.dialog, {
      titulo: `Retirar ${s.nome}?`,
      mensagem:
        'Os usuários da empresa perdem o acesso a este sistema. Os dados ficam guardados e voltam quando o sistema for liberado de novo.',
      confirmar: 'Retirar acesso',
      perigo: true,
    }).subscribe((ok) => {
      if (ok) {
        this.aplicar(this.service.retirarSistema(e.id, s.codigo), `Acesso a ${s.nome} retirado.`);
      }
    });
  }

  novoAdministrador(e: EmpresaMaster): void {
    this.dialog
      .open(AdministradorDialog, { data: {}, autoFocus: 'first-tabbable' })
      .afterClosed()
      .subscribe((dto: NovoAdministrador | undefined) => {
        if (dto) {
          this.service.criarAdministrador(e.id, dto).subscribe(() => {
            this.aviso.sucesso('Administrador criado.');
            this.recarregar();
          });
        }
      });
  }

  redefinirSenha(e: EmpresaMaster, a: AdministradorEmpresa): void {
    this.dialog
      .open(AdministradorDialog, { data: { nome: a.nome }, autoFocus: 'first-tabbable' })
      .afterClosed()
      .subscribe((dto: NovoAdministrador | undefined) => {
        if (dto) {
          this.service
            .redefinirSenha(e.id, a.id, dto.senha)
            .subscribe(() => this.aviso.sucesso('Senha redefinida.'));
        }
      });
  }

  alterarAdministrador(e: EmpresaMaster, a: AdministradorEmpresa, ativo: boolean): void {
    const executar = () =>
      this.service.alterarAdministrador(e.id, a.id, ativo).subscribe(() => {
        this.aviso.sucesso(ativo ? 'Administrador reativado.' : 'Administrador desativado.');
        this.recarregar();
      });
    if (ativo) {
      executar();
      return;
    }
    confirmar(this.dialog, {
      titulo: `Desativar ${a.nome}?`,
      mensagem: 'A pessoa deixa de conseguir entrar na plataforma. Você pode reativar depois.',
      confirmar: 'Desativar',
      perigo: true,
    }).subscribe((ok) => ok && executar());
  }

  private aplicar(req: Observable<EmpresaMaster>, mensagem: string): void {
    req.subscribe((e) => {
      this.empresa.set(e);
      this.aviso.sucesso(mensagem);
    });
  }

  private recarregar(): void {
    this.service.empresa(this.id()).subscribe((e) => this.empresa.set(e));
  }
}
