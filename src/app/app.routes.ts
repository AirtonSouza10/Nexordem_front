import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import {
  anonimoGuard,
  authGuard,
  entradaHubGuard,
  perfilGuard,
  sistemaGuard,
} from './core/auth/auth.guards';

/** O sistema atual (sem prefixo de rota nesta versao; ver docs/hub-sistemas.md). */
const GESTAO = 'GESTAO_COMISSOES_EVENTOS';

export const routes: Routes = [
  {
    // pagina publica do hub (landing)
    path: '',
    pathMatch: 'full',
    title: 'Sistemas para gestão institucional',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  {
    path: 'sistemas-nexordem/:codigo',
    title: 'Sistema',
    loadComponent: () =>
      import('./features/landing/sistema-publico').then((m) => m.SistemaPublicoPagina),
  },
  {
    path: 'login',
    title: 'Entrar',
    canActivate: [anonimoGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'agenda',
    title: 'Agenda de eventos',
    loadComponent: () => import('./features/agenda/agenda').then((m) => m.Agenda),
  },
  {
    path: 'agenda/:slug',
    title: 'Evento',
    loadComponent: () =>
      import('./features/agenda/evento-publico').then((m) => m.EventoPublicoPagina),
  },
  {
    path: 'minha-inscricao',
    title: 'Minha inscrição',
    loadComponent: () =>
      import('./features/agenda/minha-inscricao').then((m) => m.MinhaInscricaoPagina),
  },
  {
    path: 'validar',
    title: 'Validar certificado',
    loadComponent: () =>
      import('./features/certificados/validar-certificado').then((m) => m.ValidarCertificado),
  },
  {
    path: 'validar/:codigo',
    title: 'Validar certificado',
    loadComponent: () =>
      import('./features/certificados/validar-certificado').then((m) => m.ValidarCertificado),
  },
  {
    path: 'descadastro/:token',
    title: 'Comunicados por e-mail',
    loadComponent: () => import('./features/campanhas/descadastro').then((m) => m.Descadastro),
  },
  {
    // links dos e-mails do Mailing (publicos, sem login)
    path: 'm/descadastro/:token',
    title: 'Cancelar inscrição',
    data: { modo: 'descadastro' },
    loadComponent: () =>
      import('./features/mailing-publico/preferencias-mailing').then((m) => m.PreferenciasMailing),
  },
  {
    path: 'm/preferencias/:token',
    title: 'Preferências de e-mail',
    data: { modo: 'preferencias' },
    loadComponent: () =>
      import('./features/mailing-publico/preferencias-mailing').then((m) => m.PreferenciasMailing),
  },
  {
    path: 'm/ver/:token',
    title: 'E-mail',
    loadComponent: () => import('./features/mailing-publico/ver-email').then((m) => m.VerEmail),
  },
  {
    path: 'm/remetente/:token',
    title: 'Confirmar remetente',
    loadComponent: () =>
      import('./features/mailing-publico/confirmar-remetente').then((m) => m.ConfirmarRemetente),
  },
  {
    path: 'm/inscricao/:unidadeId',
    title: 'Receba nossos e-mails',
    loadComponent: () =>
      import('./features/mailing-publico/inscricao-lista').then((m) => m.InscricaoLista),
  },
  {
    path: 'm/confirmar-inscricao/:token',
    title: 'Confirmar inscrição',
    loadComponent: () =>
      import('./features/mailing-publico/inscricao-lista').then((m) => m.ConfirmarInscricao),
  },
  {
    path: 'inscricao',
    title: 'Inscrição em comissões',
    loadComponent: () =>
      import('./features/inscricao-publica/inscricao-publica').then((m) => m.InscricaoPublica),
  },
  {
    // editor de e-mail em tela cheia (fora do shell)
    path: 'mailing/editor',
    title: 'Editor de e-mail',
    canActivate: [
      authGuard,
      sistemaGuard(GESTAO),
      perfilGuard('SUPER_ADMIN', 'GESTOR', 'MARKETING'),
    ],
    loadComponent: () => import('./features/mailing/editor-email').then((m) => m.EditorEmail),
  },
  {
    // o mesmo editor, com o conteudo de uma campanha
    path: 'mailing/campanhas/:campanhaId/conteudo',
    title: 'Conteúdo da campanha',
    canActivate: [
      authGuard,
      sistemaGuard(GESTAO),
      perfilGuard('SUPER_ADMIN', 'GESTOR', 'MARKETING'),
    ],
    loadComponent: () => import('./features/mailing/editor-email').then((m) => m.EditorEmail),
  },
  {
    // o mesmo editor, criando ou alterando um template (gestores)
    path: 'mailing/templates/novo',
    title: 'Novo template',
    canActivate: [authGuard, sistemaGuard(GESTAO), perfilGuard('SUPER_ADMIN', 'GESTOR')],
    loadComponent: () => import('./features/mailing/editor-email').then((m) => m.EditorEmail),
  },
  {
    path: 'mailing/templates/:templateId',
    title: 'Editar template',
    canActivate: [authGuard, sistemaGuard(GESTAO), perfilGuard('SUPER_ADMIN', 'GESTOR')],
    loadComponent: () => import('./features/mailing/editor-email').then((m) => m.EditorEmail),
  },
  {
    // o mesmo editor, com um e-mail automatico dos eventos (modelos de e-mail)
    path: 'modelos-email/:modeloId/editor',
    title: 'E-mail do evento',
    canActivate: [authGuard, sistemaGuard(GESTAO), perfilGuard('SUPER_ADMIN', 'GESTOR')],
    loadComponent: () => import('./features/mailing/editor-email').then((m) => m.EditorEmail),
  },
  {
    // o mesmo editor, com o template personalizado de um e-mail do evento (aba E-mails)
    path: 'eventos/:eventoId/emails-automaticos/:finalidade/editor',
    title: 'E-mail do evento',
    canActivate: [authGuard, sistemaGuard(GESTAO)],
    loadComponent: () => import('./features/mailing/editor-email').then((m) => m.EditorEmail),
  },
  {
    // painel do administrador master (dono da plataforma), fora do shell dos sistemas
    path: 'master',
    canActivate: [authGuard, perfilGuard('ADMIN_MASTER')],
    loadComponent: () => import('./features/master/master-shell').then((m) => m.MasterShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'empresas' },
      {
        path: 'empresas',
        title: 'Empresas',
        loadComponent: () =>
          import('./features/master/empresas-lista').then((m) => m.EmpresasLista),
      },
      {
        path: 'empresas/:id',
        title: 'Empresa',
        loadComponent: () =>
          import('./features/master/empresa-detalhe').then((m) => m.EmpresaDetalhe),
      },
      {
        path: 'sistemas',
        title: 'Catálogo de sistemas',
        loadComponent: () =>
          import('./features/master/sistemas-catalogo').then((m) => m.SistemasCatalogo),
      },
      {
        path: 'auditoria',
        title: 'Auditoria',
        loadComponent: () =>
          import('./features/master/auditoria-master').then((m) => m.AuditoriaMaster),
      },
    ],
  },
  {
    // hub: "Meus sistemas" (quem tem um unico sistema entra direto nele)
    path: 'sistemas',
    title: 'Meus sistemas',
    canActivate: [authGuard, entradaHubGuard],
    loadComponent: () => import('./features/sistemas/meus-sistemas').then((m) => m.MeusSistemas),
  },
  {
    path: '',
    canActivate: [authGuard, sistemaGuard(GESTAO)],
    data: { sistema: GESTAO },
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'inicio',
        title: 'Início',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'unidades',
        title: 'Unidades',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/unidades/unidades-lista').then((m) => m.UnidadesLista),
      },
      {
        path: 'eventos',
        title: 'Eventos',
        loadComponent: () => import('./features/eventos/eventos-lista').then((m) => m.EventosLista),
      },
      {
        path: 'eventos/:id/inscricoes',
        title: 'Inscrições do evento',
        loadComponent: () =>
          import('./features/inscricoes-evento/inscricoes-evento').then((m) => m.InscricoesEvento),
      },
      {
        path: 'eventos/:id/checkin',
        title: 'Check-in',
        loadComponent: () => import('./features/presenca/checkin').then((m) => m.Checkin),
      },
      {
        path: 'eventos/:id/presenca',
        title: 'Presença do evento',
        loadComponent: () =>
          import('./features/presenca/presenca-evento').then((m) => m.PresencaEvento),
      },
      {
        path: 'eventos/:id/relatorios',
        title: 'Painel do evento',
        loadComponent: () =>
          import('./features/painel-evento/painel-evento').then((m) => m.PainelEvento),
      },
      {
        path: 'eventos/:id/campanhas',
        title: 'Campanhas de e-mail',
        loadComponent: () =>
          import('./features/campanhas/campanhas-evento').then((m) => m.CampanhasEvento),
      },
      {
        path: 'eventos/:id/campanhas/nova',
        title: 'Nova campanha de e-mail',
        loadComponent: () =>
          import('./features/campanhas/nova-campanha').then((m) => m.NovaCampanha),
      },
      {
        path: 'eventos/:id/campanhas/:envioId',
        title: 'Campanha de e-mail',
        loadComponent: () =>
          import('./features/campanhas/campanha-detalhe').then((m) => m.CampanhaDetalhe),
      },
      {
        path: 'eventos/:id',
        title: 'Evento',
        loadComponent: () => import('./features/eventos/evento-editor').then((m) => m.EventoEditor),
      },
      {
        path: 'modelos-email',
        title: 'Modelos de e-mail',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/emails/modelos-email').then((m) => m.ModelosEmail),
      },
      {
        path: 'modelos-email/:id',
        title: 'Modelo de e-mail',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/emails/modelo-email-editor').then((m) => m.ModeloEmailEditor),
      },
      {
        path: 'modelos-certificado',
        title: 'Modelos de certificado',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/certificados/modelos-certificado').then((m) => m.ModelosCertificado),
      },
      {
        path: 'modelos-certificado/visual/:id',
        title: 'Editor de certificado',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/certificados/editor-certificado/editor-certificado').then(
            (m) => m.EditorCertificado,
          ),
      },
      {
        path: 'modelos-certificado/editor-visual-previa',
        title: 'Editor visual de certificados (prévia)',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/certificados/editor-visual-previa').then((m) => m.EditorVisualPrevia),
      },
      {
        path: 'modelos-certificado/:id',
        title: 'Modelo de certificado',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/certificados/modelo-certificado-editor').then(
            (m) => m.ModeloCertificadoEditor,
          ),
      },
      {
        path: 'comissoes',
        title: 'Comissões',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/comissoes/comissoes-lista').then((m) => m.ComissoesLista),
      },
      {
        path: 'comissoes/:id',
        title: 'Comissão',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/comissoes/comissao-detalhe').then((m) => m.ComissaoDetalhe),
      },
      {
        path: 'inscricoes',
        title: 'Inscrições',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/inscricoes/inscricoes-lista').then((m) => m.InscricoesLista),
      },
      {
        path: 'pessoas',
        title: 'Pessoas',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/pessoas/pessoas-lista').then((m) => m.PessoasLista),
      },
      {
        path: 'pessoas/:id',
        title: 'Ficha da pessoa',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () => import('./features/pessoas/pessoa-ficha').then((m) => m.PessoaFicha),
      },
      {
        path: 'categorias-participante',
        title: 'Categorias de participante',
        canActivate: [perfilGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import('./features/precos/categorias-lista').then((m) => m.CategoriasLista),
      },
      {
        path: 'descontos-padrao',
        title: 'Descontos padrão',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/precos/descontos-padrao').then((m) => m.DescontosPadrao),
      },
      {
        path: 'tipos-pessoa',
        title: 'Tipos de pessoa',
        canActivate: [perfilGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import('./features/tipos-pessoa/tipos-pessoa-lista').then((m) => m.TiposPessoaLista),
      },
      {
        path: 'mailing',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR', 'MARKETING')],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'visao-geral' },
          {
            path: 'visao-geral',
            title: 'Visão geral do mailing',
            loadComponent: () =>
              import('./features/mailing/visao-geral-mailing').then(
                (m) => m.VisaoGeralMailingPagina,
              ),
          },
          {
            path: 'calendario',
            title: 'Calendário de campanhas',
            loadComponent: () =>
              import('./features/mailing/calendario-campanhas').then((m) => m.CalendarioCampanhas),
          },
          {
            path: 'campanhas',
            title: 'Campanhas',
            loadComponent: () =>
              import('./features/mailing/campanhas-lista').then((m) => m.CampanhasLista),
          },
          {
            path: 'campanhas/nova',
            title: 'Nova campanha',
            loadComponent: () =>
              import('./features/mailing/campanha-pagina').then((m) => m.CampanhaPagina),
          },
          {
            path: 'campanhas/:campanhaId',
            title: 'Campanha',
            loadComponent: () =>
              import('./features/mailing/campanha-pagina').then((m) => m.CampanhaPagina),
          },
          {
            path: 'contatos',
            title: 'Contatos',
            loadComponent: () =>
              import('./features/mailing/contatos-lista').then((m) => m.ContatosLista),
          },
          {
            path: 'contatos/importar',
            title: 'Importar contatos',
            loadComponent: () =>
              import('./features/mailing/importar-contatos').then((m) => m.ImportarContatos),
          },
          {
            path: 'contatos/:id',
            title: 'Contato',
            loadComponent: () =>
              import('./features/mailing/contato-ficha').then((m) => m.ContatoFicha),
          },
          {
            path: 'categorias',
            title: 'Categorias de contato',
            loadComponent: () =>
              import('./features/mailing/categorias-lista').then((m) => m.CategoriasLista),
          },
          {
            path: 'templates',
            title: 'Templates',
            loadComponent: () =>
              import('./features/mailing/templates-galeria').then((m) => m.TemplatesGaleria),
          },
          {
            path: 'assinaturas',
            title: 'Assinaturas',
            loadComponent: () =>
              import('./features/mailing/assinaturas-lista').then((m) => m.AssinaturasLista),
          },
          {
            path: 'assinaturas/nova',
            title: 'Nova assinatura',
            loadComponent: () =>
              import('./features/mailing/assinatura-editor').then((m) => m.AssinaturaEditor),
          },
          {
            path: 'assinaturas/:id',
            title: 'Editar assinatura',
            loadComponent: () =>
              import('./features/mailing/assinatura-editor').then((m) => m.AssinaturaEditor),
          },
          {
            path: 'midias',
            title: 'Mídias',
            loadComponent: () =>
              import('./features/mailing/midias-lista').then((m) => m.MidiasLista),
          },
          {
            path: 'configuracoes',
            title: 'Configurações do mailing',
            canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
            loadComponent: () =>
              import('./features/mailing/configuracoes-mailing').then(
                (m) => m.ConfiguracoesMailing,
              ),
          },
          {
            path: 'supressao',
            title: 'Lista de supressão',
            loadComponent: () =>
              import('./features/mailing/supressao-lista').then((m) => m.SupressaoLista),
          },
        ],
      },
      {
        path: 'identidade-visual',
        title: 'Identidade visual',
        canActivate: [perfilGuard('SUPER_ADMIN', 'GESTOR')],
        loadComponent: () =>
          import('./features/identidade-visual/identidade-visual').then((m) => m.IdentidadeVisual),
      },
      {
        path: 'design-system',
        title: 'Design system',
        canActivate: [perfilGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import('./features/design-system/design-system').then((m) => m.DesignSystem),
      },
      {
        path: 'auditoria',
        title: 'Auditoria',
        canActivate: [perfilGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import('./features/auditoria/auditoria-lista').then((m) => m.AuditoriaLista),
      },
      // a antiga tela Gestores virou Usuarios (o endereco antigo continua valendo)
      { path: 'gestores', pathMatch: 'full', redirectTo: 'usuarios' },
      {
        path: 'usuarios',
        title: 'Usuários',
        canActivate: [perfilGuard('SUPER_ADMIN')],
        loadComponent: () =>
          import('./features/gestores/gestores-lista').then((m) => m.GestoresLista),
      },
    ],
  },
  // endereco desconhecido: logado vai para os sistemas, visitante para a pagina publica
  { path: '**', redirectTo: () => (inject(AuthService).autenticado() ? '/sistemas' : '/') },
];
