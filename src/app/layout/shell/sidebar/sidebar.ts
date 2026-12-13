import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  logoParaFundoEscuro,
  simboloParaFundoEscuro,
} from '../../../core/logotipos/logotipo-fallback';
import { Perfil, UsuarioLogado } from '../../../core/models/auth.models';
import { LogotiposEfetivos } from '../../../core/models/logotipos.models';
import { environment } from '../../../../environments/environment';
import { menuDoPerfil } from '../menu';

export const NOME_PERFIL: Record<Perfil, string> = {
  ADMIN_MASTER: 'Administrador master',
  SUPER_ADMIN: 'Super administrador',
  GESTOR: 'Gestor',
  PRESIDENTE_COMISSAO: 'Presidente de comissão',
  MARKETING: 'Marketing',
  EQUIPE_EVENTO: 'Equipe de evento',
};

/**
 * Menu lateral navy: expandido (logo + rotulos) ou recolhido (simbolo + icones com tooltip).
 * No topo vai o logotipo do cliente (unidade -> superior -> geral); sem logotipo do cliente, o Nexordem.
 * Com logo do cliente, o rodape mostra "via Nexordem".
 */
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  host: {
    '[class.recolhida]': 'recolhida()',
    role: 'navigation',
    'aria-label': 'Menu principal',
  },
})
export class Sidebar {
  readonly usuario = input<UsuarioLogado | null>(null);
  readonly unidadeAtiva = input<string | null>(null);
  readonly recolhida = input(false);
  /** Logotipos efetivos da unidade ativa (null = ainda nao carregou: usa o Nexordem). */
  readonly logotipos = input<LogotiposEfetivos | null>(null);
  /** Emitido ao clicar em um item (no modo drawer o menu fecha). */
  readonly navegou = output<void>();

  protected readonly secoes = computed(() => menuDoPerfil(this.usuario()?.perfil));
  protected readonly versao = environment.versao;
  protected readonly nomePerfil = NOME_PERFIL;

  protected readonly logo = computed(() => logoParaFundoEscuro(this.logotipos()));
  protected readonly simbolo = computed(() => simboloParaFundoEscuro(this.logotipos()));
  protected readonly nomeMarca = computed(() =>
    this.logo().doCliente
      ? `Logotipo da ${this.logotipos()?.unidadeNome ?? 'instituição'}`
      : 'Nexordem',
  );

  protected readonly iniciais = computed(() => {
    const partes = (this.usuario()?.nome ?? '').trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return '?';
    const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
    return (partes[0][0] + ultima).toUpperCase();
  });
}
