import { Component, computed, input } from '@angular/core';
import { ehDoCliente, srcLogotipo } from '../../core/logotipos/logotipo-fallback';
import { logotiposPublicos } from '../../core/logotipos/logotipos-publicos';

/**
 * Logotipo (versao principal, fundo claro) da unidade organizadora numa pagina publica:
 * unidade -> superior -> geral do cliente -> Nexordem.
 */
@Component({
  selector: 'app-logo-publico',
  template: `
    @if (pronto()) {
      <img [src]="logo()" [alt]="nome()" [class.cliente]="doCliente()" />
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      min-width: 120px;
    }

    img {
      display: block;
      height: 40px;
      width: auto;
      max-width: min(260px, 60vw);
      object-fit: contain;
      object-position: left center;
    }

    /* Logo do cliente: brasoes costumam ser mais altos */
    img.cliente {
      height: auto;
      max-height: 52px;
    }
  `,
})
export class LogoPublico {
  /**
   * Unidade organizadora. null = logotipos gerais do cliente; undefined = a pagina ainda
   * esta descobrindo a unidade (o logo espera, para nao trocar de imagem na frente da pessoa).
   */
  readonly unidadeId = input<number | null | undefined>(null);

  private readonly logotipos = logotiposPublicos(() => this.unidadeId());

  /** Exibe assim que a consulta termina (com erro, vale o Nexordem). */
  protected readonly pronto = computed(
    () => this.unidadeId() !== undefined && !this.logotipos.isLoading(),
  );

  private readonly principal = computed(() =>
    this.logotipos.hasValue() ? this.logotipos.value().principal : null,
  );
  protected readonly doCliente = computed(() => ehDoCliente(this.principal()));
  protected readonly logo = computed(() => srcLogotipo(this.principal(), 'PRINCIPAL'));
  readonly nome = computed(() =>
    this.doCliente()
      ? `Logotipo da ${this.logotipos.value()?.unidadeNome ?? 'instituição'}`
      : 'Nexordem',
  );
}
