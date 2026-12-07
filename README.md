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
