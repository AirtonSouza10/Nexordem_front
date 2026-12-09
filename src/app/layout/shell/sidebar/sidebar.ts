import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Perfil, UsuarioLogado } from '../../../core/models/auth.models';
import { environment } from '../../../../environments/environment';
import { menuDoPerfil } from '../menu';

export const NOME_PERFIL: Record<Perfil, string> = {
  SUPER_ADMIN: 'Super administrador',
  GESTOR: 'Gestor',
  PRESIDENTE_COMISSAO: 'Presidente de comissão',
  EQUIPE_EVENTO: 'Equipe de evento',
};

/** Menu lateral navy: expandido (logo + rotulos) ou recolhido (simbolo + icones com tooltip). */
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
  /** Emitido ao clicar em um item (no modo drawer o menu fecha). */
  readonly navegou = output<void>();

  protected readonly secoes = computed(() => menuDoPerfil(this.usuario()?.perfil));
  protected readonly versao = environment.versao;
  protected readonly nomePerfil = NOME_PERFIL;

  protected readonly iniciais = computed(() => {
    const partes = (this.usuario()?.nome ?? '').trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return '?';
    const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
    return (partes[0][0] + ultima).toUpperCase();
  });
}
