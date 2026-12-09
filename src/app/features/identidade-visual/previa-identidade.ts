import { Component, computed, input } from '@angular/core';
import { LogotiposEfetivos } from '../../core/models/logotipos.models';
import {
  logoParaFundoEscuro,
  simboloParaFundoEscuro,
  srcLogotipo,
} from '../../core/logotipos/logotipo-fallback';
import { urlArquivo } from '../../shared/arquivos';

/** Pre-visualizacao ao vivo: menu expandido/recolhido, cabecalho de e-mail e certificado de exemplo. */
@Component({
  selector: 'app-previa-identidade',
  template: `
    <p class="legenda">Menu lateral</p>
    <div class="menus">
      <div class="menu expandido">
        <span class="logo" [class.chip]="escuro().emChip">
          <img [src]="escuro().src" [alt]="'Logotipo da ' + nomeUnidade()" />
        </span>
        <span class="item ativo"></span><span class="item"></span><span class="item curto"></span>
        @if (escuro().doCliente) {
          <small class="via">via Nexordem</small>
        }
      </div>
      <div class="menu recolhido">
        <span class="logo simbolo" [class.chip]="simbolo().emChip">
          <img [src]="simbolo().src" alt="Símbolo" />
        </span>
        <span class="item ativo"></span><span class="item"></span><span class="item"></span>
      </div>
    </div>

    <p class="legenda">Cabeçalho do e-mail</p>
    <div class="email">
      <div class="topo"><img [src]="principal()" [alt]="'Logotipo da ' + nomeUnidade()" /></div>
      <div class="corpo"><span></span><span></span><span class="curto"></span></div>
      <div class="rodape">{{ nomeUnidade() || 'Unidade' }} · Enviado via Nexordem</div>
    </div>

    <p class="legenda">Certificado</p>
    <div class="certificado">
      <img class="logo-cert" [src]="principal()" [alt]="'Logotipo da ' + nomeUnidade()" />
      <strong>CERTIFICADO</strong>
      <span class="nome">Maria Aparecida Souza</span>
      <span class="linha"></span><span class="linha curta"></span>
      @if (parceiros().length) {
        <div class="parceiros">
          @for (p of parceiros(); track p) {
            <img [src]="p" alt="Parceiro" />
          }
        </div>
      }
    </div>
  `,
  styleUrl: './previa-identidade.scss',
})
export class PreviaIdentidade {
  readonly efetivos = input<LogotiposEfetivos | null>(null);
  readonly nomeUnidade = input('');

  protected readonly escuro = computed(() => logoParaFundoEscuro(this.efetivos()));
  protected readonly simbolo = computed(() => simboloParaFundoEscuro(this.efetivos()));
  protected readonly principal = computed(() =>
    srcLogotipo(this.efetivos()?.principal, 'PRINCIPAL'),
  );
  protected readonly parceiros = computed(() =>
    (this.efetivos()?.parceiros ?? [])
      .slice(0, 4)
      .map((p) => urlArquivo(p.url))
      .filter((u): u is string => !!u),
  );
}
