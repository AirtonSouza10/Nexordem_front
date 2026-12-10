import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CategoriaContato, RemetenteMailing } from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { confirmar, FormSection, PageHeader, StatusBadge } from '../../shared/ui';
import { MailingService } from './mailing.service';

/** Configuracoes do Mailing da unidade: ritmo de envio, pagina de preferencias e remetentes verificados. */
@Component({
  selector: 'app-configuracoes-mailing',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTooltipModule,
    FormSection,
    PageHeader,
    StatusBadge,
  ],
  template: `
    <app-page-header
      titulo="Configurações do mailing"
      [subtitulo]="
        'Valem para as campanhas de ' + (unidadeAtual.unidade()?.nome ?? 'sua unidade') + '.'
      "
    >
      <a mat-stroked-button acoes routerLink="/mailing/supressao">
        <mat-icon>block</mat-icon> Lista de supressão
      </a>
    </app-page-header>

    <form [formGroup]="form" (ngSubmit)="salvar()">
      <app-form-section
        titulo="Ritmo de envio"
        descricao="Enviar devagar protege a reputação do domínio. Os limites somam todas as campanhas da unidade."
      >
        <mat-form-field appearance="outline">
          <mat-label>E-mails por minuto</mat-label>
          <input matInput type="number" min="1" max="1000" formControlName="limitePorMinuto" />
          <mat-hint>De 1 a 1.000</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>E-mails por hora</mat-label>
          <input matInput type="number" min="1" max="50000" formControlName="limitePorHora" />
          <mat-hint>De 1 a 50.000</mat-hint>
        </mat-form-field>
        @if (padrao()) {
          <p class="largo nota">
            <mat-icon>info</mat-icon> A unidade usa os valores padrão do sistema.
          </p>
        }
      </app-form-section>

      <app-form-section
        titulo="Página de preferências"
        descricao="Todo e-mail de campanha leva os links para cancelar a inscrição e para mudar as preferências."
        [colunas]="1"
      >
        <mat-slide-toggle formControlName="permitirTrocaCategoria">
          O contato pode escolher outra categoria (assunto) na página de preferências
        </mat-slide-toggle>
      </app-form-section>

      <div class="rodape">
        <button
          mat-flat-button
          type="submit"
          [disabled]="form.invalid || form.pristine || salvando()"
        >
          Salvar configurações
        </button>
      </div>
    </form>

    <form [formGroup]="formulario" (ngSubmit)="salvarFormulario()">
      <app-form-section
        titulo="Formulário de inscrição na lista"
        descricao="Página pública para quem quer receber os e-mails da unidade. A pessoa confirma pelo link que recebe por e-mail (dupla confirmação) e entra como contato com consentimento."
      >
        <mat-slide-toggle class="largo" formControlName="ativo">
          Formulário ligado (aceitando inscrições)
        </mat-slide-toggle>
        <mat-form-field appearance="outline" class="largo">
          <mat-label>Título</mat-label>
          <input matInput formControlName="titulo" maxlength="150" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="largo">
          <mat-label>Texto de apresentação</mat-label>
          <textarea matInput formControlName="texto" rows="2" maxlength="600"></textarea>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Categoria de quem se inscreve</mat-label>
          <mat-select formControlName="categoriaPadraoId">
            @for (c of categorias(); track c.id) {
              <mat-option [value]="c.id">{{ c.nome }}</mat-option>
            }
          </mat-select>
          @if (formulario.controls.categoriaPadraoId.hasError('required')) {
            <mat-error>Escolha a categoria para ligar o formulário</mat-error>
          }
        </mat-form-field>
        <mat-slide-toggle formControlName="permitirEscolher" class="alinhado">
          A pessoa escolhe a categoria
        </mat-slide-toggle>
        @if (linkFormulario(); as l) {
          <div class="largo link">
            <mat-icon>link</mat-icon>
            <a [href]="l" target="_blank" rel="noopener">{{ l }}</a>
            <button
              mat-icon-button
              type="button"
              (click)="copiarLink(l)"
              matTooltip="Copiar endereço"
              aria-label="Copiar endereço do formulário"
            >
              <mat-icon>content_copy</mat-icon>
            </button>
          </div>
        }
      </app-form-section>
      <div class="rodape">
        <button
          mat-flat-button
          type="submit"
          [disabled]="formulario.invalid || formulario.pristine || salvando()"
        >
          Salvar formulário
        </button>
      </div>
    </form>

    <app-form-section
      titulo="Remetentes"
      descricao="Endereços que podem aparecer no campo De das campanhas. Cada um só vale depois que alguém com acesso à caixa clica no link de confirmação."
      [colunas]="1"
    >
      @if (remetentes().length) {
        <ul class="remetentes">
          @for (r of remetentes(); track r.id) {
            <li>
              <mat-icon>{{ r.verificado ? 'verified' : 'schedule_send' }}</mat-icon>
              <div class="quem">
                <strong>{{ r.nome }}</strong>
                <span>{{ r.email }}</span>
                <small>
                  @if (r.verificado) {
                    Confirmado em {{ r.verificadoEm | date: 'dd/MM/yyyy HH:mm' }}
                  } @else if (r.verificacaoEnviadaEm) {
                    Link enviado em {{ r.verificacaoEnviadaEm | date: 'dd/MM/yyyy HH:mm' }}
                  }
                </small>
              </div>
              <app-status-badge
                [status]="r.verificado ? 'ATIVO' : 'PENDENTE'"
                [rotulo]="r.verificado ? 'Verificado' : 'Aguardando confirmação'"
              />
              @if (admin) {
                @if (!r.verificado) {
                  <button
                    mat-icon-button
                    type="button"
                    (click)="reenviar(r)"
                    matTooltip="Reenviar o link de confirmação"
                    aria-label="Reenviar o link de confirmação"
                  >
                    <mat-icon>forward_to_inbox</mat-icon>
                  </button>
                }
                <button
                  mat-icon-button
                  type="button"
                  (click)="excluir(r)"
                  matTooltip="Excluir remetente"
                  aria-label="Excluir remetente"
                >
                  <mat-icon>delete</mat-icon>
                </button>
              }
            </li>
          }
        </ul>
      } @else {
        <p class="nota">
          <mat-icon>info</mat-icon> Nenhum remetente cadastrado: as campanhas saem pelo remetente
          padrão do sistema.
        </p>
      }

      @if (admin) {
        <form class="novo" [formGroup]="novo" (ngSubmit)="adicionar()">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Nome exibido</mat-label>
            <input matInput formControlName="nome" maxlength="120" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>E-mail</mat-label>
            <input matInput type="email" formControlName="email" maxlength="150" />
          </mat-form-field>
          <button mat-stroked-button type="submit" [disabled]="novo.invalid || salvando()">
            <mat-icon>add</mat-icon> Adicionar e enviar confirmação
          </button>
        </form>
        <p class="dica">
          O domínio do endereço precisa autorizar o servidor de envio (SPF e DKIM), senão os e-mails
          podem cair no spam.
        </p>
      } @else {
        <p class="dica">Só o administrador cadastra remetentes.</p>
      }
    </app-form-section>
  `,
  styles: `
    .alinhado {
      align-self: center;
    }
    .link {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      font-size: var(--nx-text-sm);
      a {
        overflow-wrap: anywhere;
        min-width: 0;
      }
      mat-icon {
        color: var(--nx-text-muted);
        flex: none;
      }
    }
    .rodape {
      display: flex;
      justify-content: flex-end;
      margin: var(--nx-space-4) 0 var(--nx-space-6);
    }
    .nota,
    .dica {
      display: flex;
      gap: 6px;
      align-items: center;
      margin: 0;
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .nota mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .remetentes {
      list-style: none;
      margin: 0 0 var(--nx-space-4);
      padding: 0;
    }
    .remetentes li {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid var(--nx-border);
    }
    .remetentes li > mat-icon {
      color: var(--nx-text-muted);
    }
    .quem {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      overflow-wrap: anywhere;
    }
    .quem span,
    .quem small {
      font-size: var(--nx-text-sm);
      color: var(--nx-text-muted);
    }
    .novo {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin-bottom: 8px;
    }
    .novo mat-form-field {
      flex: 1 1 220px;
    }
  `,
})
export class ConfiguracoesMailing {
  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);
  protected readonly admin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly remetentes = signal<RemetenteMailing[]>([]);
  protected readonly categorias = signal<CategoriaContato[]>([]);
  protected readonly linkFormulario = signal<string | null>(null);
  protected readonly padrao = signal(false);
  protected readonly salvando = signal(false);

  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly form = this.fb.group({
    limitePorMinuto: [30, [Validators.required, Validators.min(1), Validators.max(1000)]],
    limitePorHora: [600, [Validators.required, Validators.min(1), Validators.max(50000)]],
    permitirTrocaCategoria: [false],
  });
  protected readonly formulario = this.fb.group({
    ativo: [false],
    titulo: ['', [Validators.required, Validators.maxLength(150)]],
    texto: [''],
    categoriaPadraoId: [null as number | null],
    permitirEscolher: [false],
  });
  protected readonly novo = this.fb.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    effect(() => {
      const id = this.unidadeAtual.id();
      if (id) untracked(() => this.carregar(id));
    });
  }

  private carregar(unidadeId: number): void {
    this.service.configuracao(unidadeId).subscribe((c) => {
      this.form.reset({
        limitePorMinuto: c.limitePorMinuto,
        limitePorHora: c.limitePorHora,
        permitirTrocaCategoria: c.permitirTrocaCategoria,
      });
      this.padrao.set(c.padrao);
    });
    this.carregarRemetentes();
    this.service
      .categorias(unidadeId)
      .subscribe((l) => this.categorias.set(l.filter((c) => c.ativo)));
    this.service.formularioInscricao(unidadeId).subscribe((f) => {
      this.formulario.reset({
        ativo: f.ativo,
        titulo: f.titulo,
        texto: f.texto ?? '',
        categoriaPadraoId: f.categoriaPadraoId,
        permitirEscolher: f.permitirEscolher,
      });
      this.linkFormulario.set(f.ativo ? f.link : null);
    });
  }

  protected salvarFormulario(): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    const v = this.formulario.getRawValue();
    if (v.ativo && !v.categoriaPadraoId) {
      this.formulario.controls.categoriaPadraoId.setErrors({ required: true });
      this.formulario.controls.categoriaPadraoId.markAsTouched();
      return;
    }
    this.salvando.set(true);
    this.service
      .salvarFormularioInscricao(unidadeId, { ...v, unidadeId, texto: v.texto || null, link: null })
      .subscribe({
        next: (f) => {
          this.salvando.set(false);
          this.formulario.markAsPristine();
          this.linkFormulario.set(f.ativo ? f.link : null);
          this.notificacao.sucesso(
            f.ativo ? 'Formulário salvo e ligado.' : 'Formulário salvo (desligado).',
          );
        },
        error: () => this.salvando.set(false),
      });
  }

  protected async copiarLink(l: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(l);
      this.notificacao.sucesso('Endereço copiado.');
    } catch {
      this.notificacao.info(l);
    }
  }

  private carregarRemetentes(): void {
    const id = this.unidadeAtual.id();
    if (id) this.service.remetentes(id).subscribe((r) => this.remetentes.set(r));
  }

  protected salvar(): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    this.salvando.set(true);
    this.service
      .salvarConfiguracao({ unidadeId, ...this.form.getRawValue(), padrao: false })
      .subscribe({
        next: (c) => {
          this.salvando.set(false);
          this.padrao.set(c.padrao);
          this.form.markAsPristine();
          this.notificacao.sucesso('Configurações salvas.');
        },
        error: () => this.salvando.set(false),
      });
  }

  protected adicionar(): void {
    const unidadeId = this.unidadeAtual.id();
    if (!unidadeId) return;
    const v = this.novo.getRawValue();
    this.salvando.set(true);
    this.service
      .criarRemetente({ unidadeId, nome: v.nome.trim(), email: v.email.trim() })
      .subscribe({
        next: (r) => {
          this.salvando.set(false);
          this.novo.reset();
          this.notificacao.sucesso(`Enviamos o link de confirmação para ${r.email}.`);
          this.carregarRemetentes();
        },
        error: () => this.salvando.set(false),
      });
  }

  protected reenviar(r: RemetenteMailing): void {
    this.service.reenviarVerificacao(r.id).subscribe(() => {
      this.notificacao.sucesso(`Link reenviado para ${r.email}.`);
      this.carregarRemetentes();
    });
  }

  protected excluir(r: RemetenteMailing): void {
    confirmar(this.dialog, {
      titulo: `Excluir o remetente ${r.email}?`,
      mensagem:
        'Campanhas ainda não enviadas que usam este endereço vão precisar de outro remetente.',
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.excluirRemetente(r.id)),
      )
      .subscribe(() => {
        this.notificacao.sucesso('Remetente excluído.');
        this.carregarRemetentes();
      });
  }
}
