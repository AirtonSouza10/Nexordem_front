import {
  NOME_CARGO,
  NOME_STATUS_CONTATO,
  NOME_STATUS_DIRETORIA,
  NOME_STATUS_VINCULO,
} from '../../core/models/comissoes.models';
import { DadosAuditados, RegistroAuditoria } from '../../core/models/auditoria.models';

export interface Mudanca {
  campo: string;
  antes: string;
  depois: string;
}

/** Campos tecnicos que nao ajudam a entender a alteracao. */
const IGNORAR = new Set(['id', 'criadoEm', 'atualizadoEm', 'contagem']);

const ROTULOS: Record<string, string> = {
  nome: 'Nome',
  nomeCompleto: 'Nome completo',
  cpf: 'CPF',
  cpfMascarado: 'CPF',
  oabNumero: 'OAB',
  oabUf: 'UF da OAB',
  email: 'E-mail',
  telefone: 'Telefone',
  tipo: 'Tipo',
  tipoNome: 'Tipo',
  licenciadoOab: 'Licenciado(a) da OAB',
  instituicaoEnsino: 'Instituição de ensino',
  ativo: 'Ativo',
  cargo: 'Cargo',
  status: 'Situação',
  statusContato: 'Status de contato',
  statusDiretoria: 'Status da diretoria',
  statusDiretoriaManual: 'Status da diretoria definido à mão',
  observacoes: 'Observações',
  descricao: 'Descrição',
  comissaoNome: 'Comissão',
  unidadeNome: 'Unidade',
  pessoaNome: 'Pessoa',
  perfil: 'Perfil',
  unidades: 'Unidades',
  cidade: 'Cidade',
  uf: 'UF',
  unidadePaiNome: 'Sede',
  origem: 'Origem',
  dataInscricao: 'Data de inscrição',
  dataAprovacao: 'Data de aprovação',
  aprovadoPorNome: 'Aprovado por',
  cargoPadrao: 'Participa como',
  permiteDiretoria: 'Pode ocupar diretoria',
  publico: 'No formulário público',
  linhas: 'Linhas exportadas',
  comBusca: 'Com busca por texto',
  tipoPessoa: 'Tipo de pessoa',
  de: 'De',
  ate: 'Até',
  nomeExibicao: 'Nome de exibição',
  slug: 'Identificador',
  cnpj: 'CNPJ',
  situacao: 'Situação',
  inicio: 'Início da vigência',
  fim: 'Fim da vigência',
  sistema: 'Sistema',
  administrador: 'Administrador da empresa',
  acessos: 'Acesso aos sistemas',
  descricaoCurta: 'Descrição curta',
  descricaoLonga: 'Descrição longa',
  icone: 'Ícone',
  cor: 'Cor',
  naLanding: 'Na landing',
  ordem: 'Ordem',
};

/** Campos com o mesmo conteudo de outro mais legivel (ex.: tipo x tipoNome). */
const REDUNDANTES = new Set([
  'tipo',
  'pessoaTipo',
  'unidadeId',
  'comissaoId',
  'pessoaId',
  'unidadePaiId',
]);

const VALORES: Record<string, string> = {
  ...NOME_CARGO,
  ...NOME_STATUS_CONTATO,
  ...NOME_STATUS_DIRETORIA,
  ...NOME_STATUS_VINCULO,
  ADMIN_MASTER: 'Administrador master',
  ADMIN_EMPRESA: 'Administrador da empresa',
  MEMBRO: 'Usuário',
  ATIVA: 'Ativa',
  SUSPENSA: 'Suspensa',
  SUPER_ADMIN: 'Super administrador',
  GESTOR: 'Gestor',
  PRESIDENTE_COMISSAO: 'Presidente de comissão',
  SEDE: 'Sede',
  SUBSECAO: 'Subseção',
  FORMULARIO: 'Formulário',
  IMPORTACAO: 'Importação',
  MANUAL: 'Manual',
};

export function rotuloCampo(campo: string): string {
  if (ROTULOS[campo]) return ROTULOS[campo];
  const texto = campo.replace(/([A-Z])/g, ' $1').toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatarValor(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não';
  if (typeof valor === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(valor)) {
      const d = new Date(valor);
      return isNaN(d.getTime())
        ? valor
        : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    }
    return VALORES[valor] ?? valor;
  }
  if (Array.isArray(valor)) {
    return valor.length
      ? valor
          .map((v) =>
            typeof v === 'object' && v && 'nome' in v ? String(v.nome) : formatarValor(v),
          )
          .join(', ')
      : '—';
  }
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
}

/**
 * Lista o que mudou entre antes e depois. Numa criacao (sem "antes") lista tudo o que foi gravado;
 * numa edicao, so os campos alterados.
 */
export function mudancas(antes: DadosAuditados, depois: DadosAuditados): Mudanca[] {
  const a = antes ?? {};
  const d = depois ?? {};
  const temTipoNome = 'tipoNome' in a || 'tipoNome' in d;
  const oculto = (c: string) => IGNORAR.has(c) || (c === 'tipo' ? temTipoNome : REDUNDANTES.has(c));
  const campos = [...new Set([...Object.keys(a), ...Object.keys(d)])].filter((c) => !oculto(c));
  return campos
    .filter((c) => !(antes && depois) || JSON.stringify(a[c]) !== JSON.stringify(d[c]))
    .map((c) => ({
      campo: rotuloCampo(c),
      antes: antes ? formatarValor(a[c]) : '',
      depois: depois ? formatarValor(d[c]) : '',
    }));
}

/** Rota da tela onde o registro auditado pode ser visto, quando existe uma. */
export function linkDoRegistro(r: RegistroAuditoria): (string | number)[] | null {
  const dados = r.dadosDepois ?? r.dadosAntes;
  switch (r.entidade) {
    case 'Pessoa':
      return r.entidadeId ? ['/pessoas', r.entidadeId] : null;
    case 'Comissao':
      return r.entidadeId ? ['/comissoes', r.entidadeId] : null;
    case 'Evento':
      return r.entidadeId ? ['/eventos', r.entidadeId] : null;
    case 'SessaoEvento':
    case 'EquipeEvento':
      return dados && typeof dados['eventoId'] === 'number'
        ? ['/eventos', dados['eventoId'] as number]
        : null;
    case 'VinculoComissao':
      return dados && typeof dados['comissaoId'] === 'number'
        ? ['/comissoes', dados['comissaoId'] as number]
        : null;
    default:
      return null;
  }
}

/** Texto curto que identifica o registro (nome da pessoa, da comissao etc.). */
export function descricaoDoRegistro(r: RegistroAuditoria): string {
  const d = r.dadosDepois ?? r.dadosAntes ?? {};
  const partes = [
    d['nomeCompleto'] ?? d['pessoaNome'] ?? d['nome'] ?? d['titulo'],
    d['comissaoNome'],
  ].filter(Boolean);
  if (r.entidade === 'Exportacao') return `Planilha de ${String(d['tipo'] ?? '')}`;
  return partes.map(String).join(' · ');
}

/** Quem fez: o usuario, ou a origem quando foi o formulario publico ou a importacao das planilhas. */
export function autorDoRegistro(r: RegistroAuditoria): string {
  if (r.usuarioNome) return r.usuarioNome;
  if (r.usuarioId) return `Usuário #${r.usuarioId}`;
  const origem = (r.dadosDepois ?? {})['origem'];
  if (origem === 'IMPORTACAO') return 'Importação das planilhas';
  if (origem === 'FORMULARIO') return 'Formulário público';
  return 'Sistema';
}
