import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { firstValueFrom } from 'rxjs';
import {
  AcaoMigracao,
  ItemMigracao,
  NOME_FINALIDADE,
  RelatorioMigracao,
  ROTULO_FINALIDADE_EVENTO,
} from '../../core/models/emails.models';
import { EmailsService } from './emails.service';

const ROTULO_ACAO: Record<AcaoMigracao, string> = {
  MIGRAR: 'Vira template',
  SUBSTITUIDO_PELA_FABRICA: 'Substituído pelo de fábrica',
  JA_MIGRADO: 'Já migrado',
};

/**
 * Migração dos modelos antigos para os templates: mostra a simulação (o que acontece com cada modelo, se o e-mail
 * sai igual e as variáveis que não existem mais) e migra quando o administrador confirma. Fecha com true se migrou.
 */
@Component({
  selector: 'app-migracao-dialog',
  imports: [DatePipe, MatButtonModule, MatDialogModule, MatIconModule, MatProgressBarModule],
  template: `
    <h2 mat-dialog-title>
      {{ relatorio()?.simulacao === false ? 'Migração concluída' : 'Migrar modelos antigos' }}
    </h2>
    @if (carregando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }
    <mat-dialog-content>
      @if (relatorio(); as r) {
        <p class="intro">
          @if (r.simulacao) {
            Simulação: nada foi gravado ainda. Cada modelo antigo vira um template do editor, e os
            eventos continuam recebendo o mesmo e-mail. O modelo antigo fica guardado, só para
            consulta.
          } @else {
            Pronto. Os templates já estão valendo nos próximos envios. Baixe o relatório para
            guardar.
          }
        </p>
        <ul class="numeros" role="list">
          <li>
            <strong>{{ r.simulacao ? r.aMigrar - r.substituidosPelaFabrica : r.migrados }}</strong>
            {{ r.simulacao ? 'viram template' : 'viraram template' }}
          </li>
          <li>
            <strong>{{ r.substituidosPelaFabrica }}</strong> substituídos pelos de fábrica
          </li>
          <li>
            <strong>{{ r.jaMigrados }}</strong> já migrados
          </li>
          <li [class.alerta]="r.comDiferencas">
            <strong>{{ r.comDiferencas }}</strong> com diferença no e-mail
          </li>
          <li [class.alerta]="r.comVariaveisDesconhecidas">
            <strong>{{ r.comVariaveisDesconhecidas }}</strong> com variável desconhecida
          </li>
        </ul>
        <div class="tabela" role="region" aria-label="Modelos" tabindex="0">
          <table>
            <thead>
              <tr>
                <th scope="col">Modelo</th>
                <th scope="col">Antes</th>
                <th scope="col">Depois</th>
                <th scope="col">Conferência</th>
              </tr>
            </thead>
            <tbody>
              @for (i of r.itens; track i.modeloId) {
                <tr [class.apagado]="i.acao === 'JA_MIGRADO'">
                  <td>
                    <strong>{{ i.nome }}</strong>
                    <span class="secundario">{{ i.unidadeNome ?? 'Sistema todo' }}</span>
                    @if (!i.ativo) {
                      <span class="selo">Desativado</span>
                    }
                  </td>
                  <td>{{ nomeAntigo[i.finalidadeAntiga] }}</td>
                  <td>
                    <span class="acao" [attr.data-acao]="i.acao">{{ rotuloAcao[i.acao] }}</span>
                    @if (i.finalidades.length) {
                      <span class="secundario">{{ finalidades(i) }}</span>
                    }
                    @if (i.padrao) {
                      <span class="selo destaque"
                        >Padrão {{ i.unidadeId ? 'da unidade' : 'do sistema' }}</span
                      >
                    }
                    @if (i.escopo === 'EVENTO_DIVULGACAO') {
                      <span class="selo">Divulgação</span>
                    }
                  </td>
                  <td>
                    @if (i.acao === 'MIGRAR') {
                      @if (i.identico) {
                        <span class="ok"
                          ><mat-icon aria-hidden="true">check_circle</mat-icon> Sai igual</span
                        >
                      } @else {
                        <span class="atencao"
                          ><mat-icon aria-hidden="true">warning</mat-icon> Muda no e-mail</span
                        >
                        <ul class="detalhes">
                          @for (d of i.diferencas; track d) {
                            <li>{{ d }}</li>
                          }
                        </ul>
                      }
                      @for (v of i.variaveisDesconhecidas; track v) {
                        <span class="atencao"
                          ><mat-icon aria-hidden="true">data_object</mat-icon> {{ v }}</span
                        >
                      }
                    } @else {
                      <span class="secundario">{{ i.observacao }}</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4">Nenhum modelo antigo cadastrado.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="secundario rodape">Gerado em {{ r.geradoEm | date: 'dd/MM/yyyy HH:mm' }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="baixar()" [disabled]="!relatorio()">
        <mat-icon>download</mat-icon> Baixar relatório (JSON)
      </button>
      <span class="espaco"></span>
      @if (relatorio()?.simulacao !== false) {
        <button mat-button mat-dialog-close type="button">Cancelar</button>
        <button
          mat-flat-button
          type="button"
          (click)="migrar()"
          [disabled]="!pendentes() || carregando()"
        >
          <mat-icon>move_up</mat-icon> Migrar {{ pendentes() }} modelo(s)
        </button>
      } @else {
        <button mat-flat-button type="button" [mat-dialog-close]="true">Fechar</button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .intro {
      margin-top: 0;
    }
    .numeros {
      list-style: none;
      padding: 0;
      margin: 0 0 16px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .numeros li {
      padding: 6px 12px;
      border-radius: 8px;
      background: var(--nx-neutral-50, #f4f6fa);
      font-size: 13px;
    }
    .numeros li.alerta {
      background: #fef3c7;
      color: #92400e;
    }
    .tabela {
      overflow-x: auto;
      border: 1px solid var(--nx-border);
      border-radius: 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th,
    td {
      text-align: left;
      vertical-align: top;
      padding: 8px 10px;
      border-bottom: 1px solid var(--nx-border);
    }
    th {
      background: var(--nx-neutral-50, #f4f6fa);
      font-weight: 600;
    }
    td > span {
      display: block;
    }
    tr.apagado {
      color: var(--nx-text-muted);
    }
    .secundario {
      color: var(--nx-text-muted);
      font-size: 12px;
    }
    .selo {
      display: inline-block !important;
      margin: 4px 4px 0 0;
      padding: 1px 8px;
      border-radius: 999px;
      font-size: 11px;
      background: var(--nx-neutral-100, #e9edf3);
    }
    .selo.destaque {
      background: #d1fae5;
      color: #065f46;
    }
    .acao {
      font-weight: 600;
    }
    .ok,
    .atencao {
      display: inline-flex !important;
      align-items: center;
      gap: 4px;
    }
    .ok {
      color: #067647;
    }
    .atencao {
      color: #b54708;
    }
    .ok mat-icon,
    .atencao mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }
    .detalhes {
      margin: 4px 0 0;
      padding-left: 18px;
      color: var(--nx-text-muted);
    }
    .rodape {
      margin: 8px 0 0;
    }
    .espaco {
      flex: 1;
    }
  `,
})
export class MigracaoDialog implements OnInit {
  private readonly emails = inject(EmailsService);
  private readonly ref = inject(MatDialogRef<MigracaoDialog, boolean>);

  protected readonly nomeAntigo = NOME_FINALIDADE;
  protected readonly rotuloAcao = ROTULO_ACAO;
  protected readonly relatorio = signal<RelatorioMigracao | null>(null);
  protected readonly carregando = signal(true);
  protected readonly pendentes = computed(
    () => this.relatorio()?.itens.filter((i) => i.acao !== 'JA_MIGRADO').length ?? 0,
  );

  async ngOnInit(): Promise<void> {
    try {
      this.relatorio.set(await firstValueFrom(this.emails.simularMigracao()));
    } catch {
      // erro avisado pelo interceptor
    } finally {
      this.carregando.set(false);
    }
  }

  protected finalidades(i: ItemMigracao): string {
    return i.finalidades.map((f) => ROTULO_FINALIDADE_EVENTO[f]).join(', ');
  }

  protected async migrar(): Promise<void> {
    this.carregando.set(true);
    try {
      this.relatorio.set(await firstValueFrom(this.emails.migrar()));
      this.ref.disableClose = true;
    } catch {
      // erro avisado pelo interceptor
    } finally {
      this.carregando.set(false);
    }
  }

  protected baixar(): void {
    const r = this.relatorio();
    if (!r) return;
    const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `migracao-modelos-email-${r.geradoEm.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
}
