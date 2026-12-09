import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import {
  AcaoDuplicado,
  BaseLegalLgpd,
  CampoImportacao,
  CAMPOS_IMPORTACAO,
  CategoriaContato,
  ConfiguracaoImportacao,
  DICA_BASE_LEGAL,
  ImportacaoContatos,
  ImportarPessoas,
  NOME_BASE_LEGAL,
  OpcoesImportarPessoas,
  PreviaImportacao,
  ResultadoImportacaoPessoas,
  SituacaoLinha,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { EmptyState, FileUpload, PageHeader, StatusBadge } from '../../shared/ui';
import { ChipCategoria } from './chip-categoria';
import { MailingService } from './mailing.service';

/** "Área de atuação" -> "areaDeAtuacao" (mesma regra do backend). */
export function chaveExtra(coluna: string): string {
  const n = coluna
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let k = n.map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join('');
  if (!k || !/^[a-z]/.test(k)) k = 'campo' + k;
  k = k.slice(0, 40);
  const reservadas = [
    'nome',
    'primeiroNome',
    'email',
    'telefone',
    'organizacao',
    'cargo',
    'cidade',
    'uf',
    'categoria',
    'id',
  ];
  return reservadas.includes(k) ? k + 'Extra' : k;
}

@Component({
  selector: 'app-importar-contatos',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    RouterLink,
    MatTabsModule,
    MatStepperModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatRadioModule,
    MatChipsModule,
    MatTableModule,
    PageHeader,
    FileUpload,
    EmptyState,
    StatusBadge,
    ChipCategoria,
  ],
  templateUrl: './importar-contatos.html',
  styleUrls: ['../../shared/lista.scss', './importar-contatos.scss'],
})
export class ImportarContatos {
  protected readonly service = inject(MailingService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly unidadeAtual = inject(UnidadeAtualService);

  protected readonly campos = CAMPOS_IMPORTACAO;
  protected readonly bases: BaseLegalLgpd[] = ['CONSENTIMENTO', 'LEGITIMO_INTERESSE', 'OUTRO'];
  protected readonly nomeBase = NOME_BASE_LEGAL;
  protected readonly dicaBase = DICA_BASE_LEGAL;
  protected readonly exemploVariavel = '{{contato.areaDeAtuacao}}';
  protected readonly colunasPrevia = ['linha', 'contato', 'categoria', 'situacao'];
  protected readonly limiteLinhas = 500;
  protected readonly nomeSituacao: Record<string, string> = {
    NOVO: 'Novo',
    ATUALIZAR: 'Atualizar',
    IGNORAR: 'Ignorado',
    ERRO: 'Erro',
  };
  protected readonly tomSituacao: Record<string, string> = {
    NOVO: 'CONFIRMADO',
    ATUALIZAR: 'EM_ANDAMENTO',
    IGNORAR: 'INATIVO',
    ERRO: 'FALHA',
  };

  protected readonly categorias = signal<CategoriaContato[]>([]);
  protected readonly carregandoCategorias = signal(true);
  protected readonly categoriasAtivas = computed(() => this.categorias().filter((c) => c.ativo));

  // ---- planilha ----
  protected readonly enviando = signal(false);
  protected readonly importacao = signal<ImportacaoContatos | null>(null);
  protected readonly mapeamento = signal<Partial<Record<CampoImportacao, number>>>({});
  protected readonly extras = signal<Record<number, string>>({});
  protected readonly categoriaId = signal<number | null>(null);
  protected readonly criarCategorias = signal(true);
  protected readonly acaoDuplicado = signal<AcaoDuplicado>('IGNORAR');
  protected readonly baseLegal = signal<BaseLegalLgpd | null>(null);
  protected readonly confirmaConsentimento = signal(false);
  protected readonly analisando = signal(false);
  protected readonly confirmando = signal(false);
  protected readonly previaPlanilha = signal<PreviaImportacao | null>(null);
  protected readonly resultado = signal<PreviaImportacao | null>(null);
  protected readonly filtroSituacao = signal<SituacaoLinha | null>(null);

  protected readonly colunasLivres = computed(() => {
    const imp = this.importacao();
    if (!imp) return [];
    const usadas = new Set(Object.values(this.mapeamento()));
    return imp.colunas.map((_, i) => i).filter((i) => !usadas.has(i));
  });

  protected readonly regrasOk = computed(
    () =>
      !!this.baseLegal() &&
      (this.baseLegal() !== 'CONSENTIMENTO' || this.confirmaConsentimento()) &&
      (this.categoriaId() !== null || this.mapeamento()['categoria'] !== undefined),
  );

  protected readonly linhasFiltradasTodas = computed(() => {
    const p = this.previaPlanilha();
    const f = this.filtroSituacao();
    return p ? p.linhas.filter((l) => !f || l.situacao === f) : [];
  });
  protected readonly linhasFiltradas = computed(() =>
    this.linhasFiltradasTodas().slice(0, this.limiteLinhas),
  );

  // ---- pessoas ----
  protected readonly opcoes = signal<OpcoesImportarPessoas | null>(null);
  protected readonly pessoas = signal<ImportarPessoas>(this.pessoasVazio(0));
  protected readonly resultadoPessoas = signal<ResultadoImportacaoPessoas | null>(null);
  protected readonly pessoasImportadas = signal(false);
  protected readonly processandoPessoas = signal(false);
  protected readonly pessoasOk = computed(() => {
    const p = this.pessoas();
    return (
      !!p.categoriaId &&
      !!p.baseLegalLgpd &&
      p.comissaoIds.length + p.eventoIds.length + p.tipos.length > 0
    );
  });

  constructor() {
    effect(() => {
      const id = this.unidadeAtual.id();
      if (!id) return;
      untracked(() => {
        this.carregandoCategorias.set(true);
        this.service.categorias(id).subscribe({
          next: (l) => {
            this.categorias.set(l);
            this.carregandoCategorias.set(false);
          },
          error: () => this.carregandoCategorias.set(false),
        });
        this.opcoes.set(null);
        this.service.opcoesPessoas(id).subscribe((o) => this.opcoes.set(o));
        this.pessoas.set(this.pessoasVazio(id));
        this.resultadoPessoas.set(null);
        this.pessoasImportadas.set(false);
      });
    });
  }

  // ------------------------------ planilha ------------------------------

  enviar(arquivo: File): void {
    this.enviando.set(true);
    this.service.enviarPlanilha(this.unidadeAtual.id()!, arquivo).subscribe({
      next: (imp) => {
        this.importacao.set(imp);
        this.mapeamento.set({ ...imp.sugestao });
        this.extras.set({});
        this.previaPlanilha.set(null);
        this.enviando.set(false);
      },
      error: () => this.enviando.set(false),
    });
  }

  mapear(campo: CampoImportacao, coluna: number | undefined): void {
    this.mapeamento.update((m) => {
      const novo = { ...m };
      // uma coluna so alimenta um campo
      for (const k of Object.keys(novo) as CampoImportacao[]) {
        if (coluna !== undefined && novo[k] === coluna) delete novo[k];
      }
      if (coluna === undefined) delete novo[campo];
      else novo[campo] = coluna;
      return novo;
    });
    if (coluna !== undefined) {
      this.extras.update((e) => {
        const n = { ...e };
        delete n[coluna];
        return n;
      });
    }
  }

  colunaUsada(i: number): boolean {
    return Object.values(this.mapeamento()).includes(i) || this.extras()[i] !== undefined;
  }

  sugestaoChave(coluna: string): string {
    return chaveExtra(coluna);
  }

  alternarExtra(i: number, marcado: boolean): void {
    this.extras.update((e) => {
      const n = { ...e };
      if (marcado) n[i] = chaveExtra(this.importacao()!.colunas[i]);
      else delete n[i];
      return n;
    });
  }

  renomearExtra(i: number, ev: Event): void {
    const v = (ev.target as HTMLInputElement).value;
    this.extras.update((e) => ({ ...e, [i]: v }));
  }

  private configuracao(): ConfiguracaoImportacao {
    return {
      mapeamento: this.mapeamento(),
      extras: this.extras(),
      categoriaId: this.categoriaId(),
      criarCategorias: this.criarCategorias(),
      acaoDuplicado: this.acaoDuplicado(),
      baseLegalLgpd: this.baseLegal(),
    };
  }

  previa(passos: MatStepper): void {
    this.analisando.set(true);
    this.service.previaImportacao(this.importacao()!.id, this.configuracao()).subscribe({
      next: (p) => {
        this.previaPlanilha.set(p);
        this.filtroSituacao.set(p.erros ? 'ERRO' : null);
        this.analisando.set(false);
        setTimeout(() => passos.next());
      },
      error: () => this.analisando.set(false),
    });
  }

  confirmar(passos: MatStepper): void {
    this.confirmando.set(true);
    this.service.confirmarImportacao(this.importacao()!.id, this.configuracao()).subscribe({
      next: (r) => {
        this.resultado.set(r);
        this.confirmando.set(false);
        this.notificacao.sucesso(`${r.novos} contato(s) criado(s) e ${r.atualizar} atualizado(s).`);
        setTimeout(() => passos.next());
      },
      error: () => this.confirmando.set(false),
    });
  }

  recomecar(passos: MatStepper): void {
    this.importacao.set(null);
    this.mapeamento.set({});
    this.extras.set({});
    this.previaPlanilha.set(null);
    this.resultado.set(null);
    this.confirmaConsentimento.set(false);
    passos.reset();
  }

  // ------------------------------ pessoas ------------------------------

  private pessoasVazio(unidadeId: number): ImportarPessoas {
    return {
      unidadeId,
      categoriaId: null,
      comissaoIds: [],
      eventoIds: [],
      tipos: [],
      acaoDuplicado: 'IGNORAR',
      baseLegalLgpd: 'LEGITIMO_INTERESSE',
    };
  }

  pessoasCampo<K extends keyof ImportarPessoas>(campo: K, valor: ImportarPessoas[K]): void {
    this.pessoas.update((p) => ({ ...p, [campo]: valor }));
    this.resultadoPessoas.set(null);
    this.pessoasImportadas.set(false);
  }

  previaPessoas(): void {
    this.processandoPessoas.set(true);
    this.service.previaPessoas(this.pessoas()).subscribe({
      next: (r) => {
        this.resultadoPessoas.set(r);
        this.processandoPessoas.set(false);
      },
      error: () => this.processandoPessoas.set(false),
    });
  }

  importarPessoas(): void {
    this.processandoPessoas.set(true);
    this.service.importarPessoas(this.pessoas()).subscribe({
      next: (r) => {
        this.resultadoPessoas.set(r);
        this.pessoasImportadas.set(true);
        this.processandoPessoas.set(false);
        this.notificacao.sucesso(
          `${r.novos} contato(s) criado(s) e ${r.atualizados} atualizado(s).`,
        );
      },
      error: () => this.processandoPessoas.set(false),
    });
  }
}
