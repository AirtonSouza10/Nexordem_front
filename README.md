# Nexordem — Frontend

Telas da Gestão Institucional da OAB/DF. A API (Spring Boot) está em
[Nexordem_back](https://github.com/AirtonSouza10/Nexordem_back).

**Stack:** Angular 22 (standalone components, signals), Angular Material 3, Reactive Forms, lazy loading por tela,
interceptors HTTP (JWT com refresh automático e mensagens de erro), guards por perfil, Vitest.

## Como rodar

1. Node 24 LTS.
2. `npm install`
3. Suba a API (veja o README do backend) em http://localhost:8080.
4. `npm start` e abra http://localhost:4200.

A URL da API fica em `src/environments/environment.ts` (`apiUrl`). A origem do frontend precisa estar em
`CORS_ORIGENS` no `.env` do backend.

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` | servidor de desenvolvimento (porta 4200) |
| `npm test` | testes unitários (Vitest) |
| `npm run build` | build de produção em `dist/nexordem-front` |
| `npm run icones` | regenera o subconjunto de ícones (rode ao usar um ícone novo) |
| `npm run marca:icones` | gera favicon, ícones PWA e imagem de compartilhamento a partir dos SVGs da marca |
| `npm run marca:otimizar` | otimiza os SVGs da marca com SVGO, sem alterar o desenho |

Identidade visual, tokens, componentes e padrões de tela: [docs/design-system.md](docs/design-system.md).

Hub de sistemas (empresas, sistemas liberados, perfil por sistema) e o passo a passo para plugar um sistema
novo (rotas com `sistemaGuard` e `data.sistema`, menu, cartão no hub e na landing): `docs/hub-sistemas.md` no
repositório do backend.

## Telas

| Rota | Tela | Quem acessa |
|---|---|---|
| `/login` | Login | todos |
| `/inscricao` | Formulário público de inscrição em comissões (sem login) | público |
| `/inicio` | Painel da unidade: cards, tabela por comissão e pessoas por tipo, com exportação | SUPER_ADMIN e GESTOR |
| `/comissoes`, `/comissoes/:id` | Comissões da unidade; detalhe com abas Diretoria, Membros, Estudantes e ouvintes, Pendentes | SUPER_ADMIN e GESTOR |
| `/inscricoes` | Inscrições pendentes com filtros, aprovação e rejeição (também em lote) | SUPER_ADMIN e GESTOR |
| `/pessoas`, `/pessoas/:id` | Busca por nome, CPF ou OAB; ficha com todas as comissões e cargos | SUPER_ADMIN e GESTOR |
| `/unidades` | Sede e subseções | SUPER_ADMIN e GESTOR da sede |
| `/tipos-pessoa` | Tipos de pessoa (Advogado, Estudante, Ouvinte e novos) | SUPER_ADMIN |
| `/gestores` | Usuários gestores e suas unidades | SUPER_ADMIN |
| `/auditoria` | Histórico de alterações, com o que mudou em cada registro | SUPER_ADMIN |
| `/eventos`, `/eventos/:id` | Eventos (cartões com vagas ocupadas e valor arrecadado); editor com abas de dados, programação, equipe, ingressos e descontos, formulário, e-mails, certificados e publicação | SUPER_ADMIN, GESTOR e equipe do evento |
| `/eventos/:id/relatorios` | Painel do evento: indicadores, atalhos, arrecadação prevista × confirmada, inscrições por situação e categoria, descontos, presença por sessão, certificados e exportação .xlsx | gestão e organização do evento |
| `/eventos/:id/inscricoes` | Inscrições, pagamentos e comprovantes, inscrição manual, importação e exportação | gestão e organização do evento |
| `/eventos/:id/checkin`, `/eventos/:id/presenca` | Check-in por QR code e presença por sessão | equipe do evento |
| `/eventos/:id/campanhas` | Campanhas de e-mail (com agendamento e certificado em anexo) | gestão e organização do evento |
| `/modelos-email`, `/modelos-certificado` | Modelos de e-mail e de certificado (HTML ou editor visual) | SUPER_ADMIN e GESTOR |
| `/agenda`, `/agenda/:slug` | Agenda pública e inscrição em eventos | público |
| `/minha-inscricao` | Consulta, cancelamento, comprovante e certificados do participante | público |
| `/validar`, `/validar/:codigo` | Validação pública de certificado | público |
| `/descadastro/:token` | Deixar de receber e-mails de campanha | público |

As tabelas viram cartões em telas estreitas (sem rolagem horizontal).

As listagens de Painel, Comissões, Pessoas e Inscrições têm o botão **Exportar Excel**, que baixa a planilha com
os filtros da tela (CPF mascarado).

## Estrutura

```
src/app
  core/        autenticação (serviço, guards), interceptors HTTP e modelos (interfaces da API)
  features/    uma pasta por tela, carregada sob demanda
  layout/      menu lateral e barra superior (responsivos)
  shared/      diálogos, máscaras de CPF/telefone, validadores, unidade selecionada, exportação
```
