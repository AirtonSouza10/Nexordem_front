# Design system do Nexordem

Guia de uso da identidade visual no front-end. A fonte da verdade dos valores é
`src/styles/_tokens.scss`; a tela **Configurações › Design system** (`/design-system`, só para
super administrador) mostra todos os tokens e componentes ao vivo.

## Princípios

- **Tokens sempre.** Nenhuma cor, espaçamento, raio ou sombra fixa nos componentes: use as
  variáveis `--nx-*`. As únicas exceções são dados (ex.: cor padrão de texto de um certificado)
  e sobreposições translúcidas da câmera do check-in.
- **Navy estrutura, teal destaca.** Navy (`--nx-navy`) é a cor principal (menu, títulos,
  botão primário). Teal (`--nx-teal`) indica ação, seleção e dados em destaque.
- **WCAG AA.** Texto com contraste mínimo de 4.5:1 (3:1 para texto grande e elementos
  gráficos). Status nunca é só cor: sempre ícone ou ponto mais rótulo.
- **Marca intocada.** Os SVGs oficiais ficam em `public/assets/brand/` e não são editados à mão.

## Marca

| Arquivo                                                          | Uso                                         |
| ---------------------------------------------------------------- | ------------------------------------------- |
| `nexordem-horizontal-colorido.svg`                               | login no celular, fundo claro               |
| `nexordem-vertical-branco.svg`                                   | painel navy do login                        |
| `nexordem-horizontal-branco.svg` / `nexordem-simbolo-branco.svg` | menu lateral, quando o cliente não tem logo |
| `nexordem-simbolo-colorido.svg`                                  | estado vazio                                |
| `nexordem-icone-app.svg`, `nexordem-avatar-redes.svg`            | ícones e PWA (`npm run marca:icones`)       |

- **Logo do Nexordem é fixo.** O logo do **cliente** é cadastrado em
  **Configurações › Identidade visual** e aparece no menu, nas páginas públicas, nos e-mails,
  nos certificados e na lista de presença. Ordem de busca: unidade → unidade-mãe → logo geral do
  cliente → Nexordem.
- Texto alternativo padrão de logo do cliente: **"Logotipo da {unidade}"**. Logo do Nexordem:
  "Nexordem". Imagem decorativa: `alt=""`.
- Otimização: `npm run marca:otimizar` (SVGO com `scripts/svgo.config.mjs`, precisão 4).
  Na Fase 9 os arquivos caíram de 184 KB para 60 KB, com o desenho idêntico pixel a pixel
  (comparação renderizada em 3x).

## Tokens

### Cor

| Token                                                                | Valor     | Uso                                                               |
| -------------------------------------------------------------------- | --------- | ----------------------------------------------------------------- |
| `--nx-navy`                                                          | `#0B1B3F` | cor principal, menu, títulos (`--nx-primary`)                     |
| `--nx-teal`                                                          | `#12A594` | destaque, ícones, bordas de seleção                               |
| `--nx-teal-700`                                                      | `#0E7C70` | texto e links teal sobre fundo claro (`--nx-accent-text`, 5.08:1) |
| `--nx-teal-bright`                                                   | `#3DD6C3` | destaque sobre fundo escuro (item ativo do menu, foco)            |
| `--nx-slate`                                                         | `#5B6475` | texto secundário (`--nx-text-muted`)                              |
| `--nx-mist`                                                          | `#C9D2E3` | texto secundário sobre navy                                       |
| `--nx-ink`                                                           | `#111827` | texto principal (`--nx-text`)                                     |
| escalas `--nx-navy-50…900`, `--nx-teal-50…900`, `--nx-neutral-0…900` |           | fundos, bordas, gráficos                                          |

Semânticas (sempre em par fundo + texto): `--nx-success(-bg|-text)`, `--nx-warning(-bg|-text)`,
`--nx-error(-bg|-text)`, `--nx-info(-bg|-text)`, `--nx-neutral-bg/-text`.

Superfícies: `--nx-bg` (fundo da área de conteúdo), `--nx-surface` (cartões, tabelas, diálogos),
`--nx-surface-muted`, `--nx-border`, `--nx-border-strong`, `--nx-focus-ring`.

**Gráficos:** `--nx-chart-1` (teal, série principal), `--nx-chart-2` (navy-500, série
secundária), `--nx-chart-trilho` (fundo da barra). Paleta validada para daltonismo (ΔE ≥ 21 entre
as séries) e contraste ≥ 3:1 sobre a superfície. Como o navy da marca tem pouca saturação, os
gráficos sempre mostram o número em texto e legenda quando há duas séries.

O modo escuro já tem a estrutura em `[data-theme='dark']`, mas ainda não tem botão para ligar.

### Tipografia

- `--nx-font-sans`: **Inter** (texto e interface).
- `--nx-font-display`: **Space Grotesk** (títulos de página, números de destaque; classe `.nx-display`).
- Escala: `--nx-text-xs` 12 · `sm` 14 · `md` 16 · `lg` 18 · `xl` 20 · `2xl` 24 · `3xl` 30 · `4xl` 36.
- Pesos: `--nx-weight-regular|medium|semibold|bold`. Números em tabelas usam algarismos tabulares.
- Fontes self-hosted (`@fontsource`), sem CDN. Ícones: Material Symbols Rounded em subconjunto;
  **rode `npm run icones` sempre que usar um ícone novo.**

### Espaço, forma e movimento

- Espaçamento em grade de 4px: `--nx-space-1` (4) … `--nx-space-16` (64).
- Raios: `sm` 6 · `md` 8 · `lg` 12 (cartões) · `xl` 16 · `full`.
- Sombras: `--nx-shadow-xs` (cartões) · `sm` · `md` (hover) · `lg` (menus, diálogos).
- Camadas: `--nx-z-sticky|sidebar|overlay|dialog|toast`.
- Movimento: `--nx-duration-fast|base|slow` (150–250ms) com `--nx-ease`; desligado com
  `prefers-reduced-motion`.

### Mixins (`@use 'telas';`)

- `telas.titulo-pagina`: h1 de página (display, 30px, navy; 24px no celular).
- `telas.cartao`: borda, raio 12, superfície e sombra xs.

## Componentes (`src/app/shared/ui`)

| Componente            | Quando usar                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `app-page-header`     | topo de toda tela: `titulo`, `subtitulo`, `voltar`; botões com o atributo `acoes`                                                    |
| `app-stat-card`       | indicador: `rotulo`, `valor`, `icone`, `complemento`, `legenda`, `variacao`, `tom` (teal, navy, sucesso, alerta, erro, info), `link` |
| `app-status-badge`    | status com ponto e rótulo; a cor vem de `TOM_DO_STATUS`                                                                              |
| `app-filtro-chips`    | filtro de escolha única com poucas opções fixas; usa `formControlName`, chip "Todos" vale `null`                                     |
| `app-data-table`      | lista padrão com busca, slots `[filtros]` `[acoes]` `[lote]` `[vazio-acao]`, paginação, skeleton e vazio                             |
| `app-empty-state`     | nada encontrado; `compacto` dentro de tabelas                                                                                        |
| `app-skeleton`        | carregamento: `tipo="tabela"                                                                                                         | "cards"` |
| `app-form-section`    | seção de formulário em cartão com título e colunas                                                                                   |
| `app-file-upload`     | envio de arquivo com prévia em fundo claro e escuro                                                                                  |
| `app-grafico-barras`  | comparação entre categorias, até 2 séries (teal e navy)                                                                              |
| `app-grafico-colunas` | evolução no tempo (ex.: inscrições por dia), com dica e tabela para leitor de tela                                                   |
| `confirmar()`         | diálogo de confirmação (variante perigo para ações destrutivas)                                                                      |

## Padrões de tela

- **Login:** painel navy com logo vertical branco e frase; formulário à direita. Abaixo de 900px,
  só o formulário com o logo horizontal colorido.
- **Painéis:** grade de StatCards (2 por linha no celular), gráficos em cartões, lista do que pede atenção.
- **Listagens:** PageHeader → resumo → busca + selects → filtros em chips (linha própria) →
  tabela em cartão com StatusBadge, skeleton e EmptyState. Nomes em tabela sem sublinhado até o hover.
- **Detalhes** (comissão, pessoa, evento): `.cabecalho-detalhe` (cartão com faixa teal à esquerda,
  título, selos, ações e faixa de números) seguido de abas. Estilos em `shared/detalhe.scss`.
- **Formulários longos:** seções em cartão, campos `outline`, validação inline com `mat-error`,
  botões fixos no rodapé (`.rodape-form`). Assistentes usam stepper.
- **Check-in:** alvos de toque de 48–56px, contador navy, resultado em cor sólida com texto branco.
- **Páginas públicas:** topo com logo do cliente e faixa teal, conteúdo em cartões, navegação
  rolável no celular.
- **Responsividade:** conferir em 360, 768, 1280 e 1920px. Menu vira gaveta abaixo de 1024px.

## Acessibilidade

- Foco visível global (`:focus-visible` com `--nx-focus-ring`) e link "Pular para o conteúdo".
- Toda barra de progresso tem `aria-label`; checkboxes sem texto visível usam `aria-label`.
- A barra do editor de texto (Quill) recebe nomes em português via `rotularBarraQuill()`.
- Verificação automática com axe-core (WCAG 2.1 A/AA) em todas as telas principais: sem
  violações na Fase 9.

## Checklist para uma tela nova

1. Usou `app-page-header` (ou `telas.titulo-pagina`) e só tokens `--nx-*`?
2. Status com `app-status-badge`, carregamento com `app-skeleton`, vazio com `app-empty-state`?
3. Ícone novo? Rodou `npm run icones`?
4. Testou com teclado (Tab visível, Esc fecha) e em 360px?
5. Imagens com `alt` (logo do cliente: "Logotipo da {unidade}")?
