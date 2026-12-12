import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import {
  ConfiguracaoCertificado,
  ModeloCertificado,
  TipoCertificado,
} from '../../core/models/certificados.models';
import { Evento } from '../../core/models/eventos.models';
import {
  CertificadoTemplate,
  EditorCertificadoService,
} from './editor-certificado/editor-certificado.service';
import {
  DadosEscolherModelo,
  EscolhaModelo,
  EscolherModeloDialog,
} from './galeria/escolher-modelo-dialog';
import { MiniaturaTemplate } from './galeria/miniatura-template';

type CampoTemplate = 'templateParticipanteId' | 'templatePalestranteId' | 'templateOrganizadorId';
type CampoModelo = 'modeloParticipanteId' | 'modeloPalestranteId' | 'modeloOrganizadorId';

interface Tipo {
  tipo: TipoCertificado;
  rotulo: string;
  template: CampoTemplate;
  modelo: CampoModelo;
}

/** O que vale para um tipo: template do editor, modelo HTML, ou herdado (participantes / padrao da unidade). */
export interface EscolhaTipo {
  t: Tipo;
  template: CertificadoTemplate | null;
  modelo: ModeloCertificado | null;
  herdado: boolean;
  origem: string;
  nome: string;
  convertido: CertificadoTemplate | null;
}

export const TIPOS: Tipo[] = [
  {
    tipo: 'PARTICIPANTE',
    rotulo: 'Participantes',
    template: 'templateParticipanteId',
    modelo: 'modeloParticipanteId',
  },
  {
    tipo: 'PALESTRANTE',
    rotulo: 'Palestrantes',
    template: 'templatePalestranteId',
    modelo: 'modeloPalestranteId',
  },
  {
    tipo: 'ORGANIZADOR',
    rotulo: 'Organização e equipe',
    template: 'templateOrganizadorId',
    modelo: 'modeloOrganizadorId',
  },
];

/**
 * Modelos do evento por tipo: miniatura, origem (sistema, unidade, deste evento ou HTML), trocar, pre-visualizar e
 * "Personalizar para este evento".
 */
@Component({
  selector: 'app-modelos-do-evento',
  imports: [MatButtonModule, MatIconModule, RouterLink, MiniaturaTemplate],
  templateUrl: './modelos-do-evento.html',
  styleUrl: './modelos-do-evento.scss',
})
export class ModelosDoEvento {
  readonly evento = input.required<Evento>();
  readonly config = input.required<ConfiguracaoCertificado>();
  readonly podeConfigurar = input(false);
  readonly modelosHtml = input<ModeloCertificado[]>([]);
  readonly ocupado = input(false);

  readonly alterar = output<Partial<ConfiguracaoCertificado>>();
  readonly previa = output<TipoCertificado>();
  readonly personalizar = output<TipoCertificado>();
  readonly voltar = output<TipoCertificado>();

  private readonly api = inject(EditorCertificadoService);
  private readonly dialog = inject(MatDialog);

  private readonly galeria = signal<CertificadoTemplate[]>([]);
  /** Personalizacoes deste evento (nao aparecem na galeria). */
  private readonly doEvento = signal<CertificadoTemplate[]>([]);

  /** Templates que o evento pode escolher: ativos, do sistema ou da unidade do evento. */
  protected readonly disponiveis = computed(() =>
    this.galeria().filter(
      (t) =>
        t.ativo &&
        t.eventoId == null &&
        (t.unidadeId == null || t.unidadeId === this.evento().unidadeId),
    ),
  );

  protected readonly escolhas = computed(() =>
    escolhasDoEvento(
      this.config(),
      [...this.galeria(), ...this.doEvento()],
      this.modelosHtml(),
      this.disponiveis(),
    ),
  );

  constructor() {
    this.api.listar().subscribe((l) => this.galeria.set(l));
    // busca as personalizacoes do evento que a configuracao aponta
    effect(() => {
      const c = this.config();
      const ids = TIPOS.map((t) => c[t.template]).filter((id): id is number => id != null);
      if (!this.galeria().length) return;
      untracked(() => {
        const conhecidos = new Set([...this.galeria(), ...this.doEvento()].map((t) => t.id));
        for (const id of ids) {
          if (!conhecidos.has(id)) {
            this.api.buscar(id).subscribe((t) => {
              if (t.eventoId != null)
                this.doEvento.update((l) => [
                  ...l.filter((x) => x.id !== t.id),
                  { ...t, design: null },
                ]);
            });
          }
        }
      });
    });
  }

  protected podePersonalizar(e: EscolhaTipo): boolean {
    return this.podeConfigurar() && !!e.template && !e.template.eventoId;
  }

  protected trocar(e: EscolhaTipo): void {
    const c = this.config();
    const doEventoAtual = e.template?.eventoId ? [e.template] : [];
    const data: DadosEscolherModelo = {
      titulo: `Modelo: ${e.t.rotulo}`,
      rotuloPadrao:
        e.t.tipo === 'PARTICIPANTE' ? 'Padrão da unidade' : 'Igual ao dos participantes',
      templates: [...doEventoAtual.filter((x) => !e.herdado), ...this.disponiveis()],
      modelosHtml: this.modelosHtml().filter((m) => m.ativo),
      templateId: c[e.t.template],
      modeloId: c[e.t.template] ? null : c[e.t.modelo],
    };
    this.dialog
      .open(EscolherModeloDialog, { data, width: '860px', maxWidth: '96vw', autoFocus: false })
      .afterClosed()
      .subscribe((r?: EscolhaModelo) => {
        if (r) this.alterar.emit({ [e.t.template]: r.templateId, [e.t.modelo]: r.modeloId });
      });
  }

  protected usarConvertido(e: EscolhaTipo): void {
    if (e.convertido) this.alterar.emit({ [e.t.template]: e.convertido.id, [e.t.modelo]: null });
  }
}

/**
 * O que vale para cada tipo, como na emissao: template do tipo, senao modelo HTML do tipo, senao o dos
 * participantes; participantes sem nada = primeiro modelo ativo da unidade.
 */
export function escolhasDoEvento(
  c: ConfiguracaoCertificado,
  templates: CertificadoTemplate[],
  html: ModeloCertificado[],
  disponiveis: CertificadoTemplate[],
): EscolhaTipo[] {
  const porId = (id: number | null) =>
    id == null ? null : (templates.find((t) => t.id === id) ?? null);
  const r: EscolhaTipo[] = [];
  for (const t of TIPOS) {
    let template = porId(c[t.template]);
    let modelo = template ? null : (html.find((m) => m.id === c[t.modelo]) ?? null);
    let herdado = false;
    if (!template && !modelo && t.tipo !== 'PARTICIPANTE') {
      herdado = true;
      template = r[0].template;
      modelo = r[0].modelo;
    }
    const padrao = !template && !modelo;
    r.push({
      t,
      template,
      modelo,
      herdado,
      nome: template?.nome ?? modelo?.nome ?? 'Padrão da unidade',
      origem: herdado
        ? 'Igual ao dos participantes'
        : template
          ? template.eventoId
            ? 'Deste evento'
            : template.fabrica
              ? 'Do sistema'
              : 'Da unidade'
          : padrao
            ? 'Primeiro modelo ativo da unidade'
            : 'HTML (avançado)',
      convertido:
        !herdado && modelo
          ? (disponiveis.find((x) => x.modeloLegadoId === modelo!.id) ?? null)
          : null,
    });
  }
  return r;
}
