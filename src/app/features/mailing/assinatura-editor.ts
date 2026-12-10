import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSliderModule } from '@angular/material/slider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, filter, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  Assinatura,
  AssinaturaConteudo,
  AssinaturaRequest,
  LayoutAssinatura,
  REDES_ASSINATURA,
  RedeAssinatura,
} from '../../core/models/mailing.models';
import { NotificacaoService } from '../../shared/notificacao.service';
import { UnidadeAtualService } from '../../shared/unidade-atual.service';
import { FormSection, PageHeader } from '../../shared/ui';
import { PreviaEmail } from '../emails/previa-email';
import { documentoAssinatura } from './assinaturas-lista';
import { MailingService } from './mailing.service';
import { ImagemEscolhida } from './email-editor/email-editor';
import { MidiaPickerDialog } from './midia-picker-dialog';

type TipoImagem = 'nenhuma' | 'foto' | 'logo';

const URL = /^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i;

/**
 * Mini-editor de assinatura: dados, imagem (foto ou logotipo da unidade), redes sociais e banner, com
 * pre-visualizacao ao vivo (o HTML e montado pelo backend, o mesmo que vai para o e-mail).
 */
@Component({
  selector: 'app-assinatura-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSliderModule,
    MatTooltipModule,
    PageHeader,
    FormSection,
    PreviaEmail,
  ],
  template: `
    <app-page-header
      [titulo]="id() ? 'Editar assinatura' : 'Nova assinatura'"
      subtitulo="Alterar a assinatura não muda e-mails já montados ou enviados."
    >
      <a mat-button acoes routerLink="/mailing/assinaturas">Cancelar</a>
      <button
        mat-flat-button
        acoes
        type="submit"
        form="form-assinatura"
        [disabled]="salvando() || carregando()"
      >
        <mat-icon>save</mat-icon> Salvar
      </button>
    </app-page-header>
    @if (carregando() || salvando()) {
      <mat-progress-bar mode="indeterminate" aria-label="Carregando" />
    }

    <div class="layout">
      <form [formGroup]="form" id="form-assinatura" (ngSubmit)="salvar()" class="campos">
        <app-form-section titulo="Assinatura" [colunas]="2">
          <mat-form-field appearance="outline">
            <mat-label>Nome da assinatura</mat-label>
            <input
              matInput
              formControlName="nome"
              maxlength="80"
              placeholder="Ex.: Minha assinatura, Diretoria"
            />
            <mat-hint>Só aparece na lista, não no e-mail.</mat-hint>
            @if (form.controls.nome.hasError('required')) {
              <mat-error>Informe um nome</mat-error>
            }
          </mat-form-field>
          <div class="opcoes">
            @if (podeUnidade) {
              <mat-button-toggle-group
                formControlName="daUnidade"
                aria-label="De quem é a assinatura"
                [disabled]="!!id()"
              >
                <mat-button-toggle [value]="false">Pessoal</mat-button-toggle>
                <mat-button-toggle [value]="true">Da unidade</mat-button-toggle>
              </mat-button-toggle-group>
            }
            <mat-checkbox formControlName="padrao">Usar como padrão</mat-checkbox>
          </div>
        </app-form-section>

        <app-form-section titulo="Dados" formGroupName="conteudo" [colunas]="2">
          <mat-form-field appearance="outline">
            <mat-label>Nome</mat-label>
            <input matInput formControlName="nome" maxlength="120" />
            @if (conteudo.controls.nome.hasError('required')) {
              <mat-error>Informe o nome</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Cargo</mat-label>
            <input matInput formControlName="cargo" maxlength="120" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="largo">
            <mat-label>Unidade ou organização</mat-label>
            <input matInput formControlName="organizacao" maxlength="160" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Telefone</mat-label>
            <input
              matInput
              formControlName="telefone"
              maxlength="40"
              placeholder="(61) 3333-0000"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>E-mail</mat-label>
            <input matInput formControlName="email" type="email" maxlength="160" />
            @if (conteudo.controls.email.hasError('email')) {
              <mat-error>E-mail inválido</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline" class="largo">
            <mat-label>Site</mat-label>
            <input matInput formControlName="site" maxlength="300" placeholder="oabdf.org.br" />
          </mat-form-field>
        </app-form-section>

        <app-form-section titulo="Imagem e aparência" formGroupName="conteudo" [colunas]="1">
          <mat-button-toggle-group
            [value]="tipoImagem()"
            (change)="mudarTipoImagem($event.value)"
            aria-label="Imagem da assinatura"
          >
            <mat-button-toggle value="nenhuma">Sem imagem</mat-button-toggle>
            <mat-button-toggle value="foto">Foto</mat-button-toggle>
            <mat-button-toggle value="logo">Logotipo da unidade</mat-button-toggle>
          </mat-button-toggle-group>
          @if (tipoImagem() === 'foto') {
            <div class="imagem">
              @if (conteudo.controls.fotoUrl.value) {
                <img [src]="conteudo.controls.fotoUrl.value" alt="" class="mini" />
              }
              <button mat-stroked-button type="button" (click)="escolherFoto()">
                <mat-icon>photo_library</mat-icon>
                {{ conteudo.controls.fotoUrl.value ? 'Trocar foto' : 'Escolher foto' }}
              </button>
              <mat-checkbox formControlName="fotoRedonda">Redonda</mat-checkbox>
            </div>
            <label class="tamanho">
              <span>Tamanho da foto: {{ conteudo.controls.fotoLargura.value }}px</span>
              <mat-slider min="40" max="200" step="4" discrete>
                <input matSliderThumb formControlName="fotoLargura" aria-label="Tamanho da foto" />
              </mat-slider>
            </label>
          }
          @if (tipoImagem() !== 'nenhuma') {
            <div class="linha">
              <span class="rotulo">Posição da imagem</span>
              <mat-button-toggle-group formControlName="layout" aria-label="Posição da imagem">
                <mat-button-toggle value="HORIZONTAL"
                  ><mat-icon>view_sidebar</mat-icon> Ao lado</mat-button-toggle
                >
                <mat-button-toggle value="VERTICAL"
                  ><mat-icon>view_agenda</mat-icon> Acima</mat-button-toggle
                >
              </mat-button-toggle-group>
            </div>
          }
          <label class="linha cor">
            <span class="rotulo">Cor de destaque</span>
            <input type="color" formControlName="corDestaque" aria-label="Cor de destaque" />
            <span class="valor">{{ conteudo.controls.corDestaque.value }}</span>
          </label>
        </app-form-section>

        <app-form-section
          titulo="Redes sociais"
          descricao="Aparecem como links de texto, que funcionam em qualquer leitor de e-mail."
          [colunas]="1"
        >
          <div class="redes" formGroupName="conteudo">
            <div formArrayName="redes">
              @for (r of redes.controls; track r; let i = $index) {
                <div class="rede" [formGroupName]="i">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="qual">
                    <mat-label>Rede</mat-label>
                    <mat-select formControlName="rede">
                      @for (o of opcoesRedes; track o.id) {
                        <mat-option [value]="o.id">{{ o.rotulo }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="url">
                    <mat-label>Endereço do perfil</mat-label>
                    <input matInput formControlName="url" placeholder="https://" maxlength="300" />
                    @if (r.controls.url.invalid && r.controls.url.touched) {
                      <mat-error>Use um endereço https://</mat-error>
                    }
                  </mat-form-field>
                  <button
                    mat-icon-button
                    type="button"
                    (click)="removerRede(i)"
                    matTooltip="Remover"
                    aria-label="Remover rede"
                  >
                    <mat-icon>close</mat-icon>
                  </button>
                </div>
              }
            </div>
            @if (redes.length < 8) {
              <button mat-stroked-button type="button" (click)="adicionarRede()">
                <mat-icon>add</mat-icon> Adicionar rede
              </button>
            }
          </div>
        </app-form-section>

        <app-form-section
          titulo="Banner (opcional)"
          descricao="Imagem embaixo da assinatura, por exemplo para divulgar um evento."
          formGroupName="conteudo"
          [colunas]="1"
        >
          <div class="imagem">
            @if (conteudo.controls.bannerUrl.value) {
              <img [src]="conteudo.controls.bannerUrl.value" alt="" class="mini largo" />
            }
            <button mat-stroked-button type="button" (click)="escolherBanner()">
              <mat-icon>photo_library</mat-icon>
              {{ conteudo.controls.bannerUrl.value ? 'Trocar banner' : 'Escolher banner' }}
            </button>
            @if (conteudo.controls.bannerUrl.value) {
              <button mat-button type="button" (click)="conteudo.controls.bannerUrl.setValue('')">
                Remover
              </button>
            }
          </div>
          @if (conteudo.controls.bannerUrl.value) {
            <label class="tamanho">
              <span>Largura do banner: {{ conteudo.controls.bannerLargura.value }}px</span>
              <mat-slider min="100" max="600" step="10" discrete>
                <input
                  matSliderThumb
                  formControlName="bannerLargura"
                  aria-label="Largura do banner"
                />
              </mat-slider>
            </label>
            <mat-form-field appearance="outline">
              <mat-label>Link do banner (opcional)</mat-label>
              <input matInput formControlName="bannerLink" placeholder="https://" maxlength="500" />
              @if (conteudo.controls.bannerLink.invalid) {
                <mat-error>Use um endereço https://</mat-error>
              }
            </mat-form-field>
          }
        </app-form-section>
      </form>

      <aside class="lado" aria-label="Pré-visualização">
        <div class="previa-topo">
          <h2>Pré-visualização</h2>
          @if (atualizando()) {
            <span class="atualizando">atualizando…</span>
          }
        </div>
        @if (erroPrevia()) {
          <p class="erro" role="alert">{{ erroPrevia() }}</p>
        }
        <app-previa-email class="previa" [html]="documento()" />
        <p class="dica">
          No editor de e-mail, arraste o bloco <strong>Assinatura</strong> para usar. A padrão já
          vem selecionada.
        </p>
      </aside>
    </div>
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(320px, 520px);
      gap: var(--nx-space-5, 20px);
      align-items: start;
    }
    @media (max-width: 1100px) {
      .layout {
        grid-template-columns: 1fr;
      }
    }
    .lado {
      position: sticky;
      top: 16px;
    }
    .previa-topo {
      display: flex;
      align-items: baseline;
      gap: 8px;
      h2 {
        margin: 0 0 8px;
        font-size: var(--nx-text-md, 16px);
        font-weight: 600;
      }
    }
    .atualizando,
    .dica {
      font-size: 12px;
      color: var(--nx-text-muted, var(--nx-slate));
    }
    .erro {
      color: var(--nx-danger, #b42318);
      font-size: 13px;
    }
    .previa {
      --altura: 360px;
    }
    .opcoes {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .imagem {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin: 12px 0;
    }
    .mini {
      width: 56px;
      height: 56px;
      object-fit: cover;
      border-radius: 8px;
      border: 1px solid var(--nx-border);
      &.largo {
        width: 160px;
        object-fit: contain;
      }
    }
    .tamanho {
      display: flex;
      flex-direction: column;
      font-size: 13px;
      mat-slider {
        width: min(100%, 360px);
      }
    }
    .linha {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 12px;
      flex-wrap: wrap;
    }
    .rotulo {
      font-size: 13px;
      color: var(--nx-text-muted, var(--nx-slate));
      min-width: 120px;
    }
    .cor input {
      width: 44px;
      height: 32px;
      padding: 0;
      border: 1px solid var(--nx-border);
      border-radius: 6px;
      background: none;
      cursor: pointer;
    }
    .valor {
      font-family: var(--nx-font-mono, monospace);
      font-size: 13px;
    }
    .redes {
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-items: flex-start;
    }
    .rede {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-bottom: 8px;
      width: 100%;
    }
    .qual {
      width: 170px;
    }
    .url {
      flex: 1;
      min-width: 200px;
    }
    [formArrayName] {
      width: 100%;
    }
  `,
})
export class AssinaturaEditor {
  /** Da rota (/mailing/assinaturas/:id); vazio = nova. */
  readonly id = input<string | undefined>();

  private readonly service = inject(MailingService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly notificacao = inject(NotificacaoService);
  private readonly unidadeAtual = inject(UnidadeAtualService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly destroy = inject(DestroyRef);

  protected readonly podeUnidade = this.auth.temPerfil('SUPER_ADMIN', 'GESTOR');
  protected readonly opcoesRedes = REDES_ASSINATURA;
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly atualizando = signal(false);
  protected readonly erroPrevia = signal<string | null>(null);
  protected readonly tipoImagem = signal<TipoImagem>('nenhuma');
  private readonly html = signal('');
  protected readonly documento = computed(() => documentoAssinatura(this.html()));
  private unidadeId: number | null = null;

  protected readonly form = this.fb.group({
    nome: ['Minha assinatura', [Validators.required, Validators.maxLength(80)]],
    daUnidade: [false],
    padrao: [true],
    conteudo: this.fb.group({
      nome: ['', [Validators.required, Validators.maxLength(120)]],
      cargo: [''],
      organizacao: [''],
      telefone: [''],
      email: ['', [Validators.email]],
      site: [''],
      fotoUrl: [''],
      fotoLargura: [88],
      fotoRedonda: [true],
      usarLogoUnidade: [false],
      redes: this.fb.array<ReturnType<AssinaturaEditor['grupoRede']>>([]),
      bannerUrl: [''],
      bannerLargura: [480],
      bannerLink: ['', [Validators.pattern(URL)]],
      corDestaque: ['#0E7C70'],
      layout: ['HORIZONTAL' as LayoutAssinatura],
    }),
  });
  protected readonly conteudo = this.form.controls.conteudo;
  protected get redes(): FormArray<ReturnType<AssinaturaEditor['grupoRede']>> {
    return this.conteudo.controls.redes;
  }

  constructor() {
    effect(() => {
      const unidade = this.unidadeAtual.id();
      const id = this.id();
      if (!unidade) return;
      untracked(() => this.iniciar(unidade, id));
    });
    // pre-visualizacao ao vivo (o HTML vem do backend, igual ao que vai no e-mail)
    this.conteudo.valueChanges
      .pipe(
        startWith(null),
        debounceTime(350),
        filter(() => !!this.unidadeId),
        switchMap(() => {
          const c = this.montarConteudo();
          if (!c.nome) {
            this.erroPrevia.set('Preencha o nome para ver a assinatura.');
            return of(null);
          }
          this.atualizando.set(true);
          return this.service.previaAssinatura(this.unidadeId!, c).pipe(
            catchError((e) => {
              this.erroPrevia.set(e?.error?.mensagem ?? 'Não foi possível montar a prévia.');
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe((r) => {
        this.atualizando.set(false);
        if (r) {
          this.erroPrevia.set(null);
          this.html.set(r.html);
        }
      });
  }

  private grupoRede(rede: RedeAssinatura = 'instagram', url = '') {
    return this.fb.group({
      rede: [rede],
      url: [url, [Validators.required, Validators.pattern(URL)]],
    });
  }

  private iniciar(unidadeId: number, id: string | undefined): void {
    this.unidadeId = unidadeId;
    if (!id) {
      const u = this.auth.usuario();
      this.conteudo.patchValue({
        nome: u?.nome ?? '',
        email: u?.email ?? '',
        organizacao: this.unidadeAtual.unidade()?.nome ?? '',
      });
      this.conteudo.updateValueAndValidity();
      return;
    }
    this.carregando.set(true);
    this.service.assinaturas(unidadeId).subscribe({
      next: (lista) => {
        this.carregando.set(false);
        const a = lista.find((x) => x.id === Number(id));
        if (!a) {
          this.notificacao.erro('Assinatura não encontrada nesta unidade.');
          this.router.navigate(['/mailing/assinaturas']);
          return;
        }
        this.preencher(a);
      },
      error: () => this.carregando.set(false),
    });
  }

  private preencher(a: Assinatura): void {
    const c = a.conteudo;
    this.redes.clear();
    for (const r of c.redes ?? []) this.redes.push(this.grupoRede(r.rede, r.url));
    this.form.patchValue({ nome: a.nome, daUnidade: a.daUnidade, padrao: a.padrao });
    this.conteudo.patchValue({
      nome: c.nome,
      cargo: c.cargo ?? '',
      organizacao: c.organizacao ?? '',
      telefone: c.telefone ?? '',
      email: c.email ?? '',
      site: c.site ?? '',
      fotoUrl: c.fotoUrl ?? '',
      fotoLargura: c.fotoLargura ?? 88,
      fotoRedonda: c.fotoRedonda ?? true,
      usarLogoUnidade: !!c.usarLogoUnidade,
      bannerUrl: c.bannerUrl ?? '',
      bannerLargura: c.bannerLargura ?? 480,
      bannerLink: c.bannerLink ?? '',
      corDestaque: c.corDestaque ?? '#0E7C70',
      layout: c.layout ?? 'HORIZONTAL',
    });
    this.tipoImagem.set(c.usarLogoUnidade ? 'logo' : c.fotoUrl ? 'foto' : 'nenhuma');
  }

  protected mudarTipoImagem(t: TipoImagem): void {
    this.tipoImagem.set(t);
    this.conteudo.controls.usarLogoUnidade.setValue(t === 'logo');
    if (t === 'foto' && !this.conteudo.controls.fotoUrl.value) this.escolherFoto();
    else this.conteudo.updateValueAndValidity();
  }

  protected adicionarRede(): void {
    const usadas = new Set(this.redes.controls.map((c) => c.controls.rede.value));
    const livre = REDES_ASSINATURA.find((r) => !usadas.has(r.id))?.id ?? 'instagram';
    this.redes.push(this.grupoRede(livre));
  }

  protected removerRede(i: number): void {
    this.redes.removeAt(i);
  }

  protected async escolherFoto(): Promise<void> {
    const img = await this.escolher();
    if (img) this.conteudo.controls.fotoUrl.setValue(img.url);
  }

  protected async escolherBanner(): Promise<void> {
    const img = await this.escolher();
    if (img) this.conteudo.controls.bannerUrl.setValue(img.url);
  }

  private escolher(): Promise<ImagemEscolhida | null> {
    if (!this.unidadeId) return Promise.resolve(null);
    return new Promise((ok) =>
      this.dialog
        .open(MidiaPickerDialog, {
          data: { unidadeId: this.unidadeId, pedirAlt: false },
          width: '880px',
          maxWidth: '95vw',
        })
        .afterClosed()
        .subscribe((r) => ok(r ?? null)),
    );
  }

  /** Conteudo para a API: vazios viram null e so vai a imagem do tipo escolhido. */
  private montarConteudo(): AssinaturaConteudo {
    const v = this.conteudo.getRawValue();
    const t = (s: string) => s.trim() || null;
    const tipo = this.tipoImagem();
    return {
      nome: v.nome.trim(),
      cargo: t(v.cargo),
      organizacao: t(v.organizacao),
      telefone: t(v.telefone),
      email: t(v.email),
      site: t(v.site),
      fotoUrl: tipo === 'foto' ? t(v.fotoUrl) : null,
      fotoLargura: v.fotoLargura,
      fotoRedonda: v.fotoRedonda,
      usarLogoUnidade: tipo === 'logo',
      redes: v.redes
        .filter((r) => URL.test(r.url.trim()))
        .map((r) => ({ rede: r.rede, url: r.url.trim() })),
      bannerUrl: t(v.bannerUrl),
      bannerLargura: v.bannerLargura,
      bannerLink: t(v.bannerUrl) && URL.test(v.bannerLink.trim()) ? v.bannerLink.trim() : null,
      corDestaque: v.corDestaque,
      layout: v.layout,
    };
  }

  protected salvar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.unidadeId) {
      this.notificacao.erro('Confira os campos destacados.');
      return;
    }
    const v = this.form.getRawValue();
    const dados: AssinaturaRequest = {
      unidadeId: this.unidadeId,
      nome: v.nome.trim(),
      daUnidade: this.podeUnidade && v.daUnidade,
      padrao: v.padrao,
      conteudo: this.montarConteudo(),
    };
    const id = this.id();
    this.salvando.set(true);
    (id
      ? this.service.atualizarAssinatura(Number(id), dados)
      : this.service.criarAssinatura(dados)
    ).subscribe({
      next: () => {
        this.salvando.set(false);
        this.notificacao.sucesso('Assinatura salva.');
        this.router.navigate(['/mailing/assinaturas']);
      },
      error: () => this.salvando.set(false),
    });
  }
}
