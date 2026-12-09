import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { debounceTime, of, Subject, switchMap } from 'rxjs';
import { NOME_STATUS_INSCRICAO } from '../../core/models/inscricoes-evento.models';
import {
  MetodoPresenca,
  PainelCheckin,
  ParticipantePresenca,
  ResultadoCheckin,
} from '../../core/models/presenca.models';
import { LeitorQr } from './leitor-qr';
import { PresencaService } from './presenca.service';

const CHAVE_SESSAO = 'nexordem.checkin.sessao.';

/** Tela de check-in para celular: le o QR code da inscricao ou busca por nome, CPF ou codigo. */
@Component({
  selector: 'app-checkin',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    LeitorQr,
  ],
  templateUrl: './checkin.html',
  styleUrl: './checkin.scss',
})
export class Checkin {
  private readonly service = inject(PresencaService);
  protected readonly eventoId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly nomeStatus = NOME_STATUS_INSCRICAO;

  protected readonly painel = signal<PainelCheckin | null>(null);
  protected readonly sessaoId = signal<number | null>(null);
  protected readonly modo = signal<'camera' | 'busca'>('camera');
  protected readonly enviando = signal(false);
  protected readonly resultado = signal<ResultadoCheckin | null>(null);
  protected readonly resultados = signal<ParticipantePresenca[]>([]);
  protected readonly buscando = signal(false);
  protected termo = '';
  protected codigoDigitado = '';
  private readonly termos = new Subject<string>();

  protected readonly sessao = computed(
    () => this.painel()?.sessoes.find((s) => s.id === this.sessaoId()) ?? null,
  );
  protected readonly presentes = computed(() => {
    const p = this.painel();
    if (!p) return 0;
    return p.sessoes.length ? (this.sessao()?.presentes ?? 0) : p.presentesEvento;
  });

  constructor() {
    this.carregarPainel(true);
    this.termos
      .pipe(
        debounceTime(300),
        switchMap((t) => {
          if (t.trim().length < 2) {
            this.buscando.set(false);
            return of(null);
          }
          this.buscando.set(true);
          return this.service.listar(this.eventoId, {
            sessaoId: this.sessaoId(),
            termo: t.trim(),
            size: 20,
          });
        }),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe({
        next: (p) => {
          this.resultados.set(p?.content ?? []);
          this.buscando.set(false);
        },
        error: () => this.buscando.set(false),
      });
  }

  private carregarPainel(inicial = false): void {
    this.service.painel(this.eventoId).subscribe((p) => {
      this.painel.set(p);
      if (inicial) {
        const guardada = Number(localStorage.getItem(CHAVE_SESSAO + this.eventoId)) || null;
        const valida = (id: number | null) => id != null && p.sessoes.some((s) => s.id === id);
        this.sessaoId.set(
          valida(p.sessaoSugerida)
            ? p.sessaoSugerida
            : valida(guardada)
              ? guardada
              : (p.sessoes[0]?.id ?? null),
        );
      }
    });
  }

  protected escolherSessao(id: number): void {
    this.sessaoId.set(id);
    localStorage.setItem(CHAVE_SESSAO + this.eventoId, String(id));
    this.resultado.set(null);
    this.buscar(this.termo);
  }

  protected buscar(termo: string): void {
    this.termos.next(termo);
  }

  protected lido(texto: string): void {
    this.registrar({ codigo: texto }, 'QRCODE');
  }

  protected enviarCodigo(): void {
    const c = this.codigoDigitado.trim();
    if (!c) return;
    this.registrar({ codigo: c }, 'MANUAL');
  }

  protected registrarParticipante(p: ParticipantePresenca): void {
    this.registrar({ inscricaoId: p.inscricaoId }, 'MANUAL');
  }

  private registrar(alvo: { codigo?: string; inscricaoId?: number }, metodo: MetodoPresenca): void {
    if (this.enviando()) return;
    this.enviando.set(true);
    this.service.checkin(this.eventoId, { ...alvo, sessaoId: this.sessaoId(), metodo }).subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.resultado.set(r);
        this.vibrar(
          r.situacao === 'REGISTRADA'
            ? [80]
            : r.situacao === 'JA_REGISTRADA'
              ? [60, 80, 60]
              : [300],
        );
        if (r.situacao === 'REGISTRADA') {
          this.codigoDigitado = '';
          this.carregarPainel();
        }
        this.atualizarNaLista(r.participante);
      },
      error: () => this.enviando.set(false),
    });
  }

  protected desfazer(p: ParticipantePresenca): void {
    if (!p.presencaId) return;
    this.service.desfazer(this.eventoId, p.presencaId).subscribe(() => {
      const sem = { ...p, presencaId: null, presencaEm: null, metodo: null, registradoPor: null };
      const r = this.resultado();
      if (r?.participante?.inscricaoId === p.inscricaoId) {
        this.resultado.set({
          situacao: r.situacao,
          mensagem: 'Presença desfeita.',
          participante: sem,
        });
      }
      this.atualizarNaLista(sem);
      this.carregarPainel();
    });
  }

  private atualizarNaLista(p: ParticipantePresenca | null): void {
    if (!p) return;
    this.resultados.update((l) => l.map((x) => (x.inscricaoId === p.inscricaoId ? p : x)));
  }

  private vibrar(padrao: number[]): void {
    try {
      navigator.vibrate?.(padrao);
    } catch {
      // alguns navegadores bloqueiam; sem problema
    }
  }
}
