import { Component, computed, input } from '@angular/core';

export type TomStatus = 'sucesso' | 'alerta' | 'erro' | 'info' | 'neutro' | 'destaque';

/** Cor semantica de cada status usado no sistema. Status desconhecido = neutro. */
export const TOM_DO_STATUS: Record<string, TomStatus> = {
  // concluido / ok
  OK: 'sucesso',
  APROVADO: 'sucesso',
  CONFIRMADA: 'sucesso',
  CONFIRMADO: 'sucesso',
  VALIDO: 'sucesso',
  CONCLUIDA: 'sucesso',
  CONCLUIDO: 'sucesso',
  ENVIADO: 'sucesso',
  REGISTRADA: 'sucesso',
  ATIVO: 'sucesso',
  // publicado / em curso
  PUBLICADO: 'destaque',
  EM_ANDAMENTO: 'info',
  ENVIANDO: 'info',
  PROCESSANDO: 'info',
  AGENDADO: 'info',
  AGENDADA: 'info',
  SUBSTITUIDO: 'info',
  // pendencias
  PENDENTE: 'alerta',
  PENDENTE_PAGAMENTO: 'alerta',
  PENDENTE_APROVACAO: 'alerta',
  LISTA_ESPERA: 'alerta',
  FALTA_INTEGRANTES: 'alerta',
  CONCLUIDO_COM_FALHAS: 'alerta',
  CONCLUIDA_COM_FALHAS: 'alerta',
  PAUSADA: 'alerta',
  INSCRICOES_ENCERRADAS: 'alerta',
  JA_REGISTRADA: 'alerta',
  SEM_MARCACAO: 'alerta',
  NAO_CONFIRMADA: 'alerta',
  INVALIDO: 'alerta',
  // negativos
  CANCELADA: 'erro',
  CANCELADO: 'erro',
  RECUSADA: 'erro',
  RECUSADO: 'erro',
  REJEITADO: 'erro',
  FALHA: 'erro',
  REVOGADO: 'erro',
  ESTORNADO: 'erro',
  SEM_CONTATO: 'erro',
  NAO_ENCONTRADA: 'erro',
  BOUNCE: 'erro',
  // neutros
  RASCUNHO: 'neutro',
  INATIVO: 'neutro',
  FINALIZADO: 'neutro',
  NAO_CONSTA_FICHAS: 'neutro',
  DESCADASTRADO: 'neutro',
  IGNORADO_SUPRESSAO: 'neutro',
  IGNORADO_DUPLICADO: 'neutro',
};

/** Rotulos com acentuacao correta; os demais sao gerados a partir do codigo. */
const ROTULOS: Record<string, string> = {
  OK: 'OK',
  VALIDO: 'Válido',
  CONCLUIDA: 'Concluída',
  CONCLUIDO: 'Concluído',
  CONCLUIDO_COM_FALHAS: 'Concluído com falhas',
  PENDENTE_PAGAMENTO: 'Aguardando pagamento',
  PENDENTE_APROVACAO: 'Aguardando aprovação',
  LISTA_ESPERA: 'Lista de espera',
  INSCRICOES_ENCERRADAS: 'Inscrições encerradas',
  JA_REGISTRADA: 'Já registrada',
  SEM_MARCACAO: 'Sem marcação',
  NAO_CONFIRMADA: 'Não confirmada',
  NAO_ENCONTRADA: 'Não encontrada',
  NAO_CONSTA_FICHAS: 'Não consta nas fichas',
  SUBSTITUIDO: 'Substituído',
};

export function rotuloStatus(status: string): string {
  if (ROTULOS[status]) return ROTULOS[status];
  const t = status.toLowerCase().replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Selo de status com cor semantica: <app-status-badge status="CONFIRMADA" />. */
@Component({
  selector: 'app-status-badge',
  template: `<span class="ponto" aria-hidden="true"></span>{{ texto() }}`,
  host: { '[class]': '"tom-" + tom()', role: 'status' },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 10px;
      border-radius: var(--nx-radius-full);
      font-size: var(--nx-text-xs);
      font-weight: var(--nx-weight-semibold);
      line-height: 20px;
      white-space: nowrap;
      background: var(--nx-neutral-bg);
      color: var(--nx-neutral-text);
    }
    .ponto {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
    :host(.tom-sucesso) {
      background: var(--nx-success-bg);
      color: var(--nx-success-text);
    }
    :host(.tom-alerta) {
      background: var(--nx-warning-bg);
      color: var(--nx-warning-text);
    }
    :host(.tom-erro) {
      background: var(--nx-error-bg);
      color: var(--nx-error-text);
    }
    :host(.tom-info) {
      background: var(--nx-info-bg);
      color: var(--nx-info-text);
    }
    :host(.tom-destaque) {
      background: var(--nx-teal-50);
      color: var(--nx-teal-800);
    }
  `,
})
export class StatusBadge {
  readonly status = input.required<string>();
  /** Texto a exibir (por padrao, derivado do status). */
  readonly rotulo = input<string | null>(null);
  /** Forca uma cor (por padrao, a do mapa TOM_DO_STATUS). */
  readonly forcarTom = input<TomStatus | null>(null, { alias: 'tom' });

  protected readonly tom = computed(
    () => this.forcarTom() ?? TOM_DO_STATUS[this.status()] ?? 'neutro',
  );
  protected readonly texto = computed(() => this.rotulo() ?? rotuloStatus(this.status()));
}
