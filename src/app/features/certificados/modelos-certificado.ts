import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ModeloCertificado } from '../../core/models/certificados.models';
import { confirmar } from '../../shared/confirmacao-dialog';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EmptyState } from '../../shared/ui/empty-state';
import { FiltroChips, OpcaoFiltro } from '../../shared/ui/filtro-chips';
import { PageHeader } from '../../shared/ui/page-header';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { CertificadosService } from './certificados.service';
import {
  CATEGORIAS_CERTIFICADO,
  CategoriaCertificado,
  CertificadoTemplate,
  EditorCertificadoService,
  MigracaoModelo,
} from './editor-certificado/editor-certificado.service';
import { Orientacao } from './render/design-certificado';
import { filtrarGaleria, FiltrosGaleria, ordemGaleria } from './galeria/filtro-galeria';
import { MiniaturaTemplate } from './galeria/miniatura-template';
import { DadosNovoModelo, NovoModeloDialog } from './galeria/novo-modelo-dialog';
import { DadosVersoes, VersoesDialog } from './galeria/versoes-dialog';

/** Galeria dos modelos de certificado (miniatura, filtros, versoes, duplicar, ativar) e os HTML antigos. */
@Component({
  selector: 'app-modelos-certificado',
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSelectModule,
    EmptyState,
    FiltroChips,
    PageHeader,
    MiniaturaTemplate,
  ],
  templateUrl: './modelos-certificado.html',
  styleUrls: ['../../shared/lista.scss', './modelos-certificado.scss'],
})
export class ModelosCertificado {
  private readonly api = inject(EditorCertificadoService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  private readonly superAdmin = inject(AuthService).temPerfil('SUPER_ADMIN');

  protected readonly categorias = CATEGORIAS_CERTIFICADO;
  protected readonly opcoesEscopo: OpcaoFiltro[] = [
    { valor: 'sistema', rotulo: 'Do sistema' },
    { valor: 'unidade', rotulo: 'Da unidade' },
  ];

  protected readonly templates = signal<CertificadoTemplate[]>([]);
  protected readonly modelosHtml = signal<ModeloCertificado[]>([]);
  protected readonly carregando = signal(true);
  /** Conversao de cada modelo antigo para o editor visual, por id do modelo. */
  protected readonly migracao = signal<Record<number, MigracaoModelo>>({});

  protected readonly busca = signal('');
  protected readonly escopo = signal<FiltrosGaleria['escopo']>(null);
  protected readonly orientacao = signal<Orientacao | null>(null);
  protected readonly categoria = signal<CategoriaCertificado | null>(null);
  protected readonly situacao = signal<FiltrosGaleria['situacao']>('ativos');

  /** Modelos da galeria (as personalizacoes de evento ficam na aba do evento). */
  private readonly galeria = computed(() => this.templates().filter((t) => t.eventoId == null));

  protected readonly fabrica = computed(() => this.galeria().filter((t) => t.fabrica && t.ativo));

  protected readonly filtrados = computed(() =>
    filtrarGaleria(this.galeria(), {
      busca: this.busca(),
      escopo: this.escopo(),
      orientacao: this.orientacao(),
      categoria: this.categoria(),
      situacao: this.situacao(),
    }),
  );

  constructor() {
    this.recarregar();
    inject(CertificadosService)
      .modelos()
      .subscribe((l) => this.modelosHtml.set(l));
    this.api
      .migracao()
      .subscribe((l) => this.migracao.set(Object.fromEntries(l.map((m) => [m.modeloId, m]))));
  }

  private recarregar(): void {
    this.api.listar().subscribe({
      next: (l) => {
        this.templates.set(l.sort(ordemGaleria));
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }

  protected rotuloCategoria(t: CertificadoTemplate): string {
    return CATEGORIAS_CERTIFICADO.find((c) => c.valor === t.categoria)?.rotulo ?? t.categoria;
  }

  /** Os de fabrica so o administrador geral desativa; os demais, quem pode editar. */
  protected podeGerenciar(t: CertificadoTemplate): boolean {
    return t.podeEditar || (t.fabrica && this.superAdmin);
  }

  protected novoModelo(): void {
    const dados: DadosNovoModelo = {
      fabrica: this.fabrica(),
      unidade: this.galeria().filter((t) => !t.fabrica && t.ativo),
    };
    this.dialog
      .open(NovoModeloDialog, { data: dados, width: '860px', maxWidth: '96vw', autoFocus: false })
      .afterClosed()
      .subscribe((r?: CertificadoTemplate) => r && this.abrir(r));
  }

  protected duplicar(t: CertificadoTemplate): void {
    const unidadeId = t.fabrica ? this.unidadeAtual.id() : t.unidadeId;
    this.api.duplicar(t.id, { nome: null, unidadeId }).subscribe((r) => {
      this.notificacao.sucesso(`Cópia criada: "${r.nome}".`);
      this.abrir(r);
    });
  }

  protected versoes(t: CertificadoTemplate): void {
    const data: DadosVersoes = { template: t };
    this.dialog
      .open(VersoesDialog, { data, width: '1000px', maxWidth: '96vw', autoFocus: false })
      .afterClosed()
      .subscribe((r?: CertificadoTemplate) => r && this.trocar(r));
  }

  protected alternarAtivo(t: CertificadoTemplate): void {
    this.api.ativar(t.id, !t.ativo).subscribe((r) => {
      this.trocar(r);
      this.notificacao.sucesso(r.ativo ? 'Modelo ativado.' : 'Modelo desativado.');
    });
  }

  protected excluir(t: CertificadoTemplate): void {
    confirmar(this.dialog, {
      titulo: 'Excluir modelo?',
      mensagem: `"${t.nome}" sai da galeria e não pode mais ser escolhido. Certificados já emitidos não mudam.`,
      confirmar: 'Excluir',
      perigo: true,
    })
      .pipe(
        filter(Boolean),
        switchMap(() => this.api.excluir(t.id)),
      )
      .subscribe(() => {
        this.templates.update((l) => l.filter((x) => x.id !== t.id));
        this.notificacao.sucesso('Modelo excluído.');
      });
  }

  private abrir(t: CertificadoTemplate): void {
    void this.router.navigate(['/modelos-certificado/visual', t.id]);
  }

  private trocar(r: CertificadoTemplate): void {
    this.templates.update((l) => l.map((x) => (x.id === r.id ? { ...x, ...r, design: null } : x)));
  }
}
