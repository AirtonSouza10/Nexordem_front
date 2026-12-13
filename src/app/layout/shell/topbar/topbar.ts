import { Component, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { SistemaLiberado, UsuarioLogado } from '../../../core/models/auth.models';
import { Unidade } from '../../../core/models/cadastros.models';
import { itemDaUrl } from '../menu';
import { NOME_PERFIL } from '../sidebar/sidebar';

export interface Migalha {
  rotulo: string;
  rota?: string;
}

/** Monta o breadcrumb: secao do menu > item do menu > titulo da tela (se for uma subtela). */
export function montarMigalhas(url: string, tituloTela: string | undefined): Migalha[] {
  const achado = itemDaUrl(url);
  const migalhas: Migalha[] = [];
  if (achado) {
    if (achado.secao.titulo !== achado.item.rotulo) migalhas.push({ rotulo: achado.secao.titulo });
    migalhas.push({ rotulo: achado.item.rotulo, rota: achado.item.rota });
  }
  const caminho = url.split(/[?#]/)[0];
  if (
    tituloTela &&
    (!achado || caminho !== achado.item.rota) &&
    tituloTela !== achado?.item.rotulo
  ) {
    migalhas.push({ rotulo: tituloTela });
  }
  if (migalhas.length) delete migalhas[migalhas.length - 1].rota;
  return migalhas;
}

function tituloAtual(snapshot: ActivatedRouteSnapshot): string | undefined {
  let rota: ActivatedRouteSnapshot | null = snapshot;
  let titulo: string | undefined;
  while (rota) {
    if (typeof rota.title === 'string') titulo = rota.title;
    rota = rota.firstChild;
  }
  return titulo;
}

/** Barra superior: hamburguer, seletor de sistemas, breadcrumb, seletor de unidade, busca (Ctrl+K) e menu do usuario. */
@Component({
  selector: 'app-topbar',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDividerModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
})
export class Topbar {
  private readonly router = inject(Router);

  readonly usuario = input<UsuarioLogado | null>(null);
  /** Sistema em uso; o seletor lista os demais liberados para o usuario. */
  readonly sistemaAtual = input<SistemaLiberado | null>(null);
  readonly menuExpandido = input(true);
  readonly controlaId = input('nx-sidebar');
  readonly unidades = input<Unidade[]>([]);
  readonly unidadeId = input<number | null>(null);
  readonly sidebarRecolhida = input(false);
  readonly modoDrawer = input(false);

  readonly alternarMenu = output<void>();
  readonly abrirBusca = output<void>();
  readonly trocarUnidade = output<number>();
  readonly sair = output<void>();

  protected readonly nomePerfil = NOME_PERFIL;

  protected readonly sistemas = computed(() => this.usuario()?.sistemas ?? []);

  /** Troca de sistema sem novo login: vai para a entrada do outro sistema. */
  trocarSistema(s: SistemaLiberado): void {
    if (s.codigo !== this.sistemaAtual()?.codigo) {
      this.router.navigateByUrl(s.rotaEntrada || '/inicio');
    }
  }

  protected readonly migalhas = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() =>
        montarMigalhas(this.router.url, tituloAtual(this.router.routerState.snapshot.root)),
      ),
    ),
    { initialValue: [] as Migalha[] },
  );

  protected readonly rotuloMenu = computed(() => {
    if (this.modoDrawer()) return this.menuExpandido() ? 'Fechar menu' : 'Abrir menu';
    return this.menuExpandido() ? 'Recolher menu (Ctrl+B)' : 'Expandir menu (Ctrl+B)';
  });

  protected readonly atalhoBusca = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '')
    ? '⌘K'
    : 'Ctrl+K';
}
