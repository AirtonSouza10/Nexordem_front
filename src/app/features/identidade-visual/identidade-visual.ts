import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { forkJoin, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  Logotipo,
  LogotiposEfetivos,
  LogotipoEfetivo,
  NOME_VARIANTE,
  OrigemLogotipo,
  VarianteLogotipo,
} from '../../core/models/logotipos.models';
import { LOGO_NEXORDEM } from '../../core/logotipos/logotipo-fallback';
import { urlArquivo } from '../../shared/arquivos';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { EmptyState, FileUpload, PageHeader, confirmar } from '../../shared/ui';
import { UnidadesService } from '../unidades/unidades.service';
import { LogotiposAtivosService } from '../../core/logotipos/logotipos-ativos.service';
import { LogotiposService } from './logotipos.service';
import { PreviaIdentidade } from './previa-identidade';

type VariantePrincipal = Exclude<VarianteLogotipo, 'PARCEIRO'>;

interface CartaoVariante {
  variante: VariantePrincipal;
  titulo: string;
  descricao: string;
  padrao: Logotipo | null;
  outros: Logotipo[];
  efetivo: LogotipoEfetivo | null;
}

const DESCRICOES: Record<VariantePrincipal, string> = {
  PRINCIPAL:
    'Versão colorida para fundo claro: certificados, relatórios, e-mails e páginas públicas.',
  FUNDO_ESCURO:
    'Versão clara/branca para fundos escuros, como o menu lateral e cabeçalhos escuros.',
  SIMBOLO: 'Só o símbolo, sem o nome: menu recolhido, ícones e marca d’água.',
  MONOCROMATICO: 'Uma cor só (preto): impressão em preto e branco e listas de presença.',
};

const VARIANTES: VariantePrincipal[] = ['PRINCIPAL', 'FUNDO_ESCURO', 'SIMBOLO', 'MONOCROMATICO'];
const MAX_BYTES = 2 * 1024 * 1024;
const ACEITAR = '.svg,.png,.jpg,.jpeg,.webp';

/** Configuracoes > Identidade visual: logotipos do cliente por unidade (o do Nexordem e fixo). */
@Component({
  selector: 'app-identidade-visual',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatSelectModule,
    MatTooltipModule,
    PageHeader,
    FileUpload,
    EmptyState,
    PreviaIdentidade,
  ],
  templateUrl: './identidade-visual.html',
  styleUrl: './identidade-visual.scss',
})
export class IdentidadeVisual {
  private readonly api = inject(LogotiposService);
  private readonly dialog = inject(MatDialog);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  /** Menu lateral: atualiza o logo apos qualquer alteracao. */
  private readonly logotiposDoMenu = inject(LogotiposAtivosService);
  protected readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly unidades = toSignal(
    inject(UnidadesService)
      .ativas()
      .pipe(map((p) => p.content)),
    { initialValue: [] },
  );

  /** null = logotipos gerais do cliente (so super administrador). */
  protected readonly escopo = signal<number | null>(null);
  protected readonly carregando = signal(true);
  protected readonly enviando = signal<string | null>(null);
  protected readonly logotipos = signal<Logotipo[]>([]);
  protected readonly efetivos = signal<LogotiposEfetivos | null>(null);

  private readonly uploaders = viewChildren(FileUpload);

  protected readonly aceitar = ACEITAR;
  /** Valor do seletor: 0 = geral do cliente (mat-select nao lida bem com null). */
  protected readonly valorEscopo = computed(() => this.escopo() ?? 0);
  protected readonly maxBytes = MAX_BYTES;
  protected readonly nomeVariante = NOME_VARIANTE;

  protected readonly nomeEscopo = computed(() => {
    const id = this.escopo();
    return id == null ? 'Geral do cliente' : (this.unidades().find((u) => u.id === id)?.nome ?? '');
  });

  protected readonly cartoes = computed<CartaoVariante[]>(() => {
    const lista = this.logotipos();
    const ef = this.efetivos();
    return VARIANTES.map((v) => {
      const daVariante = lista.filter((l) => l.variante === v);
      return {
        variante: v,
        titulo: NOME_VARIANTE[v],
        descricao: DESCRICOES[v],
        padrao: daVariante.find((l) => l.padrao) ?? null,
        outros: daVariante.filter((l) => !l.padrao),
        efetivo: ef ? this.efetivoDe(ef, v) : null,
      };
    });
  });

  protected readonly parceiros = computed(() =>
    this.logotipos().filter((l) => l.variante === 'PARCEIRO'),
  );
  protected readonly parceirosHerdados = computed(() =>
    this.parceiros().length === 0 ? (this.efetivos()?.parceiros ?? []) : [],
  );

  constructor() {
    // escopo inicial: geral (super admin) ou a unidade atual (gestor)
    effect(() => {
      const atual = this.unidadeAtual.id();
      if (!this.superAdmin && atual != null && this.escopo() == null) {
        untracked(() => this.escopo.set(atual));
      }
    });
    effect(() => {
      const escopo = this.escopo();
      if (!this.superAdmin && escopo == null) return;
      untracked(() => this.carregar(escopo));
    });
  }

  protected url(caminho: string | null | undefined): string | null {
    return urlArquivo(caminho);
  }

  protected srcHerdado(c: CartaoVariante): string {
    return (c.efetivo?.url && urlArquivo(c.efetivo.url)) || LOGO_NEXORDEM[c.variante];
  }

  protected origem(e: LogotipoEfetivo | null): string {
    const nomes: Record<OrigemLogotipo, string> = {
      UNIDADE: 'desta unidade',
      UNIDADE_SUPERIOR: 'da unidade superior',
      CLIENTE: 'geral do cliente',
      NEXORDEM: 'do Nexordem (padrão do sistema)',
    };
    return e ? nomes[e.origem] : '';
  }

  protected enviar(variante: VarianteLogotipo, arquivo: File): void {
    this.enviando.set(variante);
    this.api
      .enviar({ arquivo, variante, unidadeId: this.escopo(), padrao: variante !== 'PARCEIRO' })
      .subscribe({
        next: (l) => {
          this.enviando.set(null);
          this.notificacao.sucesso(`Logotipo “${l.nome}” salvo.`);
          this.uploaders().forEach((u) => u.limpar());
          for (const aviso of l.avisos ?? []) this.notificacao.aviso(aviso);
          this.carregar(this.escopo(), true);
        },
        error: () => this.enviando.set(null),
      });
  }

  protected definirPadrao(l: Logotipo): void {
    this.api.definirPadrao(l.id).subscribe(() => {
      this.notificacao.sucesso(`“${l.nome}” agora é o padrão.`);
      this.carregar(this.escopo(), true);
    });
  }

  protected remover(l: Logotipo): void {
    confirmar(this.dialog, {
      titulo: 'Remover logotipo?',
      mensagem: l.padrao
        ? `“${l.nome}” é o padrão. Se houver outra versão desta variante, ela passa a ser usada; se não, vale o logotipo herdado.`
        : `“${l.nome}” deixa de aparecer nesta unidade.`,
      confirmar: 'Remover',
      perigo: true,
    }).subscribe((ok) => {
      if (!ok) return;
      this.api.remover(l.id).subscribe(() => {
        this.notificacao.sucesso('Logotipo removido.');
        this.carregar(this.escopo(), true);
      });
    });
  }

  protected trocarEscopo(valor: number): void {
    this.escopo.set(valor === 0 ? null : valor);
  }

  private carregar(unidadeId: number | null, alterou = false): void {
    if (alterou) this.logotiposDoMenu.recarregar();
    this.carregando.set(true);
    this.uploaders().forEach((u) => u.limpar());
    forkJoin([this.api.listar(unidadeId), this.api.efetivos(unidadeId)]).subscribe({
      next: ([lista, efetivos]) => {
        this.logotipos.set(lista);
        this.efetivos.set(efetivos);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  private efetivoDe(e: LogotiposEfetivos, v: VariantePrincipal): LogotipoEfetivo {
    return {
      PRINCIPAL: e.principal,
      FUNDO_ESCURO: e.fundoEscuro,
      SIMBOLO: e.simbolo,
      MONOCROMATICO: e.monocromatico,
    }[v];
  }
}
