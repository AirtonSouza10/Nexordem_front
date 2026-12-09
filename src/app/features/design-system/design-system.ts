import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { PageEvent } from '@angular/material/paginator';
import { NotificacaoService } from '../../shared/notificacao.service';
import {
  DataTable,
  EmptyState,
  FileUpload,
  FormSection,
  PageHeader,
  Skeleton,
  StatCard,
  StatusBadge,
  confirmar,
} from '../../shared/ui';

interface Linha {
  id: number;
  nome: string;
  unidade: string;
  status: string;
}

const LINHAS: Linha[] = [
  { id: 1, nome: 'Maria Aparecida Souza', unidade: 'Ceilândia', status: 'CONFIRMADA' },
  { id: 2, nome: 'João Pedro Lima', unidade: 'Sede', status: 'PENDENTE_PAGAMENTO' },
  { id: 3, nome: 'Ana Beatriz Rocha', unidade: 'Taguatinga', status: 'LISTA_ESPERA' },
  { id: 4, nome: 'Carlos Henrique Dias', unidade: 'Sede', status: 'CANCELADA' },
  { id: 5, nome: 'Fernanda Alves', unidade: 'Gama', status: 'APROVADO' },
];

/** Catalogo vivo dos tokens e componentes (rota /design-system, so super administrador). */
@Component({
  selector: 'app-design-system',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatCheckboxModule,
    MatChipsModule,
    MatMenuModule,
    MatFormFieldModule,
    MatInputModule,
    PageHeader,
    StatCard,
    StatusBadge,
    EmptyState,
    Skeleton,
    DataTable,
    FormSection,
    FileUpload,
  ],
  templateUrl: './design-system.html',
  styleUrl: './design-system.scss',
})
export class DesignSystem {
  private readonly dialog = inject(MatDialog);
  protected readonly notificacao = inject(NotificacaoService);

  protected readonly cores = [
    ['--nx-navy', '#0B1B3F'],
    ['--nx-teal', '#12A594'],
    ['--nx-teal-700', '#0E7C70'],
    ['--nx-teal-bright', '#3DD6C3'],
    ['--nx-slate', '#5B6475'],
    ['--nx-mist', '#C9D2E3'],
    ['--nx-ink', '#111827'],
  ];
  protected readonly escala = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
  protected readonly status = [
    'CONFIRMADA',
    'APROVADO',
    'PUBLICADO',
    'EM_ANDAMENTO',
    'PENDENTE_PAGAMENTO',
    'LISTA_ESPERA',
    'CANCELADA',
    'REJEITADO',
    'RASCUNHO',
  ];

  protected readonly colunas = ['sel', 'nome', 'unidade', 'status', 'acoes'];
  protected readonly termo = signal('');
  protected readonly carregando = signal(false);
  protected readonly selecionados = signal<number[]>([]);
  protected readonly linhas = computed(() =>
    LINHAS.filter((l) => l.nome.toLowerCase().includes(this.termo().toLowerCase())),
  );

  protected alternar(id: number): void {
    this.selecionados.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  protected simularCarregamento(): void {
    this.carregando.set(true);
    setTimeout(() => this.carregando.set(false), 1500);
  }

  protected paginar(e: PageEvent): void {
    this.notificacao.info(`Página ${e.pageIndex + 1}`);
  }

  protected confirmarExclusao(): void {
    confirmar(this.dialog, {
      titulo: 'Excluir inscrição?',
      mensagem:
        'A inscrição de Maria Aparecida Souza será cancelada. Esta ação não pode ser desfeita.',
      confirmar: 'Excluir',
      perigo: true,
    }).subscribe();
  }
}
