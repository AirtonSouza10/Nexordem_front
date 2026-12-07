import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Perfil } from '../../core/models/auth.models';

interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: string;
  perfis?: Perfil[];
}

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);

  protected readonly celular = toSignal(
    inject(BreakpointObserver)
      .observe(Breakpoints.Handset)
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  private readonly itens: ItemMenu[] = [
    { rota: '/inicio', rotulo: 'Início', icone: 'dashboard' },
    { rota: '/eventos', rotulo: 'Eventos', icone: 'event' },
    { rota: '/comissoes', rotulo: 'Comissões', icone: 'groups', perfis: ['SUPER_ADMIN', 'GESTOR'] },
    { rota: '/inscricoes', rotulo: 'Inscrições', icone: 'how_to_reg', perfis: ['SUPER_ADMIN', 'GESTOR'] },
    { rota: '/pessoas', rotulo: 'Pessoas', icone: 'badge', perfis: ['SUPER_ADMIN', 'GESTOR'] },
    { rota: '/unidades', rotulo: 'Unidades', icone: 'apartment', perfis: ['SUPER_ADMIN', 'GESTOR'] },
    { rota: '/descontos-padrao', rotulo: 'Descontos padrão', icone: 'sell', perfis: ['SUPER_ADMIN', 'GESTOR'] },
    { rota: '/modelos-email', rotulo: 'Modelos de e-mail', icone: 'mail', perfis: ['SUPER_ADMIN', 'GESTOR'] },
    { rota: '/modelos-certificado', rotulo: 'Modelos de certificado', icone: 'workspace_premium', perfis: ['SUPER_ADMIN', 'GESTOR'] },
    { rota: '/tipos-pessoa', rotulo: 'Tipos de pessoa', icone: 'category', perfis: ['SUPER_ADMIN'] },
    {
      rota: '/categorias-participante',
      rotulo: 'Categorias de participante',
      icone: 'style',
      perfis: ['SUPER_ADMIN'],
    },
    { rota: '/gestores', rotulo: 'Gestores', icone: 'manage_accounts', perfis: ['SUPER_ADMIN'] },
    { rota: '/auditoria', rotulo: 'Auditoria', icone: 'history', perfis: ['SUPER_ADMIN'] },
  ];

  protected readonly menu = computed(() =>
    this.itens.filter((i) => !i.perfis || this.auth.temPerfil(...i.perfis)),
  );

  protected readonly nomePerfil: Record<Perfil, string> = {
    SUPER_ADMIN: 'Super administrador',
    GESTOR: 'Gestor',
    PRESIDENTE_COMISSAO: 'Presidente de comissão',
    EQUIPE_EVENTO: 'Equipe de evento',
  };
}
