import type { FinalidadeEmailEvento } from './emails.models';
// Mailing (campanhas de e-mail institucionais): contatos, categorias e supressao.

export type StatusContato = 'ATIVO' | 'DESCADASTRADO' | 'BOUNCE' | 'INVALIDO';
export type BaseLegalLgpd = 'CONSENTIMENTO' | 'LEGITIMO_INTERESSE' | 'OUTRO';
export type OrigemContato = 'MANUAL' | 'IMPORTACAO' | 'FORMULARIO' | 'PESSOAS' | 'EVENTO';
export type MotivoSupressao = 'DESCADASTRO' | 'BOUNCE' | 'RECLAMACAO' | 'MANUAL';
export type AcaoDuplicado = 'IGNORAR' | 'ATUALIZAR';

export const NOME_STATUS_CONTATO: Record<StatusContato, string> = {
  ATIVO: 'Ativo',
  DESCADASTRADO: 'Descadastrado',
  BOUNCE: 'Bounce',
  INVALIDO: 'Inválido',
};

export const NOME_BASE_LEGAL: Record<BaseLegalLgpd, string> = {
  CONSENTIMENTO: 'Consentimento',
  LEGITIMO_INTERESSE: 'Legítimo interesse',
  OUTRO: 'Outra base legal',
};

export const DICA_BASE_LEGAL: Record<BaseLegalLgpd, string> = {
  CONSENTIMENTO:
    'A pessoa autorizou expressamente receber e-mails (formulário, ficha assinada etc.).',
  LEGITIMO_INTERESSE:
    'Relação já existente com a instituição (membro, inscrito em evento), com opção de descadastro.',
  OUTRO:
    'Outra hipótese da LGPD (obrigação legal, execução de contrato...). Documente internamente.',
};

export const NOME_ORIGEM: Record<OrigemContato, string> = {
  MANUAL: 'Cadastro manual',
  IMPORTACAO: 'Importação de planilha',
  FORMULARIO: 'Formulário público',
  PESSOAS: 'Pessoas do sistema',
  EVENTO: 'Evento',
};

export const NOME_MOTIVO_SUPRESSAO: Record<MotivoSupressao, string> = {
  DESCADASTRO: 'Descadastro',
  BOUNCE: 'Bounce permanente',
  RECLAMACAO: 'Reclamação (spam)',
  MANUAL: 'Inclusão manual',
};

/** Cores sugeridas para as categorias (paleta da marca e complementares). */
export const CORES_CATEGORIA = [
  '#12A594',
  '#0B1B3F',
  '#1D4ED8',
  '#7C3AED',
  '#DB2777',
  '#DC2626',
  '#EA580C',
  '#CA8A04',
  '#16A34A',
  '#0891B2',
  '#475569',
];

export interface CategoriaContato {
  id: number;
  unidadeId: number;
  nome: string;
  descricao: string | null;
  cor: string;
  ativo: boolean;
  totalAtivos: number;
  totalContatos: number;
}

export interface CategoriaContatoRequest {
  unidadeId: number;
  nome: string;
  descricao?: string | null;
  cor?: string | null;
  ativo?: boolean;
}

export interface Contato {
  id: number;
  unidadeId: number;
  categoriaId: number;
  categoriaNome: string;
  categoriaCor: string;
  nome: string;
  email: string;
  telefone: string | null;
  organizacao: string | null;
  cargo: string | null;
  cidade: string | null;
  uf: string | null;
  pessoaId: number | null;
  camposExtras: Record<string, string>;
  status: StatusContato;
  baseLegalLgpd: BaseLegalLgpd;
  origem: OrigemContato;
  consentimentoEm: string | null;
  descadastradoEm: string | null;
  motivoDescadastro: string | null;
  suprimido: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ContatoRequest {
  unidadeId: number;
  categoriaId: number | null;
  nome: string;
  email: string;
  telefone?: string | null;
  organizacao?: string | null;
  cargo?: string | null;
  cidade?: string | null;
  uf?: string | null;
  pessoaId?: number | null;
  camposExtras?: Record<string, string>;
  baseLegalLgpd: BaseLegalLgpd | null;
  consentimentoRegistrado?: boolean;
}

export interface FiltroContatos {
  unidadeId: number;
  termo?: string | null;
  categoriaId?: number | null;
  status?: StatusContato | null;
  page?: number;
  size?: number;
  sort?: string;
}

export interface Supressao {
  id: number;
  unidadeId: number;
  email: string;
  motivo: MotivoSupressao;
  observacao: string | null;
  criadoEm: string;
}

export interface ImportacaoContatos {
  id: number;
  nomeArquivo: string;
  colunas: string[];
  amostra: string[][];
  totalLinhas: number;
  sugestao: Partial<Record<CampoImportacao, number>>;
}

export type CampoImportacao =
  'nome' | 'email' | 'telefone' | 'organizacao' | 'cargo' | 'cidade' | 'uf' | 'categoria';

export const CAMPOS_IMPORTACAO: {
  campo: CampoImportacao;
  rotulo: string;
  obrigatorio?: boolean;
}[] = [
  { campo: 'email', rotulo: 'E-mail', obrigatorio: true },
  { campo: 'nome', rotulo: 'Nome' },
  { campo: 'telefone', rotulo: 'Telefone' },
  { campo: 'organizacao', rotulo: 'Organização' },
  { campo: 'cargo', rotulo: 'Cargo' },
  { campo: 'cidade', rotulo: 'Cidade' },
  { campo: 'uf', rotulo: 'UF' },
  { campo: 'categoria', rotulo: 'Categoria (pelo nome)' },
];

export interface ConfiguracaoImportacao {
  mapeamento: Partial<Record<CampoImportacao, number>>;
  /** coluna -> chave do campo extra ('' = gerar a partir do nome da coluna) */
  extras: Record<number, string>;
  categoriaId: number | null;
  criarCategorias: boolean;
  acaoDuplicado: AcaoDuplicado;
  baseLegalLgpd: BaseLegalLgpd | null;
}

export type SituacaoLinha = 'NOVO' | 'ATUALIZAR' | 'IGNORAR' | 'ERRO';

export interface LinhaImportacao {
  linha: number;
  nome: string | null;
  email: string | null;
  categoria: string | null;
  situacao: SituacaoLinha;
  mensagem: string | null;
}

export interface PreviaImportacao {
  total: number;
  novos: number;
  atualizar: number;
  ignorados: number;
  erros: number;
  categoriasNovas: string[];
  linhas: LinhaImportacao[];
}

export interface OpcoesImportarPessoas {
  comissoes: { id: number; nome: string; pessoas: number }[];
  eventos: { id: number; titulo: string; inicio: string; inscritos: number }[];
  tipos: { codigo: string; nome: string }[];
}

export interface ImportarPessoas {
  unidadeId: number;
  categoriaId: number | null;
  comissaoIds: number[];
  tipos: string[];
  eventoIds: number[];
  acaoDuplicado: AcaoDuplicado;
  baseLegalLgpd: BaseLegalLgpd | null;
}

export interface ResultadoImportacaoPessoas {
  encontradas: number;
  semEmail: number;
  emailInvalido: number;
  suprimidas: number;
  novos: number;
  atualizados: number;
  ignorados: number;
}

/** Texto ou fundo legivel sobre a cor da categoria (contraste simples por luminancia). */
export function corTextoSobre(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return l > 0.4 ? '#0b1b3f' : '#ffffff';
}

// ------------------------------ fase 2: midias e editor ------------------------------

export interface Midia {
  id: number;
  unidadeId: number;
  nomeArquivo: string;
  /** Endereco publico absoluto, pronto para o e-mail. */
  url: string;
  largura: number;
  altura: number;
  tamanhoBytes: number;
  tipo: string;
  criadoEm: string;
}

/** E-mail montado no editor (HTML compilado), para previa, checagens e teste. */
export interface EmailEditorRequest {
  unidadeId: number;
  assunto: string;
  preHeader?: string | null;
  html: string;
  contatoId?: number | null;
}

export interface EnvioTesteRequest extends EmailEditorRequest {
  emails: string[];
}

export type NivelChecagem = 'ERRO' | 'ALERTA';

export interface ChecagemEmail {
  nivel: NivelChecagem;
  codigo: string;
  mensagem: string;
  exemplos: string[];
}

export interface VerificacaoEmail {
  podeEnviar: boolean;
  itens: ChecagemEmail[];
  tamanhoBytes: number;
  textoPlano: string;
}

export interface EnvioTeste {
  enviadosPara: string[];
  verificacao: VerificacaoEmail;
}

/** Limite em que o Gmail corta a mensagem. */
export const LIMITE_GMAIL_BYTES = 102 * 1024;
export const MAX_EMAILS_TESTE = 5;

// ------------------------------ fase 3: assinaturas e logo ------------------------------

export type LayoutAssinatura = 'HORIZONTAL' | 'VERTICAL';

export type RedeAssinatura =
  'instagram' | 'facebook' | 'linkedin' | 'youtube' | 'x' | 'whatsapp' | 'tiktok';

export const REDES_ASSINATURA: { id: RedeAssinatura; rotulo: string }[] = [
  { id: 'instagram', rotulo: 'Instagram' },
  { id: 'facebook', rotulo: 'Facebook' },
  { id: 'linkedin', rotulo: 'LinkedIn' },
  { id: 'youtube', rotulo: 'YouTube' },
  { id: 'x', rotulo: 'X (Twitter)' },
  { id: 'whatsapp', rotulo: 'WhatsApp' },
  { id: 'tiktok', rotulo: 'TikTok' },
];

/** Campos do mini-editor de assinatura (tamanhos em px). */
export interface AssinaturaConteudo {
  nome: string;
  cargo?: string | null;
  organizacao?: string | null;
  telefone?: string | null;
  email?: string | null;
  site?: string | null;
  fotoUrl?: string | null;
  fotoLargura?: number | null;
  fotoRedonda?: boolean | null;
  usarLogoUnidade?: boolean | null;
  redes?: { rede: RedeAssinatura; url: string }[] | null;
  bannerUrl?: string | null;
  bannerLargura?: number | null;
  bannerLink?: string | null;
  corDestaque?: string | null;
  layout?: LayoutAssinatura | null;
}

export interface Assinatura {
  id: number;
  unidadeId: number;
  nome: string;
  /** Da unidade (gestores mantem) ou pessoal. */
  daUnidade: boolean;
  padrao: boolean;
  conteudo: AssinaturaConteudo;
  /** HTML pronto (tabela com estilos inline) copiado para o e-mail. */
  html: string;
  podeEditar: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AssinaturaRequest {
  unidadeId: number;
  nome: string;
  daUnidade: boolean;
  padrao: boolean;
  conteudo: AssinaturaConteudo;
}

/** Logotipo efetivo da unidade (com o fallback) para o bloco "Logo". */
export interface MarcaUnidade {
  unidadeId: number;
  unidadeNome: string;
  logoUrl: string;
  largura: number;
  altura: number;
  alt: string;
}

/** Assinatura que vem selecionada no editor: a pessoal padrao, senao a padrao da unidade, senao a primeira. */
export function assinaturaPadrao(lista: Assinatura[]): Assinatura | null {
  return (
    lista.find((a) => !a.daUnidade && a.padrao) ??
    lista.find((a) => a.daUnidade && a.padrao) ??
    lista[0] ??
    null
  );
}

// ------------------------------ fase 4: templates ------------------------------

export type CategoriaTemplate =
  'NEWSLETTER' | 'CONVITE_EVENTO' | 'COMUNICADO' | 'DATA_COMEMORATIVA' | 'INSTITUCIONAL' | 'OUTRO';

export const CATEGORIAS_TEMPLATE: { id: CategoriaTemplate; rotulo: string }[] = [
  { id: 'NEWSLETTER', rotulo: 'Newsletter' },
  { id: 'CONVITE_EVENTO', rotulo: 'Convite e evento' },
  { id: 'COMUNICADO', rotulo: 'Comunicado' },
  { id: 'DATA_COMEMORATIVA', rotulo: 'Data comemorativa' },
  { id: 'INSTITUCIONAL', rotulo: 'Institucional' },
  { id: 'OUTRO', rotulo: 'Outro' },
];

export function rotuloCategoriaTemplate(c: CategoriaTemplate): string {
  return CATEGORIAS_TEMPLATE.find((x) => x.id === c)?.rotulo ?? c;
}

/** LIVRE: edita a estrutura toda. CONTEUDO_APENAS: so textos, imagens e links das areas editaveis. */
export type ModoEdicao = 'LIVRE' | 'CONTEUDO_APENAS';

export interface TemplateResumo {
  id: number;
  /** null = global (de fabrica ou do SUPER_ADMIN). */
  unidadeId: number | null;
  nome: string;
  descricao: string | null;
  categoria: CategoriaTemplate;
  modoEdicao: ModoEdicao;
  sistema: boolean;
  ativo: boolean;
  versao: number;
  thumbnailUrl: string | null;
  podeEditar: boolean;
  atualizadoEm: string;
  /** MAILING (campanhas) ou dos eventos (automáticos e divulgação). */
  escopo?: EscopoTemplate;
  /** E-mail do evento a que o template serve. */
  finalidade?: FinalidadeEmailEvento | null;
  /** Personalizado de um evento. */
  eventoId?: number | null;
  /** Padrão da finalidade na unidade (ou no sistema). */
  padrao?: boolean;
}

export type EscopoTemplate = 'MAILING' | 'EVENTO_TRANSACIONAL' | 'EVENTO_DIVULGACAO';

export interface TemplateMailing extends TemplateResumo {
  assunto: string | null;
  preHeader: string | null;
  /** Estado do editor; os de fabrica vem em MJML. */
  conteudoJson: unknown | null;
  mjml: string | null;
  htmlCompilado: string;
  criadoEm: string;
}

export interface TemplateRequest {
  unidadeId: number | null;
  nome: string;
  descricao?: string | null;
  categoria: CategoriaTemplate;
  assunto?: string | null;
  preHeader?: string | null;
  modoEdicao: ModoEdicao;
  conteudoJson?: unknown | null;
  mjml?: string | null;
  html: string;
  escopo?: EscopoTemplate;
  finalidade?: FinalidadeEmailEvento | null;
  padrao?: boolean;
}

export interface TemplateVersao {
  versao: number;
  criadoEm: string;
  criadoPorNome: string | null;
  conteudoJson: unknown | null;
  mjml: string | null;
  htmlCompilado: string | null;
}

// ------------------------------ campanhas ------------------------------

export type StatusCampanha =
  | 'RASCUNHO'
  | 'AGENDADA'
  | 'ENVIANDO'
  | 'PAUSADA'
  | 'CONCLUIDA'
  | 'CONCLUIDA_COM_FALHAS'
  | 'CANCELADA';

export const ROTULO_STATUS_CAMPANHA: Record<StatusCampanha, string> = {
  RASCUNHO: 'Rascunho',
  AGENDADA: 'Agendada',
  ENVIANDO: 'Enviando',
  PAUSADA: 'Pausada',
  CONCLUIDA: 'Concluída',
  CONCLUIDA_COM_FALHAS: 'Concluída com falhas',
  CANCELADA: 'Cancelada',
};

/** Ainda pode mudar configuracao, destinatarios e conteudo. */
export function campanhaEditavel(s: StatusCampanha): boolean {
  return s === 'RASCUNHO' || s === 'AGENDADA';
}

export type TipoDestinatario = 'CATEGORIAS' | 'CONTATOS' | 'INDIVIDUAL';

export type StatusEnvioCampanha =
  'PENDENTE' | 'ENVIADO' | 'FALHA' | 'IGNORADO_SUPRESSAO' | 'IGNORADO_DUPLICADO' | 'CANCELADO';

export const ROTULO_STATUS_ENVIO: Record<StatusEnvioCampanha, string> = {
  PENDENTE: 'Na fila',
  ENVIADO: 'Enviado',
  FALHA: 'Falha',
  IGNORADO_SUPRESSAO: 'Fora da lista',
  IGNORADO_DUPLICADO: 'Repetido',
  CANCELADO: 'Cancelado',
};

export interface CampanhaResumo {
  id: number;
  unidadeId: number;
  nome: string;
  assunto: string | null;
  status: StatusCampanha;
  tipoDestinatario: TipoDestinatario;
  agendadaPara: string | null;
  iniciadaEm: string | null;
  concluidaEm: string | null;
  totalDestinatarios: number;
  totalEnviados: number;
  totalFalhas: number;
  totalIgnorados: number;
  rastrearAberturas: boolean;
  rastrearCliques: boolean;
  /** Destinatarios diferentes que abriram (pixel ou clique). */
  totalAberturas: number;
  /** Destinatarios diferentes que clicaram. */
  totalCliques: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Campanha extends CampanhaResumo {
  preHeader: string | null;
  remetenteNome: string | null;
  remetenteEmail: string | null;
  responderPara: string | null;
  templateOrigemId: number | null;
  conteudoJson: unknown | null;
  mjml: string | null;
  html: string | null;
  categorias: { id: number; nome: string; cor: string }[];
  contatos: { id: number; nome: string; email: string }[];
  emailAvulso: string | null;
  nomeAvulso: string | null;
  /** Quantos sairam da lista pelo link deste e-mail. */
  totalDescadastros: number;
  /** Destinatarios que ainda nao foram enviados (campanha disparada). */
  pendentes: number;
  pausadaEm: string | null;
}

export interface DestinatariosRequest {
  unidadeId: number;
  tipoDestinatario: TipoDestinatario;
  categoriaIds?: number[];
  contatoIds?: number[];
  emailAvulso?: string | null;
  nomeAvulso?: string | null;
}

export interface CampanhaRequest extends DestinatariosRequest {
  nome: string;
  assunto?: string | null;
  preHeader?: string | null;
  remetenteNome?: string | null;
  /** Remetente verificado da unidade; vazio usa o remetente padrao do sistema. */
  remetenteEmail?: string | null;
  responderPara?: string | null;
  rastrearAberturas?: boolean;
  rastrearCliques?: boolean;
  templateOrigemId?: number | null;
}

export interface ContagemDestinatarios {
  total: number;
  selecionados: number;
  descadastrados: number;
  bounces: number;
  invalidos: number;
  suprimidos: number;
  duplicados: number;
  porCategoria: { categoriaId: number; nome: string; cor: string; total: number }[];
}

export interface CampanhaEnvio {
  id: number;
  contatoId: number | null;
  email: string;
  nome: string | null;
  status: StatusEnvioCampanha;
  tentativas: number;
  erro: string | null;
  enviadoEm: string | null;
  abertoEm: string | null;
  totalAberturas: number;
  clicadoEm: string | null;
  totalCliques: number;
  descadastradoEm: string | null;
  bounceEm: string | null;
}

/** Filtro de interacao na lista de destinatarios da campanha. */
export type InteracaoEnvio = 'ABRIU' | 'CLICOU' | 'NAO_ABRIU' | 'DESCADASTROU' | 'BOUNCE';

export const ROTULO_INTERACAO: Record<InteracaoEnvio, string> = {
  ABRIU: 'Abriram',
  CLICOU: 'Clicaram',
  NAO_ABRIU: 'Não abriram',
  DESCADASTROU: 'Saíram da lista',
  BOUNCE: 'Bounce',
};

/** Taxas em percentual sobre os enviados; a linha do tempo vem por HORA (72h iniciais) ou por DIA. */
export interface RelatorioCampanha {
  campanhaId: number;
  rastrearAberturas: boolean;
  rastrearCliques: boolean;
  destinatarios: number;
  enviados: number;
  falhas: number;
  ignorados: number;
  aberturasUnicas: number;
  aberturasTotais: number;
  cliquesUnicos: number;
  cliquesTotais: number;
  descadastros: number;
  bounces: number;
  taxaAbertura: number;
  taxaCliques: number;
  taxaCliquesPorAbertura: number;
  taxaDescadastro: number;
  granularidade: 'HORA' | 'DIA';
  linhaDoTempo: { inicio: string; aberturas: number; cliques: number }[];
  links: { id: number; url: string; cliques: number; pessoas: number }[];
}

export interface VisaoGeralMailing {
  dias: number;
  contatosAtivos: number;
  novosContatos: number;
  descadastros: number;
  campanhasEnviadas: number;
  emailsEnviados: number;
  taxaAbertura: number;
  taxaCliques: number;
  recentes: {
    id: number;
    nome: string;
    status: StatusCampanha;
    iniciadaEm: string;
    enviados: number;
    aberturas: number;
    cliques: number;
    rastrearAberturas: boolean;
    rastrearCliques: boolean;
  }[];
  proximas: { id: number; nome: string; assunto: string | null; agendadaPara: string }[];
  categorias: { id: number; nome: string; cor: string; ativos: number; novos: number }[];
  serie: { dia: string; novos: number; descadastros: number }[];
}

export interface CalendarioCampanha {
  id: number;
  nome: string;
  assunto: string | null;
  status: StatusCampanha;
  /** Agendamento, ou o inicio do envio das ja disparadas. */
  data: string;
  totalDestinatarios: number;
}

export interface HistoricoContato {
  campanhaId: number;
  campanha: string;
  assunto: string | null;
  status: StatusEnvioCampanha;
  enviadoEm: string | null;
  abertoEm: string | null;
  totalAberturas: number;
  clicadoEm: string | null;
  totalCliques: number;
  descadastradoEm: string | null;
  bounceEm: string | null;
}

export interface ConfiguracaoMailing {
  unidadeId: number;
  limitePorMinuto: number;
  limitePorHora: number;
  /** Na pagina de preferencias o contato pode trocar a propria categoria. */
  permitirTrocaCategoria: boolean;
  padrao: boolean;
}

/** Endereco de remetente da unidade; so pode ser usado depois de confirmado pelo link. */
export interface RemetenteMailing {
  id: number;
  unidadeId: number;
  nome: string;
  email: string;
  verificado: boolean;
  verificadoEm: string | null;
  verificacaoEnviadaEm: string | null;
}

/** Paginas publicas de descadastro e preferencias. */
export interface DescadastroMailing {
  unidadeId: number | null;
  unidadeNome: string;
  emailMascarado: string;
  descadastrado: boolean;
  /** Link de e-mail de teste ou previa: nada e alterado. */
  exemplo: boolean;
  categoriaAtualId: number | null;
  categorias: { id: number; nome: string; descricao: string | null }[];
}

export interface VersaoWeb {
  assunto: string;
  html: string;
}

/** Formulario publico de inscricao na lista (configuracao da unidade). */
export interface FormularioMailing {
  unidadeId: number | null;
  ativo: boolean;
  titulo: string;
  texto: string | null;
  categoriaPadraoId: number | null;
  permitirEscolher: boolean;
  /** Endereco publico do formulario (so leitura). */
  link: string | null;
}

/** O formulario como o visitante ve. */
export interface FormularioPublico {
  unidadeId: number;
  unidadeNome: string;
  titulo: string;
  texto: string | null;
  categoriaPadraoId: number | null;
  categorias: { id: number; nome: string; descricao: string | null }[];
  captchaChaveSite: string | null;
}

export interface InscricaoListaRequest {
  nome: string;
  email: string;
  categoriaId: number | null;
  consentimento: boolean;
  captcha: string | null;
}

export interface InscricaoConfirmada {
  unidadeNome: string;
  emailMascarado: string;
  categoriaNome: string | null;
}
