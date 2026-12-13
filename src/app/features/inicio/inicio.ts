import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { Router } from '@angular/router';
import { map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { Pagina } from '../../core/models/auth.models';
import { DashboardUnidade } from '../dashboard/dashboard';
import { EmptyState } from '../../shared/ui/empty-state';

interface Unidade {
  id: number;
  nome: string;
  tipo: 'SEDE' | 'SUBSECAO';
  cidade: string;
  unidadePaiNome: string | null;
}

@Component({
  selector: 'app-inicio',
  imports: [MatCardModule, MatListModule, DashboardUnidade, EmptyState],
  template: `
    @if (master) {
      <h1>Olá, {{ auth.usuario()?.nome }}</h1>
      <app-empty-state
        icone="apartment"
        titulo="Painel do administrador master em preparação"
        descricao="Aqui você vai cadastrar as empresas e liberar os sistemas de cada uma. Esta área chega numa próxima versão."
      />
    } @else if (painel) {
      <app-dashboard />
    } @else {
      <h1>Olá, {{ auth.usuario()?.nome }}</h1>
      <mat-card appearance="outlined">
        <mat-card-header>
          <mat-card-title>Unidades que você acessa</mat-card-title>
        </mat-card-header>
        <mat-card-content>
          <mat-list>
            @for (u of unidades(); track u.id) {
              <mat-list-item>
                <span matListItemTitle>{{ u.nome }}</span>
                <span matListItemLine>
                  {{ u.tipo === 'SEDE' ? 'Sede' : 'Subseção' }} · {{ u.cidade }}
                </span>
              </mat-list-item>
            } @empty {
              <p>Nenhuma unidade vinculada.</p>
            }
          </mat-list>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: `
    h1 {
      margin: 0 0 var(--nx-space-4);
      font-family: var(--nx-font-display);
      font-size: var(--nx-text-3xl);
      font-weight: var(--nx-weight-semibold);
      color: var(--nx-primary);
    }
  `,
})
export class Inicio {
  protected readonly auth = inject(AuthService);

  constructor() {
    // quem so trabalha com eventos vai direto para a lista de eventos
    if (this.auth.temPerfil('EQUIPE_EVENTO'))
      inject(Router).navigate(['/eventos'], { replaceUrl: true });
    // o marketing so usa o Mailing
    if (this.auth.temPerfil('MARKETING'))
      inject(Router).navigate(['/mailing'], { replaceUrl: true });
  }

  /** O administrador master (dono da plataforma) nao usa os sistemas das empresas. */
  protected readonly master = this.auth.temPerfil('ADMIN_MASTER');
  /** Administradores e gestores veem o painel da unidade. */
  protected readonly painel = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR');
  protected readonly unidades = toSignal(
    this.master
      ? of([] as Unidade[])
      : inject(HttpClient)
          .get<Pagina<Unidade>>(`${environment.apiUrl}/unidades`, { params: { size: 100 } })
          .pipe(map((p) => p.content)),
    { initialValue: [] as Unidade[] },
  );
}
