import { Component, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { metaCompartilhamento, resumoParaCompartilhar } from '../../shared/compartilhamento';
import { EmptyState } from '../../shared/ui';
import { ContatoForm } from './contato-form';
import { LandingRodape } from './landing-rodape';
import { LandingTopo } from './landing-topo';
import { rolarParaFragmento } from './landing';
import { LandingService, SistemaPublico } from './landing.service';

/** Pagina publica de um sistema do catalogo, com o pedido de demonstracao ja apontando para ele. */
@Component({
  selector: 'app-sistema-publico',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    EmptyState,
    LandingTopo,
    LandingRodape,
    ContatoForm,
  ],
  template: `
    <app-landing-topo />
    <main>
      @if (sistema(); as s) {
        <section class="cabeca" [style.--cor]="s.cor" aria-labelledby="titulo-sistema">
          <div class="interno">
            <a class="voltar" routerLink="/" fragment="sistemas">
              <mat-icon aria-hidden="true">arrow_back</mat-icon> Todos os sistemas
            </a>
            <span class="icone" aria-hidden="true"
              ><mat-icon>{{ s.icone }}</mat-icon></span
            >
            <h1 id="titulo-sistema">{{ s.nome }}</h1>
            <p class="curta">{{ s.descricaoCurta }}</p>
            <a mat-flat-button routerLink="." fragment="contato">Solicitar demonstração</a>
          </div>
        </section>
        @if (s.descricaoLonga) {
          <section class="secao" aria-labelledby="titulo-sobre">
            <h2 id="titulo-sobre">Sobre o sistema</h2>
            <p class="longa">{{ s.descricaoLonga }}</p>
          </section>
        }
        <section id="contato" class="secao contato" aria-labelledby="titulo-contato">
          <h2 id="titulo-contato">Quer ver o {{ s.nome }} funcionando?</h2>
          <p class="intro">Mande uma mensagem e combinamos uma demonstração.</p>
          <app-contato-form [sistemas]="[s]" [sistemaInicial]="s.codigo" />
        </section>
      } @else if (naoEncontrado()) {
        <section class="secao">
          <app-empty-state
            icone="search_off"
            titulo="Sistema não encontrado"
            descricao="Ele pode ter saído da página. Veja os sistemas disponíveis."
          />
          <p class="centro">
            <a mat-stroked-button routerLink="/" fragment="sistemas">Ver sistemas</a>
          </p>
        </section>
      }
    </main>
    <app-landing-rodape />
  `,
  styles: `
    :host {
      display: block;
      background: var(--nx-surface);
    }
    section[id] {
      scroll-margin-top: 80px;
    }
    .cabeca {
      background: var(--nx-navy);
      color: var(--nx-text-on-dark);
      border-top: 6px solid var(--cor);
    }
    .interno,
    .secao {
      max-width: 880px;
      margin: 0 auto;
      padding: var(--nx-space-12, 48px) var(--nx-space-6);
    }
    .voltar {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-bottom: var(--nx-space-6);
      color: var(--nx-mist);
      text-decoration: none;
      font-size: var(--nx-text-sm);
      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
      &:hover {
        color: var(--nx-text-on-dark);
      }
    }
    .icone {
      display: grid;
      place-items: center;
      width: 60px;
      height: 60px;
      border-radius: var(--nx-radius-lg);
      background: var(--cor);
      color: #fff;
    }
    h1 {
      margin: var(--nx-space-4) 0 0;
      font-family: var(--nx-font-display);
      font-size: clamp(1.75rem, 4vw, 2.75rem);
      color: var(--nx-text-on-dark);
    }
    .curta {
      max-width: 620px;
      margin: var(--nx-space-3) 0 var(--nx-space-6);
      color: var(--nx-mist);
      font-size: var(--nx-text-lg);
      line-height: var(--nx-leading-normal);
    }
    a[mat-flat-button] {
      --mat-button-filled-container-color: var(--nx-teal);
      --mat-button-filled-label-text-color: var(--nx-navy);
    }
    h2 {
      margin: 0;
      font-family: var(--nx-font-display);
      font-size: var(--nx-text-2xl);
    }
    .longa {
      margin: var(--nx-space-3) 0 0;
      color: var(--nx-text-muted);
      font-size: var(--nx-text-md);
      line-height: 1.7;
      white-space: pre-line;
    }
    .contato {
      border-top: 1px solid var(--nx-border);
    }
    .intro {
      margin: var(--nx-space-2) 0 var(--nx-space-6);
      color: var(--nx-text-muted);
    }
    .centro {
      text-align: center;
    }
    @media (max-width: 599.98px) {
      .interno,
      .secao {
        padding: var(--nx-space-8) var(--nx-space-4);
      }
    }
  `,
})
export class SistemaPublicoPagina implements OnInit {
  readonly codigo = input.required<string>();
  private readonly service = inject(LandingService);
  private readonly titulo = inject(Title);
  private readonly meta = metaCompartilhamento();
  protected readonly sistema = signal<SistemaPublico | null>(null);
  protected readonly naoEncontrado = signal(false);

  constructor() {
    rolarParaFragmento();
  }

  ngOnInit(): void {
    this.service.sistema(this.codigo()).subscribe({
      next: (s) => {
        this.sistema.set(s);
        this.titulo.setTitle(`${s.nome} · Nexordem`);
        this.meta({ titulo: s.nome, descricao: resumoParaCompartilhar(s.descricaoCurta) });
        const f = location.hash.slice(1);
        if (f)
          setTimeout(() => document.getElementById(f)?.scrollIntoView({ behavior: 'smooth' }), 50);
      },
      error: () => this.naoEncontrado.set(true),
    });
  }
}
