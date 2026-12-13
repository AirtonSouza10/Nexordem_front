import { A11yModule } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { LogotiposAtivosService } from '../../core/logotipos/logotipos-ativos.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { BuscaGlobal } from './busca-global/busca-global';
import { PreferenciasLayoutService } from './preferencias-layout.service';
import { Sidebar } from './sidebar/sidebar';
import { Topbar } from './topbar/topbar';

/** Abaixo desta largura o menu lateral vira drawer sobreposto. */
export const CONSULTA_DRAWER = '(max-width: 1023.98px)';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, A11yModule, Sidebar, Topbar],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: {
    '(document:keydown)': 'atalho($event)',
  },
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly preferencias = inject(PreferenciasLayoutService);
  protected readonly logotipos = inject(LogotiposAtivosService);
  private readonly dialog = inject(MatDialog);

  /** So quem gerencia unidades carrega a lista (os demais perfis nao tem acesso a ela). */
  private readonly unidadeAtual = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR', 'MARKETING')
    ? inject(UnidadeAtualService)
    : null;

  protected readonly modoDrawer = toSignal(
    inject(BreakpointObserver)
      .observe(CONSULTA_DRAWER)
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  protected readonly drawerAberto = signal(false);

  /** Sistema deste shell (data.sistema da rota) e os demais liberados, para o seletor da topbar. */
  private readonly codigoSistema: string | undefined =
    inject(ActivatedRoute).snapshot.data['sistema'];
  protected readonly sistemaAtual = computed(
    () => this.auth.usuario()?.sistemas?.find((s) => s.codigo === this.codigoSistema) ?? null,
  );

  /** Sidebar visualmente recolhida (so no modo fixo; o drawer sempre abre expandido). */
  protected readonly recolhida = computed(
    () => !this.modoDrawer() && this.preferencias.sidebarRecolhida(),
  );

  protected readonly menuExpandido = computed(() =>
    this.modoDrawer() ? this.drawerAberto() : !this.preferencias.sidebarRecolhida(),
  );

  protected readonly unidades = computed(() => this.unidadeAtual?.unidades() ?? []);
  protected readonly unidadeId = computed(() => this.unidadeAtual?.id() ?? null);
  protected readonly nomeUnidadeAtiva = computed(
    () => this.unidadeAtual?.unidade()?.nome ?? this.auth.usuario()?.unidades[0]?.nome ?? null,
  );

  /** Unidade cujos logotipos aparecem no menu: a selecionada (gestao) ou a primeira do usuario. */
  private readonly unidadeDoLogo = computed(() => {
    if (!this.unidadeAtual) return this.auth.usuario()?.unidades[0]?.id ?? null;
    // Espera a lista de unidades para nao piscar o logo geral antes do da unidade
    return this.unidadeAtual.unidades().length ? this.unidadeAtual.id() : undefined;
  });

  constructor() {
    effect(() => this.logotipos.usarUnidade(this.unidadeDoLogo()));

    // No modo drawer, navegar fecha o menu
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.drawerAberto.set(false));
  }

  protected alternarMenu(): void {
    if (this.modoDrawer()) {
      this.drawerAberto.update((v) => !v);
    } else {
      this.preferencias.alternarSidebar();
    }
  }

  protected fecharDrawer(): void {
    this.drawerAberto.set(false);
  }

  protected trocarUnidade(id: number): void {
    this.unidadeAtual?.selecionar(id);
  }

  protected abrirBusca(): void {
    if (this.dialog.getDialogById('busca-global')) return;
    this.dialog.open(BuscaGlobal, {
      id: 'busca-global',
      width: '640px',
      maxWidth: '94vw',
      position: { top: '12vh' },
      autoFocus: 'input',
      ariaLabel: 'Busca global',
    });
  }

  protected atalho(e: KeyboardEvent): void {
    const tecla = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && tecla === 'b') {
      e.preventDefault();
      this.alternarMenu();
    } else if ((e.ctrlKey || e.metaKey) && !e.altKey && tecla === 'k') {
      e.preventDefault();
      this.abrirBusca();
    } else if (tecla === 'escape' && this.modoDrawer() && this.drawerAberto()) {
      this.fecharDrawer();
    }
  }
}
