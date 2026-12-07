import { computed, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { Unidade } from '../core/models/cadastros.models';
import { UnidadesService } from '../features/unidades/unidades.service';

const CHAVE = 'nexordem.unidadeAtual';

/** Unidade selecionada nas telas de comissoes e dashboard (lembrada entre visitas). */
@Injectable({ providedIn: 'root' })
export class UnidadeAtualService {
  readonly unidades = toSignal(
    inject(UnidadesService)
      .ativas()
      .pipe(map((p) => p.content)),
    { initialValue: [] as Unidade[] },
  );

  private readonly escolhida = signal<number | null>(Number(localStorage.getItem(CHAVE)) || null);

  /** Unidade escolhida; se nenhuma (ou invalida), a primeira subsecao ou a primeira da lista. */
  readonly id = computed(() => {
    const lista = this.unidades();
    const e = this.escolhida();
    if (e && lista.some((u) => u.id === e)) return e;
    return (lista.find((u) => u.tipo === 'SUBSECAO') ?? lista[0])?.id ?? null;
  });

  readonly unidade = computed(() => this.unidades().find((u) => u.id === this.id()) ?? null);

  selecionar(id: number): void {
    localStorage.setItem(CHAVE, String(id));
    this.escolhida.set(id);
  }
}
