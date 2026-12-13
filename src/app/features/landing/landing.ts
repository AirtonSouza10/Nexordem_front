import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { metaCompartilhamento } from '../../shared/compartilhamento';
import { ContatoForm } from './contato-form';
import { LandingRodape } from './landing-rodape';
import { LandingTopo } from './landing-topo';
import { LandingService, SistemaPublico } from './landing.service';

/** Rola ate a secao do fragmento (#sistemas, #contato...) descontando o cabecalho fixo. */
export function rolarParaFragmento(): void {
  const route = inject(ActivatedRoute);
  route.fragment.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((f) => {
    if (!f) return;
    // espera a secao existir (os sistemas chegam da API)
    setTimeout(() => document.getElementById(f)?.scrollIntoView({ behavior: 'smooth' }), 50);
  });
}

/**
 * Pagina publica do hub (landing). Textos neutros, sem clientes nem numeros inventados: o dono da plataforma troca
 * depois. O catalogo vem do back (so os sistemas marcados para a landing).
 */
@Component({
  selector: 'app-landing',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatExpansionModule,
    LandingTopo,
    LandingRodape,
    ContatoForm,
  ],
  template: `
    <app-landing-topo />
    <main>
      <section class="hero" aria-labelledby="titulo-hero">
        <div class="conteudo">
          <p class="selo">Plataforma de gestão institucional</p>
          <h1 id="titulo-hero">Os sistemas da sua instituição em um só lugar</h1>
          <p class="lead">
            Um acesso para cada pessoa, os sistemas que a sua instituição usa e o perfil certo para
            cada equipe. Tudo no navegador, no computador ou no celular.
          </p>
          <div class="ctas">
            <a mat-flat-button class="cta-principal" routerLink="/" fragment="contato">
              Solicitar demonstração
            </a>
            @if (auth.autenticado()) {
              <a mat-stroked-button class="cta-secundario" routerLink="/sistemas">
                Ir para meus sistemas
              </a>
            } @else {
              <a mat-stroked-button class="cta-secundario" routerLink="/" fragment="sistemas">
                Conhecer os sistemas
              </a>
            }
          </div>
        </div>
        <img
          class="simbolo"
          src="assets/brand/nexordem-simbolo-branco.svg"
          alt=""
          aria-hidden="true"
        />
      </section>

      <section id="sistemas" class="secao" aria-labelledby="titulo-sistemas">
        <h2 id="titulo-sistemas">Sistemas</h2>
        <p class="intro">Escolha os sistemas que fazem sentido para a sua instituição.</p>
        @if (sistemas().length) {
          <ul class="grade-sistemas">
            @for (s of sistemas(); track s.codigo) {
              <li>
                <a class="cartao-sistema" [routerLink]="['/sistemas-nexordem', s.codigo]">
                  <span class="icone" [style.background]="s.cor" aria-hidden="true">
                    <mat-icon>{{ s.icone }}</mat-icon>
                  </span>
                  <strong>{{ s.nome }}</strong>
                  <span class="descricao">{{ s.descricaoCurta }}</span>
                  <span class="saiba"
                    >Saiba mais <mat-icon aria-hidden="true">arrow_forward</mat-icon></span
                  >
                </a>
              </li>
            }
          </ul>
        } @else if (carregou()) {
          <p class="intro">Em breve, os sistemas disponíveis aparecem aqui.</p>
        }
      </section>

      <section class="secao faixa" aria-labelledby="titulo-beneficios">
        <h2 id="titulo-beneficios">Por que usar</h2>
        <ul class="beneficios">
          @for (b of beneficios; track b.titulo) {
            <li>
              <mat-icon aria-hidden="true">{{ b.icone }}</mat-icon>
              <strong>{{ b.titulo }}</strong>
              <span>{{ b.texto }}</span>
            </li>
          }
        </ul>
      </section>

      <section id="como-funciona" class="secao" aria-labelledby="titulo-como">
        <h2 id="titulo-como">Como funciona</h2>
        <ol class="passos">
          @for (p of passos; track p.titulo; let i = $index) {
            <li>
              <span class="numero" aria-hidden="true">{{ i + 1 }}</span>
              <strong>{{ p.titulo }}</strong>
              <span>{{ p.texto }}</span>
            </li>
          }
        </ol>
      </section>

      <section id="perguntas" class="secao faixa" aria-labelledby="titulo-perguntas">
        <h2 id="titulo-perguntas">Perguntas frequentes</h2>
        <mat-accordion class="perguntas" displayMode="flat">
          @for (q of perguntas; track q.pergunta) {
            <mat-expansion-panel>
              <mat-expansion-panel-header>
                <mat-panel-title>{{ q.pergunta }}</mat-panel-title>
              </mat-expansion-panel-header>
              <p>{{ q.resposta }}</p>
            </mat-expansion-panel>
          }
        </mat-accordion>
      </section>

      <section id="contato" class="secao contato" aria-labelledby="titulo-contato">
        <div class="contato-texto">
          <h2 id="titulo-contato">Fale conosco</h2>
          <p class="intro">
            Quer ver os sistemas funcionando ou tirar uma dúvida? Mande uma mensagem e a gente
            responde no seu e-mail.
          </p>
        </div>
        <div class="contato-form">
          <app-contato-form [sistemas]="sistemas()" />
        </div>
      </section>
    </main>
    <app-landing-rodape />
  `,
  styleUrl: './landing.scss',
})
export class Landing {
  protected readonly auth = inject(AuthService);
  protected readonly sistemas = signal<SistemaPublico[]>([]);
  protected readonly carregou = signal(false);

  protected readonly beneficios = [
    {
      icone: 'key',
      titulo: 'Um login para tudo',
      texto: 'Cada pessoa entra uma vez e troca de sistema sem digitar a senha de novo.',
    },
    {
      icone: 'badge',
      titulo: 'Cada equipe com o seu perfil',
      texto: 'O administrador escolhe quem acessa cada sistema e o que cada pessoa pode fazer.',
    },
    {
      icone: 'shield_lock',
      titulo: 'Dados separados',
      texto: 'Cada instituição enxerga só os próprios dados, com o histórico das alterações.',
    },
    {
      icone: 'devices',
      titulo: 'De qualquer lugar',
      texto: 'Funciona no navegador do computador e do celular, sem instalar nada.',
    },
  ];

  protected readonly passos = [
    {
      titulo: 'Conte o que você precisa',
      texto: 'Mande uma mensagem pelo formulário e combine uma demonstração.',
    },
    {
      titulo: 'Liberamos os sistemas',
      texto: 'A sua instituição recebe os sistemas escolhidos e o acesso do administrador.',
    },
    {
      titulo: 'Sua equipe começa a usar',
      texto: 'O administrador cadastra as pessoas e define o perfil de cada uma.',
    },
  ];

  protected readonly perguntas = [
    {
      pergunta: 'Preciso instalar alguma coisa?',
      resposta: 'Não. Os sistemas funcionam no navegador, no computador e no celular.',
    },
    {
      pergunta: 'Posso usar só um sistema?',
      resposta:
        'Sim. A sua instituição usa só os sistemas liberados para ela e pode incluir outros depois.',
    },
    {
      pergunta: 'Quem cadastra os usuários?',
      resposta:
        'O administrador da sua instituição cadastra as pessoas e escolhe o perfil de cada uma em cada sistema.',
    },
    {
      pergunta: 'Os dados de uma instituição ficam separados das outras?',
      resposta: 'Sim. Cada instituição só enxerga os próprios dados.',
    },
  ];

  constructor() {
    metaCompartilhamento()({
      titulo: 'Nexordem: sistemas para gestão institucional',
      descricao:
        'Os sistemas da sua instituição em um só lugar: um acesso por pessoa e o perfil certo para cada equipe.',
    });
    rolarParaFragmento();
    inject(LandingService)
      .sistemas()
      .subscribe({
        next: (l) => {
          this.sistemas.set(l);
          this.carregou.set(true);
        },
        error: () => this.carregou.set(true),
      });
  }
}
