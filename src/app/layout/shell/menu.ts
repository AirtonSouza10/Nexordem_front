import { Perfil } from '../../core/models/auth.models';

export interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: string;
  perfis?: Perfil[];
}

export interface SecaoMenu {
  titulo: string;
  itens: ItemMenu[];
}

const GESTAO: Perfil[] = ['SUPER_ADMIN', 'GESTOR'];
const ADMIN: Perfil[] = ['SUPER_ADMIN'];
/** Todos menos MARKETING (que so acessa o Mailing). */
const SISTEMA: Perfil[] = ['SUPER_ADMIN', 'GESTOR', 'PRESIDENTE_COMISSAO', 'EQUIPE_EVENTO'];
const MAILING: Perfil[] = ['SUPER_ADMIN', 'GESTOR', 'MARKETING'];

/** Menu lateral agrupado por secoes. Cada item so aparece para os perfis permitidos. */
export const MENU: SecaoMenu[] = [
  {
    titulo: 'Visão geral',
    itens: [{ rota: '/inicio', rotulo: 'Dashboard', icone: 'dashboard', perfis: SISTEMA }],
  },
  {
    titulo: 'Institucional',
    itens: [
      { rota: '/unidades', rotulo: 'Unidades', icone: 'apartment', perfis: GESTAO },
      { rota: '/comissoes', rotulo: 'Comissões', icone: 'groups', perfis: GESTAO },
      { rota: '/pessoas', rotulo: 'Pessoas', icone: 'badge', perfis: GESTAO },
      { rota: '/inscricoes', rotulo: 'Inscrições', icone: 'how_to_reg', perfis: GESTAO },
      { rota: '/tipos-pessoa', rotulo: 'Tipos de pessoa', icone: 'category', perfis: ADMIN },
    ],
  },
  {
    titulo: 'Eventos',
    itens: [
      { rota: '/eventos', rotulo: 'Eventos', icone: 'event', perfis: SISTEMA },
      {
        rota: '/modelos-certificado',
        rotulo: 'Certificados',
        icone: 'workspace_premium',
        perfis: GESTAO,
      },
      { rota: '/modelos-email', rotulo: 'E-mails', icone: 'mail', perfis: GESTAO },
      { rota: '/descontos-padrao', rotulo: 'Descontos padrão', icone: 'sell', perfis: GESTAO },
      {
        rota: '/categorias-participante',
        rotulo: 'Categorias de participante',
        icone: 'style',
        perfis: ADMIN,
      },
    ],
  },
  {
    titulo: 'Mailing',
    itens: [
      {
        rota: '/mailing/visao-geral',
        rotulo: 'Visão geral',
        icone: 'monitoring',
        perfis: MAILING,
      },
      { rota: '/mailing/campanhas', rotulo: 'Campanhas', icone: 'campaign', perfis: MAILING },
      { rota: '/mailing/contatos', rotulo: 'Contatos', icone: 'contact_mail', perfis: MAILING },
      { rota: '/mailing/categorias', rotulo: 'Categorias', icone: 'sell', perfis: MAILING },
      {
        rota: '/mailing/editor',
        rotulo: 'Editor de e-mail',
        icone: 'edit_square',
        perfis: MAILING,
      },
      {
        rota: '/mailing/templates',
        rotulo: 'Templates',
        icone: 'dashboard_customize',
        perfis: MAILING,
      },
      { rota: '/mailing/assinaturas', rotulo: 'Assinaturas', icone: 'signature', perfis: MAILING },
      { rota: '/mailing/midias', rotulo: 'Mídias', icone: 'photo_library', perfis: MAILING },
      {
        rota: '/mailing/configuracoes',
        rotulo: 'Configurações do mailing',
        icone: 'tune',
        perfis: GESTAO,
      },
    ],
  },
  {
    titulo: 'Configurações',
    itens: [
      {
        rota: '/identidade-visual',
        rotulo: 'Identidade visual',
        icone: 'branding_watermark',
        perfis: GESTAO,
      },
      { rota: '/gestores', rotulo: 'Gestores', icone: 'manage_accounts', perfis: ADMIN },
      { rota: '/auditoria', rotulo: 'Auditoria', icone: 'history', perfis: ADMIN },
      { rota: '/design-system', rotulo: 'Design system', icone: 'palette', perfis: ADMIN },
    ],
  },
];

/** Secoes com os itens que o perfil pode ver (secoes vazias somem). */
export function menuDoPerfil(perfil: Perfil | null | undefined): SecaoMenu[] {
  if (!perfil) return [];
  return MENU.map((s) => ({
    ...s,
    itens: s.itens.filter((i) => !i.perfis || i.perfis.includes(perfil)),
  })).filter((s) => s.itens.length > 0);
}

/** Localiza o item do menu (e sua secao) que corresponde a uma URL. */
export function itemDaUrl(url: string): { secao: SecaoMenu; item: ItemMenu } | null {
  const caminho = url.split(/[?#]/)[0];
  for (const secao of MENU) {
    for (const item of secao.itens) {
      if (caminho === item.rota || caminho.startsWith(item.rota + '/')) return { secao, item };
    }
  }
  return null;
}
