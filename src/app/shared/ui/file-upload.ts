import { Component, OnDestroy, computed, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Valida tipo (pela extensao/MIME aceitos) e tamanho. Retorna a mensagem de erro ou null. */
export function validarArquivo(arquivo: File, aceitar: string, maxBytes: number): string | null {
  const regras = aceitar
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (regras.length) {
    const nome = arquivo.name.toLowerCase();
    const tipo = (arquivo.type || '').toLowerCase();
    const ok = regras.some((r) =>
      r.startsWith('.')
        ? nome.endsWith(r)
        : r.endsWith('/*')
          ? tipo.startsWith(r.slice(0, -1))
          : tipo === r,
    );
    if (!ok) return `Formato não aceito. Use: ${regras.join(', ')}.`;
  }
  if (arquivo.size > maxBytes) {
    return `Arquivo muito grande (${formatarTamanho(arquivo.size)}). O máximo é ${formatarTamanho(maxBytes)}.`;
  }
  return null;
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

/**
 * Upload com arrastar e soltar, validacao e pre-visualizacao de imagem.
 * <app-file-upload aceitar=".svg,.png,.jpg,.webp" [maxBytes]="2*1024*1024" [previewFundos]="true"
 *                  [urlAtual]="logo?.url" (selecionado)="enviar($event)" (removido)="remover()" />
 */
@Component({
  selector: 'app-file-upload',
  imports: [MatIconModule, MatButtonModule],
  templateUrl: './file-upload.html',
  styleUrl: './file-upload.scss',
})
export class FileUpload implements OnDestroy {
  readonly aceitar = input('');
  readonly maxBytes = input(5 * 1024 * 1024);
  readonly rotulo = input('Arraste um arquivo ou clique para escolher');
  readonly dica = input<string | null>(null);
  /** Imagem ja salva (mostrada ate escolher outra). */
  readonly urlAtual = input<string | null>(null);
  /** Mostra a pre-visualizacao sobre fundo claro e escuro (logotipos). */
  readonly previewFundos = input(false);
  readonly desabilitado = input(false);
  readonly enviando = input(false);

  readonly selecionado = output<File>();
  readonly removido = output<void>();

  protected readonly arrastando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly arquivo = signal<File | null>(null);
  private readonly urlLocal = signal<string | null>(null);

  protected readonly preview = computed(() => this.urlLocal() ?? this.urlAtual());
  protected readonly ehImagem = computed(() => {
    const a = this.arquivo();
    return a ? a.type.startsWith('image/') : !!this.urlAtual();
  });
  protected readonly formatarTamanho = formatarTamanho;

  protected aoArrastar(e: DragEvent, ativo: boolean): void {
    e.preventDefault();
    if (!this.desabilitado()) this.arrastando.set(ativo);
  }

  protected aoSoltar(e: DragEvent): void {
    e.preventDefault();
    this.arrastando.set(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && !this.desabilitado()) this.escolher(f);
  }

  protected aoEscolher(input: HTMLInputElement): void {
    const f = input.files?.[0];
    if (f) this.escolher(f);
    input.value = '';
  }

  /** Volta ao estado inicial (sem arquivo local); a pre-visualizacao passa a ser a de urlAtual. */
  limpar(): void {
    this.limparUrl();
    this.arquivo.set(null);
    this.erro.set(null);
  }

  protected remover(): void {
    this.limparUrl();
    this.arquivo.set(null);
    this.erro.set(null);
    this.removido.emit();
  }

  private escolher(f: File): void {
    const erro = validarArquivo(f, this.aceitar(), this.maxBytes());
    this.erro.set(erro);
    if (erro) return;
    this.limparUrl();
    this.arquivo.set(f);
    if (f.type.startsWith('image/') && typeof URL.createObjectURL === 'function') {
      this.urlLocal.set(URL.createObjectURL(f));
    }
    this.selecionado.emit(f);
  }

  private limparUrl(): void {
    const u = this.urlLocal();
    if (u) URL.revokeObjectURL(u);
    this.urlLocal.set(null);
  }

  ngOnDestroy(): void {
    this.limparUrl();
  }
}
