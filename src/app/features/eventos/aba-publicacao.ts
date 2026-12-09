import {
  Component,
  computed,
  effect,
  inject,
  input,
  OnDestroy,
  output,
  signal,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Evento, NOME_STATUS_EVENTO } from '../../core/models/eventos.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { EventosService } from './eventos.service';

/** Link publico, QR code do evento e opcoes de divulgacao. */
@Component({
  selector: 'app-aba-publicacao',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div class="publicacao">
      <section>
        <h3 class="grupo">Situação: {{ nomeStatus[evento().status] }}</h3>
        <p class="secundario">
          @switch (evento().status) {
            @case ('RASCUNHO') {
              O evento ainda não aparece para o público. Use Ações → Publicar quando estiver pronto.
            }
            @case ('PUBLICADO') {
              O evento está publicado. As inscrições pelo formulário público chegam na próxima etapa
              do sistema.
            }
            @default {
              Para mudar a situação, use o botão Ações no topo da página.
            }
          }
        </p>
      </section>

      <section [formGroup]="form()">
        <h3 class="grupo">Endereço público</h3>
        <div class="link">
          <code>{{ link() }}</code>
          <button mat-icon-button type="button" (click)="copiar()" aria-label="Copiar link">
            <mat-icon>content_copy</mat-icon>
          </button>
        </div>
        <mat-form-field appearance="outline" class="slug">
          <mat-label>Final do endereço</mat-label>
          <span matTextPrefix>/agenda/&nbsp;</span>
          <input matInput formControlName="slug" maxlength="120" />
          @if (form().controls['slug'].hasError('pattern')) {
            <mat-error>Use só letras minúsculas, números e hífens</mat-error>
          }
        </mat-form-field>
        <mat-slide-toggle formControlName="publico"
          >Mostrar na lista pública de eventos</mat-slide-toggle
        >
        <p class="secundario">Desligado: só quem tiver o link encontra o evento.</p>
        @if (podeEditar()) {
          <div><button mat-flat-button type="button" (click)="salvar.emit()">Salvar</button></div>
        }
      </section>

      <section>
        <h3 class="grupo">QR code do evento</h3>
        @if (qr()) {
          <img [src]="qr()" alt="QR code do link público do evento" class="qr" />
          <a mat-stroked-button [href]="qr()" [download]="'qrcode-' + evento().slug + '.png'">
            <mat-icon>download</mat-icon> Baixar PNG
          </a>
        }
      </section>
    </div>
  `,
  styles: `
    :host {
      display: block;
      padding: 16px 0;
      max-width: 920px;
    }
    .publicacao {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    section {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: flex-start;
    }
    .grupo {
      font: var(--mat-sys-title-small);
      margin: 8px 0 0;
    }
    .secundario {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
      margin: 0;
    }
    .link {
      display: flex;
      align-items: center;
      gap: 4px;
      max-width: 100%;
    }
    code {
      overflow-wrap: anywhere;
      padding: 6px 10px;
      border-radius: 8px;
      background: var(--mat-sys-surface-container);
    }
    .slug {
      width: min(520px, 100%);
    }
    .qr {
      width: 220px;
      height: 220px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 12px;
    }
  `,
})
export class AbaPublicacao implements OnDestroy {
  readonly evento = input.required<Evento>();
  readonly podeEditar = input(false);
  readonly form = input.required<FormGroup>();
  readonly salvar = output<void>();

  private readonly service = inject(EventosService);
  private readonly notificacao = inject(NotificacaoService);
  protected readonly nomeStatus = NOME_STATUS_EVENTO;
  protected readonly qr = signal<string | null>(null);

  protected readonly link = computed(() => `${location.origin}/agenda/${this.evento().slug}`);

  constructor() {
    let slug: string | null = null;
    effect(() => {
      const e = this.evento();
      if (e.slug !== slug) {
        slug = e.slug;
        this.service.qrcode(e.id).subscribe((b) => {
          this.liberar();
          this.qr.set(URL.createObjectURL(b));
        });
      }
    });
  }

  copiar(): void {
    navigator.clipboard
      .writeText(this.link())
      .then(() => this.notificacao.sucesso('Link copiado.'));
  }

  ngOnDestroy(): void {
    this.liberar();
  }

  private liberar(): void {
    const atual = this.qr();
    if (atual) URL.revokeObjectURL(atual);
  }
}
