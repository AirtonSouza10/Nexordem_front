import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { SistemaLiberado } from '../../core/models/auth.models';
import { NOME_PERFIL } from '../../layout/shell/sidebar/sidebar';
import { EmptyState } from '../../shared/ui';

/** Hub "Meus sistemas": os sistemas liberados para o usuario e os dados da conta. */
@Component({
  selector: 'app-meus-sistemas',
  imports: [RouterLink, MatButtonModule, MatIconModule, EmptyState],
  template: `
    <a class="pular" href="#conteudo-hub">Pular para o conteúdo</a>
    <header class="topo">
      <div class="marca">
        @if (empresa()?.logotipoUrl; as logo) {
          <img [src]="logo" [alt]="'Logotipo da ' + empresa()?.nomeExibicao" class="logo-empresa" />
        } @else {
          <img src="assets/brand/nexordem-horizontal-colorido.svg" alt="Nexordem" class="logo" />
        }
        @if (empresa(); as e) {
          <span class="nome-empresa">{{ e.nomeExibicao }}</span>
        }
      </div>
      <button mat-stroked-button type="button" (click)="auth.logout()">
        <mat-icon>logout</mat-icon> Sair
      </button>
    </header>

    <main id="conteudo-hub" tabindex="-1">
      <h1>Olá, {{ primeiroNome() }}</h1>
      <p class="intro">Escolha o sistema que você quer usar agora.</p>

      @if (sistemas().length) {
        <ul class="grade" aria-label="Seus sistemas">
          @for (s of sistemas(); track s.codigo) {
            <li>
              <button type="button" class="cartao" (click)="abrir(s)">
                <span class="icone" [style.background]="s.cor" aria-hidden="true">
                  <mat-icon>{{ s.icone }}</mat-icon>
                </span>
                <span class="textos">
                  <strong>{{ s.nome }}</strong>
                  <span class="descricao">{{ s.descricaoCurta }}</span>
                  <span class="perfil">Seu perfil: {{ nomePerfil[s.perfil] }}</span>
                </span>
                <mat-icon class="seta" aria-hidden="true">arrow_forward</mat-icon>
              </button>
            </li>
          }
        </ul>
      } @else {
        <app-empty-state
          icone="lock"
          titulo="Nenhum sistema liberado para você"
          descricao="Fale com o administrador da sua empresa para pedir acesso."
        />
      }

      <section class="conta" aria-labelledby="titulo-conta">
        <h2 id="titulo-conta">Minha conta</h2>
        @if (auth.usuario(); as u) {
          <dl>
            <div>
              <dt>Nome</dt>
              <dd>{{ u.nome }}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{{ u.email }}</dd>
            </div>
            @if (empresa(); as e) {
              <div>
                <dt>Empresa</dt>
                <dd>{{ e.nomeExibicao }}</dd>
              </div>
            }
            @if (ehAdministrador()) {
              <div>
                <dt>Papel</dt>
                <dd>Administrador da empresa</dd>
              </div>
            }
          </dl>
        }
        <div class="acoes-conta">
          @if (ehAdministrador()) {
            <a mat-stroked-button routerLink="/usuarios">
              <mat-icon>manage_accounts</mat-icon> Usuários da empresa
            </a>
          }
          <button mat-button type="button" (click)="auth.logout()">
            <mat-icon>logout</mat-icon> Sair de todos os sistemas
          </button>
        </div>
      </section>
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      background: var(--nx-bg, var(--nx-neutral-50));
    }
    .pular {
      position: absolute;
      left: -9999px;
      &:focus {
        left: var(--nx-space-2);
        top: var(--nx-space-2);
        z-index: 10;
        padding: var(--nx-space-2) var(--nx-space-3);
        background: var(--nx-surface);
      }
    }
    .topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--nx-space-3);
      height: 64px;
      padding: 0 var(--nx-space-6);
      background: var(--nx-surface);
      border-bottom: 1px solid var(--nx-border);
    }
    .marca {
      display: flex;
      align-items: center;
      gap: var(--nx-space-3);
      min-width: 0;
    }
    .logo {
      height: 28px;
    }
    .logo-empresa {
      max-height: 40px;
      max-width: 160px;
      object-fit: contain;
    }
    .nome-empresa {
      padding-left: var(--nx-space-3);
      border-left: 1px solid var(--nx-border);
      font-weight: var(--nx-weight-semibold);
      color: var(--nx-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    main {
      max-width: 1040px;
      margin: 0 auto;
      padding: var(--nx-space-8, 48px) var(--nx-space-6);
      outline: none;
    }
    h1 {
      margin: 0;
      font-size: var(--nx-text-3xl, 2rem);
    }
    .intro {
      margin: var(--nx-space-2) 0 var(--nx-space-6);
      color: var(--nx-text-muted);
    }
    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: var(--nx-space-4);
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .cartao {
      display: flex;
      align-items: flex-start;
      gap: var(--nx-space-4);
      width: 100%;
      height: 100%;
      padding: var(--nx-space-5);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-surface);
      box-shadow: var(--nx-shadow-xs);
      color: var(--nx-text);
      font: inherit;
      text-align: left;
      cursor: pointer;
      transition:
        box-shadow 0.15s,
        border-color 0.15s;
      &:hover {
        border-color: var(--nx-border-strong);
        box-shadow: var(--nx-shadow-sm, var(--nx-shadow-xs));
        .seta {
          transform: translateX(3px);
        }
      }
      &:focus-visible {
        outline: 2px solid var(--nx-focus-ring, var(--nx-accent));
        outline-offset: 2px;
      }
    }
    .icone {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 48px;
      height: 48px;
      border-radius: var(--nx-radius-md);
      color: #fff;
    }
    .textos {
      display: flex;
      flex-direction: column;
      gap: var(--nx-space-1);
      flex: 1;
      min-width: 0;
      strong {
        font-size: var(--nx-text-lg);
      }
    }
    .descricao {
      color: var(--nx-text-muted);
      line-height: var(--nx-leading-normal);
    }
    .perfil {
      font-size: var(--nx-text-xs);
      color: var(--nx-text-muted);
    }
    .seta {
      align-self: center;
      color: var(--nx-text-muted);
      transition: transform 0.15s;
    }
    .conta {
      margin-top: var(--nx-space-8, 48px);
      padding: var(--nx-space-5) var(--nx-space-6);
      border: 1px solid var(--nx-border);
      border-radius: var(--nx-radius-lg);
      background: var(--nx-surface);
      h2 {
        margin: 0 0 var(--nx-space-3);
        font-size: var(--nx-text-lg);
      }
      dl {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: var(--nx-space-3);
        margin: 0 0 var(--nx-space-3);
      }
      dt {
        font-size: var(--nx-text-xs);
        color: var(--nx-text-muted);
      }
      dd {
        margin: 0;
        overflow-wrap: anywhere;
      }
    }
    .acoes-conta {
      display: flex;
      flex-wrap: wrap;
      gap: var(--nx-space-2);
    }
    @media (max-width: 599.98px) {
      .topo {
        padding: 0 var(--nx-space-4);
      }
      main {
        padding: var(--nx-space-6) var(--nx-space-4);
      }
      .grade {
        grid-template-columns: 1fr;
      }
      .conta {
        padding: var(--nx-space-4);
      }
    }
  `,
})
export class MeusSistemas {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly nomePerfil = NOME_PERFIL;

  protected readonly sistemas = computed(() => this.auth.usuario()?.sistemas ?? []);
  protected readonly empresa = computed(() => this.auth.usuario()?.empresa ?? null);
  protected readonly ehAdministrador = computed(
    () => this.auth.usuario()?.papel === 'ADMIN_EMPRESA',
  );
  protected readonly primeiroNome = computed(
    () => (this.auth.usuario()?.nome ?? '').trim().split(/\s+/)[0],
  );

  abrir(s: SistemaLiberado): void {
    this.router.navigateByUrl(s.rotaEntrada || '/inicio');
  }
}
