import { Component, inject, input, model, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { debounceTime, distinctUntilChanged, filter, switchMap } from 'rxjs';
import { Contato } from '../../core/models/mailing.models';
import { MailingService } from './mailing.service';

/** Busca um contato da unidade (nome ou e-mail) para usar os dados dele na previa e no teste. */
@Component({
  selector: 'app-seletor-contato',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
  ],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" class="campo">
      <mat-label>{{ rotulo() }}</mat-label>
      <mat-icon matPrefix>person_search</mat-icon>
      <input matInput [formControl]="busca" [matAutocomplete]="auto" [placeholder]="dica()" />
      @if (contato()) {
        <button mat-icon-button matSuffix type="button" (click)="limpar()" aria-label="Limpar">
          <mat-icon>close</mat-icon>
        </button>
      }
      <mat-autocomplete
        #auto="matAutocomplete"
        [displayWith]="exibir"
        (optionSelected)="escolher($event.option.value)"
      >
        @for (c of opcoes(); track c.id) {
          <mat-option [value]="c">
            <span class="nome">{{ c.nome || c.email }}</span>
            <span class="email">{{ c.email }}</span>
          </mat-option>
        }
      </mat-autocomplete>
    </mat-form-field>
  `,
  styles: `
    .campo {
      width: 100%;
    }
    .nome {
      font-weight: 500;
    }
    .email {
      margin-left: 8px;
      color: var(--nx-slate);
      font-size: 13px;
    }
  `,
})
export class SeletorContato {
  private readonly service = inject(MailingService);
  readonly unidadeId = input.required<number>();
  readonly rotulo = input('Dados de um contato');
  readonly dica = input('Dados de exemplo (busque por nome ou e-mail)');
  /** Limpa a busca depois de escolher (para escolher varios em seguida). */
  readonly limparAoEscolher = input(false);
  readonly contato = model<Contato | null>(null);
  protected readonly busca = new FormControl<string | Contato>('', { nonNullable: true });
  protected readonly opcoes = signal<Contato[]>([]);

  constructor() {
    this.busca.valueChanges
      .pipe(
        debounceTime(250),
        filter((v) => typeof v === 'string'),
        distinctUntilChanged(),
        switchMap((termo) =>
          this.service.contatos({ unidadeId: this.unidadeId(), termo: termo as string, size: 8 }),
        ),
      )
      .subscribe((p) => this.opcoes.set(p.content));
  }

  protected exibir = (c: Contato | string | null): string =>
    !c ? '' : typeof c === 'string' ? c : `${c.nome || c.email} · ${c.email}`;

  protected escolher(c: Contato): void {
    this.contato.set(c);
    if (this.limparAoEscolher()) {
      this.contato.set(null);
      this.busca.setValue('');
      this.opcoes.set([]);
    }
  }

  protected limpar(): void {
    this.busca.setValue('');
    this.contato.set(null);
  }
}
