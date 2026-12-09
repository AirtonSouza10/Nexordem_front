# Checklist visual da identidade (Fase 9)

Conferido em 09/12/2026 com o build de produção, dados de exemplo e o backend local.
Os prints de cada fase ficam na pasta do projeto `identidade-visual/faseN/`.

## Marca

- [x] Logo do Nexordem fixo; logo do cliente cadastrável, com herança unidade → unidade-mãe → geral → Nexordem.
- [x] Logo do cliente no menu (versão para fundo escuro), nas páginas públicas, e-mails, certificados e lista de presença.
- [x] SVGs oficiais otimizados com SVGO (184 KB → 60 KB) e desenho idêntico pixel a pixel.
- [x] Favicon, ícones PWA e imagem de compartilhamento gerados dos SVGs.
- [x] Inter e Space Grotesk servidas pelo próprio app (sem CDN).

## Tokens e estilos

- [x] Nenhuma cor hexadecimal fixa nos componentes (exceto dados do certificado e a página de tokens).
- [x] Cores do tema Material antigas trocadas pelos tokens `--nx-*` (restam só as escalas de fonte do tema).
- [x] Estilos de status antigos (`.status.sd-*`, `.status-evento`) removidos em favor do `app-status-badge`.

## Telas (360, 768, 1280, 1440 e 1920px)

- [x] Login dividido; no celular, só formulário com logo colorido.
- [x] Painel da unidade e do evento com StatCards e gráficos teal/navy.
- [x] Listagens com PageHeader, filtros em chips, StatusBadge, skeleton e estado vazio.
- [x] Detalhes de comissão, pessoa e evento com cabeçalho-resumo e abas.
- [x] Formulário do evento em cartões com rodapé fixo.
- [x] Check-in com botões grandes e resultado de alto contraste.
- [x] Páginas públicas com o logo da unidade organizadora.
- [x] Menu lateral recolhível e gaveta abaixo de 1024px.

## Acessibilidade (WCAG 2.1 AA)

- [x] axe-core sem violações em 28 telas (internas e públicas).
- [x] Contraste AA: texto secundário do menu corrigido (4.05 → 5.5:1); resultado do check-in em cor sólida com texto branco.
- [x] Foco visível em campos, chips, botões e itens do menu; link "Pular para o conteúdo".
- [x] Texto alternativo "Logotipo da {unidade}" no front, nos e-mails e nos certificados.
- [x] Barras de progresso, checkboxes de seleção e barra do editor de texto com nome acessível.
- [x] Gráficos com número em texto, legenda e tabela para leitor de tela.
- [x] `prefers-reduced-motion` respeitado.

## Testes

- [x] Front: `ng build` sem avisos; `ng test` 66/66.
- [x] Back: 174/174.
